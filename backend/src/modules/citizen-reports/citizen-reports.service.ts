import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common'
import { PrismaService } from '../../database/prisma.service.js'
import {
  generateIncidentCode,
  randomTrackingCode,
} from '../../common/utils/code-generator.js'
import {
  deleteEvidenceFiles,
  saveEvidenceFile,
} from '../../common/storage/evidence-storage.js'
import type { CreateCitizenReportDto } from './dto/create-citizen-report.dto.js'
import { IncidentPriorityService } from '../priority/incident-priority.service.js'
import { NotificationsService } from '../notifications/notifications.service.js'

interface UploadedEvidence {
  buffer: Buffer
  originalname: string
  mimetype: string
  size: number
}

@Injectable()
export class CitizenReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly priorityEngine: IncidentPriorityService,
    private readonly notifications: NotificationsService,
  ) {}

  private async generateTrackingCode(): Promise<string> {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const code = randomTrackingCode()
      const exists = await this.prisma.incidentReport.findUnique({
        where: { trackingCode: code },
      })
      if (!exists) return code
    }
    throw new Error('No se pudo generar un código de seguimiento único')
  }

  /** Barrio of the president filing the report; it must exist and be active. */
  private async requirePresidentBarrio(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        barrioId: true,
        barrio: { select: { id: true, name: true, active: true } },
        presidentId: true,
        president: { select: { id: true, fullName: true, email: true, active: true } },
        role: { select: { name: true } },
      },
    })
    if (!user) {
      throw new BadRequestException('El usuario no existe')
    }
    if (user.role.name !== 'PRESIDENTE_BARRIO') {
      throw new ForbiddenException(
        'Solo los presidentes de barrio pueden registrar y consultar reportes de barrio',
      )
    }

    // Nuevo sistema: buscar asignación activa del presidente
    if (user.presidentId) {
      const activeAssignment = await this.prisma.presidentAssignment.findFirst({
        where: {
          presidentId: user.presidentId,
          isActive: true,
          president: { active: true },
        },
        include: {
          barrio: { select: { id: true, name: true, active: true } },
        },
      })
      if (!activeAssignment) {
        throw new BadRequestException(
          'No tiene una asignación presidencial activa. Contacte al administrador.',
        )
      }
      if (!activeAssignment.barrio.active) {
        throw new BadRequestException(
          'El barrio asignado está inactivo. Contacte al administrador.',
        )
      }
      return {
        ...user,
        barrioId: activeAssignment.barrio.id,
        barrio: activeAssignment.barrio,
      }
    }

    // Compatibilidad: usar barrioId directo del usuario
    if (!user.barrioId || !user.barrio) {
      throw new BadRequestException(
        'No tiene un barrio asignado. Contacte al administrador.',
      )
    }
    if (!user.barrio.active) {
      throw new BadRequestException(
        'El barrio asignado está inactivo. Contacte al administrador.',
      )
    }
    return user
  }

  async create(
    dto: CreateCitizenReportDto,
    files: UploadedEvidence[],
    userId: string,
  ) {
    const president = await this.requirePresidentBarrio(userId)

    const category = await this.prisma.category.findUnique({
      where: { id: dto.categoryId },
    })
    if (!category || !category.active) {
      throw new BadRequestException('La categoría no existe o está inactiva')
    }

    let incidentType: { id: string; name: string; categoryId: string; active: boolean } | null = null
    if (dto.incidentTypeId) {
      incidentType = await this.prisma.incidentType.findUnique({
        where: { id: dto.incidentTypeId },
        select: { id: true, name: true, categoryId: true, active: true },
      })
      if (!incidentType || !incidentType.active) {
        throw new BadRequestException('El tipo de incidencia no existe o está inactivo')
      }
      if (incidentType.categoryId !== dto.categoryId) {
        throw new BadRequestException(
          'El tipo de incidencia no pertenece a la categoría seleccionada',
        )
      }
    }

    const trackingCode = await this.generateTrackingCode()

    const outcome = await this.priorityEngine.assess({
      categoryName: category.name,
      title: dto.title,
      description: dto.description,
      problemType: dto.problemType,
      perceivedUrgency: dto.perceivedUrgency,
      latitude: dto.latitude,
      longitude: dto.longitude,
    })

    const uploadedKeys: string[] = []
    const result = await this.prisma
      .$transaction(async (tx) => {
      const report = await tx.incidentReport.create({
        data: {
          trackingCode,
          title: dto.title,
          description: dto.description,
          problemType: dto.problemType,
          categoryId: dto.categoryId,
          ...(incidentType ? { incidentTypeId: incidentType.id } : {}),
          latitude: dto.latitude,
          longitude: dto.longitude,
          address: dto.address,
          perceivedUrgency: dto.perceivedUrgency ?? 1,
          isAnonymous: false,
          reporterName: president.fullName,
          reporterEmail: president.email.toLowerCase(),
          reporterPhone: president.phone,
          barrioId: president.barrioId,
          reportedById: president.id,
          preliminaryScore: outcome.score,
          preliminaryPriority: outcome.suggestedPriority,
        },
      })

      const code = await generateIncidentCode(tx)
      const incident = await tx.incident.create({
        data: {
          code,
          title: dto.title,
          description: dto.description,
          categoryId: dto.categoryId,
          source: 'CIUDADANO',
          latitude: dto.latitude,
          longitude: dto.longitude,
          address: dto.address,
        },
      })

      await tx.incidentReport.update({
        where: { id: report.id },
        data: { incidentId: incident.id },
      })

      await this.priorityEngine.persist(tx, incident.id, outcome)

      if (files.length > 0) {
        const evidenceData = []
        for (const file of files) {
          const stored = await saveEvidenceFile(file)
          uploadedKeys.push(stored.fileKey)
          evidenceData.push({
            reportId: report.id,
            fileKey: stored.fileKey,
            originalName: file.originalname,
            mimeType: stored.mimeType,
            sizeBytes: stored.sizeBytes,
          })
        }
        await tx.incidentEvidence.createMany({ data: evidenceData })
      }

      await tx.incidentHistory.create({
        data: {
          incidentId: incident.id,
          action: 'CREAR_DESDE_REPORTE',
          changes: {
            trackingCode,
            barrio: president.barrio?.name,
            reportedBy: president.fullName,
          },
        },
      })

      return {
        trackingCode,
        incidentCode: incident.code,
        incidentId: incident.id,
        createdAt: report.createdAt,
        status: 'RECIBIDO',
        preliminaryPriority: outcome.suggestedPriority,
        emergencyWarning: outcome.emergencyWarning,
      }
    })
    .catch(async (error) => {
      await deleteEvidenceFiles(uploadedKeys)
      throw error
    })

    await this.notifications.notifyRoles(['ENCARGADO', 'ADMIN'], {
      type: 'NUEVO_REPORTE_CIUDADANO',
      title: 'Nuevo reporte de presidente de barrio',
      message: `Se recibió el reporte ${result.trackingCode} (${result.incidentCode}) del barrio ${president.barrio?.name} y requiere revisión.`,
      incidentId: result.incidentId,
    })
    if (outcome.suggestedPriority === 'P1') {
      await this.notifications.notifyRoles(['ENCARGADO', 'ADMIN'], {
        type: 'INCIDENCIA_CRITICA',
        title: 'Reporte de barrio crítico',
        message: `El reporte ${result.trackingCode} fue clasificado como P1 - CRÍTICA${
          outcome.specialRuleTriggered
            ? ` (${outcome.specialRuleTriggered})`
            : ''
        }. Requiere atención prioritaria.`,
        incidentId: result.incidentId,
      })
    }

    const { incidentId: _internalId, ...publicResult } = result
    return publicResult
  }

  /** Reports filed for the president's own barrio, with their incident state. */
  async findMine(userId: string) {
    const president = await this.requirePresidentBarrio(userId)
    const reports = await this.prisma.incidentReport.findMany({
      where: { barrioId: president.barrioId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        trackingCode: true,
        title: true,
        address: true,
        status: true,
        preliminaryPriority: true,
        createdAt: true,
        category: { select: { name: true, color: true } },
        incident: {
          select: {
            code: true,
            status: true,
            validatedPriority: true,
            department: { select: { name: true } },
            resolvedAt: true,
          },
        },
      },
    })
    return {
      barrio: { id: president.barrio!.id, name: president.barrio!.name },
      reports,
    }
  }
}
