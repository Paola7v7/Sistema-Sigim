import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { Prisma } from '@prisma/client'
import type { IncidentStatus, AssignmentStatus } from '@prisma/client'
import { PrismaService } from '../../database/prisma.service.js'
import type { CreateIncidentDto } from './dto/create-incident.dto.js'
import type { UpdateIncidentDto } from './dto/update-incident.dto.js'
import type { IncidentQueryDto } from './dto/incident-query.dto.js'
import type { ChangeStatusDto } from './dto/change-status.dto.js'
import type { ValidatePriorityDto } from './dto/validate-priority.dto.js'
import type { AssignIncidentDto } from './dto/assign-incident.dto.js'
import type { SubmitVerificationDto } from './dto/submit-verification.dto.js'
import type { ReviewVerificationDto } from './dto/review-verification.dto.js'
import type { AuthUser } from '../../common/types/auth-user.js'
import {
  IncidentPriorityService,
  type PriorityOutcome,
} from '../priority/incident-priority.service.js'
import { NotificationsService } from '../notifications/notifications.service.js'
import { readEvidenceFile } from '../../common/storage/evidence-storage.js'

const userBrief = { select: { id: true, fullName: true, email: true } } as const

const MANAGER_ROLES = ['ADMIN', 'ENCARGADO'] as const
const TECH_ROLE = 'TECNICO'

function isManager(role: string) {
  return (MANAGER_ROLES as readonly string[]).includes(role)
}

function endOfDay(value: string) {
  const date = new Date(value)
  date.setUTCHours(23, 59, 59, 999)
  return date
}

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  EN_VERIFICACION: ['EN_ATENCION', 'RECHAZADA'],
  EN_ATENCION: ['SOLUCIONADA', 'REQUIERE_NUEVA_VERIFICACION'],
  SOLUCIONADA: ['CERRADA', 'REQUIERE_NUEVA_VERIFICACION', 'RECHAZADA'],
  REQUIERE_NUEVA_VERIFICACION: ['EN_ATENCION'],
  CERRADA: [],
  RECHAZADA: [],
}

@Injectable()
export class IncidentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly priorityEngine: IncidentPriorityService,
    private readonly notifications: NotificationsService,
  ) {}

  private async generateIncidentCode(tx: Prisma.TransactionClient) {
    const year = new Date().getFullYear()
    const prefix = `INC-${year}-`
    const last = await tx.incident.findFirst({
      where: { code: { startsWith: prefix } },
      orderBy: { createdAt: 'desc' },
      select: { code: true },
    })
    const lastNumber = last ? Number(last.code.slice(prefix.length)) : 0
    return `${prefix}${String(lastNumber + 1).padStart(4, '0')}`
  }

  async findAll(query: IncidentQueryDto, actor?: AuthUser) {
    const where = this.buildWhere(query, actor)

    const page = query.page ?? 1
    const pageSize = query.pageSize ?? 10
    const [total, items] = await Promise.all([
      this.prisma.incident.count({ where }),
      this.prisma.incident.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, color: true } },
          department: { select: { id: true, name: true } },
          assignee: { select: { id: true, fullName: true } },
          _count: { select: { assignments: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ])

    return {
      data: items,
      meta: { total, page, pageSize, pageCount: Math.max(Math.ceil(total / pageSize), 1) },
    }
  }

  private buildWhere(query: IncidentQueryDto, actor?: AuthUser): Prisma.IncidentWhereInput {
    const and: Prisma.IncidentWhereInput[] = []
    if (query.search) {
      and.push({
        OR: [
          { title: { contains: query.search, mode: 'insensitive' } },
          { code: { contains: query.search, mode: 'insensitive' } },
          { description: { contains: query.search, mode: 'insensitive' } },
        ],
      })
    }
    if (query.priority) {
      and.push({
        OR: [
          { validatedPriority: query.priority },
          { validatedPriority: null, suggestedPriority: query.priority },
        ],
      })
    }
    if (query.technicianId) {
      and.push({ assignments: { some: { assigneeId: query.technicianId, active: true } } })
    }
    if (actor?.roleName === TECH_ROLE) {
      and.push({ assignments: { some: { assigneeId: actor.id, active: true } } })
    }

    return {
      AND: and,
      ...(query.status ? { status: query.status } : {}),
      ...(query.validationStatus ? { priorityValidationStatus: query.validationStatus } : {}),
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.departmentId ? { departmentId: query.departmentId } : {}),
      ...(query.barrioId ? { originReport: { barrioId: query.barrioId } } : {}),
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: endOfDay(query.to) } : {}),
            },
          }
        : {}),
    }
  }

  async findMapMarkers(query: IncidentQueryDto, actor?: AuthUser) {
    const items = await this.prisma.incident.findMany({
      where: this.buildWhere(query, actor),
      orderBy: { createdAt: 'desc' },
      take: 2000,
      select: {
        id: true,
        code: true,
        title: true,
        status: true,
        suggestedPriority: true,
        validatedPriority: true,
        address: true,
        latitude: true,
        longitude: true,
        createdAt: true,
        category: { select: { name: true, color: true } },
        department: { select: { name: true } },
      },
    })
    return items.map((item) => ({
      ...item,
      latitude: Number(item.latitude),
      longitude: Number(item.longitude),
    }))
  }

  async findOne(id: string, actor?: AuthUser) {
    const incident = await this.prisma.incident.findUnique({
      where: { id },
      include: {
        category: true,
        department: true,
        assignee: userBrief,
        validatedBy: userBrief,
        registeredBy: userBrief,
        closedBy: { select: { id: true, fullName: true } },
        originReport: {
          select: { id: true, trackingCode: true, createdAt: true, barrioId: true, barrio: { select: { id: true, name: true } } },
        },
        priorityAssessments: { orderBy: { evaluatedAt: 'desc' } },
        assignments: {
          orderBy: { assignedAt: 'desc' },
          include: {
            department: { select: { id: true, name: true } },
            assignee: { select: { id: true, fullName: true, email: true } },
            assignedBy: { select: { id: true, fullName: true } },
            reviewedBy: { select: { id: true, fullName: true } },
          },
        },
        statusHistory: {
          orderBy: { changedAt: 'desc' },
          include: { changedBy: { select: { id: true, fullName: true, role: { select: { name: true } } } } },
        },
        history: {
          orderBy: { createdAt: 'desc' },
          take: 100,
          include: { actor: { select: { id: true, fullName: true, role: { select: { name: true } } } } },
        },
      },
    })
    if (!incident) throw new NotFoundException('Incidencia no encontrada')
    if (actor?.roleName === TECH_ROLE) {
      const mine = incident.assignments.some((a) => a.assigneeId === actor.id && a.active)
      if (!mine) throw new ForbiddenException('No tiene acceso a esta incidencia')
    }

    const evidence = await this.prisma.incidentEvidence.findMany({
      where: { OR: [{ incidentId: id }, { report: { incidentId: id } }] },
      orderBy: { createdAt: 'desc' },
      select: { id: true, originalName: true, mimeType: true, sizeBytes: true, createdAt: true },
    })
    return {
      ...incident,
      evidence,
      latitude: Number(incident.latitude),
      longitude: Number(incident.longitude),
    }
  }

  async create(dto: CreateIncidentDto, actor: AuthUser) {
    const category = await this.prisma.category.findUnique({ where: { id: dto.categoryId } })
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
        throw new BadRequestException('El tipo de incidencia no pertenece a la categoría seleccionada')
      }
    }

    const outcome = await this.priorityEngine.assess({
      categoryName: category.name,
      title: dto.title,
      description: dto.description,
      latitude: dto.latitude,
      longitude: dto.longitude,
    })

    const incident = await this.prisma.$transaction(async (tx) => {
      const code = await this.generateIncidentCode(tx)
      const created = await tx.incident.create({
        data: {
          code,
          title: dto.title,
          description: dto.description,
          categoryId: dto.categoryId,
          ...(incidentType ? { incidentTypeId: incidentType.id } : {}),
          source: 'FUNCIONARIO',
          status: 'EN_VERIFICACION',
          latitude: dto.latitude,
          longitude: dto.longitude,
          address: dto.address,
          registeredById: actor.id,
        },
      })
      await this.priorityEngine.persist(tx, created.id, outcome)
      await tx.incidentStatusHistory.create({
        data: {
          incidentId: created.id,
          fromStatus: null,
          toStatus: 'EN_VERIFICACION',
          observation: 'Incidencia registrada en verificación',
          changedById: actor.id,
        },
      })
      await tx.incidentHistory.create({
        data: { incidentId: created.id, actorId: actor.id, action: 'CREAR', changes: { code, title: dto.title } },
      })
      return created
    })

    await this.notifyPriority(incident.id, incident.code, outcome)
    await this.notifications.notifyRoles(['ENCARGADO', 'ADMIN'], {
      type: 'NUEVO_REPORTE_CIUDADANO',
      title: 'Nueva incidencia registrada',
      message: `Se registró la incidencia ${incident.code}.`,
      incidentId: incident.id,
    })
    return incident
  }

  async update(id: string, dto: UpdateIncidentDto, actor: AuthUser) {
    const current = await this.prisma.incident.findUnique({ where: { id } })
    if (!current) throw new NotFoundException('Incidencia no encontrada')

    let targetCategoryId = current.categoryId
    if (dto.categoryId) {
      const category = await this.prisma.category.findUnique({ where: { id: dto.categoryId } })
      if (!category) throw new BadRequestException('La categoría no existe')
      targetCategoryId = dto.categoryId
    }

    if (dto.incidentTypeId) {
      const incidentType = await this.prisma.incidentType.findUnique({
        where: { id: dto.incidentTypeId },
        select: { id: true, categoryId: true, active: true },
      })
      if (!incidentType || !incidentType.active) {
        throw new BadRequestException('El tipo de incidencia no existe o está inactivo')
      }
      if (incidentType.categoryId !== targetCategoryId) {
        throw new BadRequestException('El tipo de incidencia no pertenece a la categoría seleccionada')
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.incident.update({ where: { id }, data: dto as Prisma.IncidentUpdateInput })
      await tx.incidentHistory.create({
        data: { incidentId: id, actorId: actor.id, action: 'ACTUALIZAR', changes: { ...(dto as object) } },
      })
      return result
    })

    if (updated.priorityValidationStatus === 'PENDIENTE') {
      return this.reassess(id, actor, false)
    }
    return updated
  }

  async assessPriority(id: string, actor: AuthUser) {
    const incident = await this.prisma.incident.findUnique({ where: { id } })
    if (!incident) throw new NotFoundException('Incidencia no encontrada')
    if (incident.priorityValidationStatus !== 'PENDIENTE') {
      throw new BadRequestException('La prioridad ya fue validada y no puede recalcularse')
    }
    return this.reassess(id, actor, true)
  }

  private async reassess(id: string, actor: AuthUser, notify: boolean) {
    const incident = await this.prisma.incident.findUniqueOrThrow({
      where: { id },
      include: { category: true },
    })
    const outcome = await this.priorityEngine.assess({
      categoryName: incident.category.name,
      title: incident.title,
      description: incident.description,
      latitude: Number(incident.latitude),
      longitude: Number(incident.longitude),
    })

    const updated = await this.prisma.$transaction(async (tx) => {
      await this.priorityEngine.persist(tx, id, outcome)
      await tx.incidentHistory.create({
        data: {
          incidentId: id,
          actorId: actor.id,
          action: 'EVALUACION_PRIORIDAD',
          changes: { score: outcome.score, suggestedPriority: outcome.suggestedPriority, specialRuleTriggered: outcome.specialRuleTriggered },
        },
      })
      return tx.incident.findUniqueOrThrow({ where: { id } })
    })

    if (notify) await this.notifyPriority(id, incident.code, outcome)
    return updated
  }

  private async notifyPriority(incidentId: string, code: string, outcome: PriorityOutcome) {
    if (outcome.suggestedPriority === 'P1') {
      await this.notifications.notifyRoles(['ADMIN', 'ENCARGADO'], {
        type: 'INCIDENCIA_CRITICA',
        title: 'Incidencia crítica registrada',
        message: `La incidencia ${code} fue clasificada como P1 - CRÍTICA${outcome.specialRuleTriggered ? ` (${outcome.specialRuleTriggered})` : ''}. Requiere revisión prioritaria.`,
        incidentId,
      })
      return
    }
    await this.notifications.notifyRoles(['ADMIN', 'ENCARGADO'], {
      type: 'PENDIENTE_VALIDACION',
      title: 'Prioridad pendiente de validación',
      message: `La incidencia ${code} (${outcome.suggestedPriority}) espera validación.`,
      incidentId,
    })
  }

  private assertTransition(from: IncidentStatus, to: IncidentStatus, role: string) {
    if (from === to) throw new BadRequestException('La incidencia ya se encuentra en ese estado')
    const allowed = ALLOWED_TRANSITIONS[from] ?? []
    if (!allowed.includes(to)) {
      throw new BadRequestException(`Transición no permitida: ${from} -> ${to}`)
    }
    if (role === 'PRESIDENTE_BARRIO') {
      throw new ForbiddenException('El presidente no puede cambiar estados operativos')
    }
    if (role === TECH_ROLE) {
      const techAllowed: IncidentStatus[] = ['EN_ATENCION', 'SOLUCIONADA', 'REQUIERE_NUEVA_VERIFICACION', 'RECHAZADA']
      if (!techAllowed.includes(to)) throw new ForbiddenException('El técnico no puede realizar este cambio de estado')
    }
    if (!isManager(role) && role !== TECH_ROLE) {
      throw new ForbiddenException('No tiene permisos para cambiar el estado')
    }
    if ((to === 'CERRADA' || to === 'RECHAZADA') && !isManager(role) && !(role === TECH_ROLE && to === 'RECHAZADA' && from === 'EN_VERIFICACION')) {
      throw new ForbiddenException('No tiene permisos para realizar esta transición')
    }
  }

  async changeStatus(_id: string, _dto: ChangeStatusDto, _actor: AuthUser) {
    throw new BadRequestException('El cambio manual de estado no está permitido. Use las acciones del flujo (validación, solución, revisión o cierre).')
  }

  private async notifyStatusChange(incident: { id: string; code: string; assigneeId: string | null; originReport: { reportedById: string | null } | null }, to: IncidentStatus, observation: string, _actor: AuthUser) {
    const assigneeIds = (await this.prisma.incidentAssignment.findMany({ where: { incidentId: incident.id, active: true, assigneeId: { not: null } }, select: { assigneeId: true } })).map(a => a.assigneeId!).filter(Boolean)
    const presidentId = incident.originReport?.reportedById
    const payloadBase = { incidentId: incident.id }
    if (to === 'CERRADA') {
      if (presidentId) await this.notifications.notifyUsers([presidentId], { ...payloadBase, type: 'INCIDENCIA_CERRADA', title: 'Incidencia cerrada', message: `Su reporte ${incident.code} fue cerrado.` })
      await this.notifications.notifyUsers(assigneeIds, { ...payloadBase, type: 'INCIDENCIA_CERRADA', title: 'Incidencia cerrada', message: `La incidencia ${incident.code} fue cerrada.` })
      return
    }
    if (to === 'RECHAZADA') {
      if (presidentId) await this.notifications.notifyUsers([presidentId], { ...payloadBase, type: 'VERIFICACION_RECHAZADA', title: 'Reporte rechazado', message: `Su reporte ${incident.code} fue rechazado.${observation ? ` Motivo: ${observation}` : ''}` })
      return
    }
    await this.notifications.notifyUsers(assigneeIds, { ...payloadBase, type: 'CAMBIO_ESTADO', title: 'Cambio de estado', message: `La incidencia ${incident.code} cambió a ${to}.` })
  }
  async validatePriority(id: string, dto: ValidatePriorityDto, actor: AuthUser) {
    const incident = await this.prisma.incident.findUnique({ where: { id } })
    if (!incident) throw new NotFoundException('Incidencia no encontrada')
    if (!incident.suggestedPriority) {
      throw new BadRequestException('La incidencia no tiene una prioridad sugerida por el sistema')
    }

    const isModify = dto.decision === 'MODIFICAR'
    if (isModify && (!dto.priority || !dto.notes?.trim())) {
      throw new BadRequestException('Para modificar la prioridad debe indicar la nueva prioridad y una justificación')
    }
    const validatedPriority = isModify ? dto.priority! : incident.suggestedPriority

    const result = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.incident.update({
        where: { id },
        data: {
          validatedPriority,
          priorityValidationStatus: isModify ? 'MODIFICADA' : 'APROBADA',
          priorityValidationNotes: dto.notes ?? null,
          validatedById: actor.id,
          validatedAt: new Date(),
        },
      })
      await tx.incidentHistory.create({
        data: {
          incidentId: id,
          actorId: actor.id,
          action: isModify ? 'PRIORIDAD_MODIFICADA' : 'PRIORIDAD_APROBADA',
          changes: { suggested: incident.suggestedPriority, previousValidated: incident.validatedPriority, newValidated: validatedPriority, notes: dto.notes ?? null, actorRole: actor.roleName },
        },
      })
      return updated
    })

    await this.notifications.notifyRoles(['ADMIN', 'ENCARGADO'], {
      type: 'PRIORIDAD_MODIFICADA',
      title: isModify ? 'Prioridad modificada' : 'Prioridad aprobada',
      message: `La incidencia ${incident.code}: prioridad ${isModify ? 'modificada' : 'aprobada'} a ${validatedPriority}.`,
      incidentId: id,
    }, [actor.id])

    return result
  }

  async assign(id: string, dto: AssignIncidentDto, actor: AuthUser) {
    if (!isManager(actor.roleName)) throw new ForbiddenException('No tiene permisos para asignar técnicos')
    const incident = await this.prisma.incident.findUnique({ where: { id } })
    if (!incident) throw new NotFoundException('Incidencia no encontrada')

    const department = await this.prisma.department.findUnique({ where: { id: dto.departmentId } })
    if (!department || !department.active) {
      throw new BadRequestException('La dependencia no existe o está inactiva')
    }

    const assigneeIds = Array.from(new Set([...(dto.assigneeIds ?? []), ...(dto.assigneeId ? [dto.assigneeId] : [])])).filter(Boolean)
    if (assigneeIds.length === 0) {
      throw new BadRequestException('Debe seleccionar al menos un técnico')
    }

    const assignees = await this.prisma.user.findMany({
      where: { id: { in: assigneeIds }, active: true },
      include: { role: true },
    })
    if (assignees.length !== assigneeIds.length) {
      throw new BadRequestException('Uno o más técnicos no existen o están inactivos')
    }
    const notTech = assignees.find((u) => u.role.name !== TECH_ROLE)
    if (notTech) {
      throw new BadRequestException(`El usuario ${notTech.fullName} no tiene rol de técnico`)
    }

    const created = await this.prisma.$transaction(async (tx) => {
      // deactivate active assignments not in new set (reassignment)
      await tx.incidentAssignment.updateMany({
        where: { incidentId: id, active: true, assigneeId: { notIn: assigneeIds } },
        data: { active: false, status: 'CANCELADA' },
      })

      const results = [] as any[]
      for (const assignee of assignees) {
        const existing = await tx.incidentAssignment.findFirst({
          where: { incidentId: id, assigneeId: assignee.id, active: true },
        })
        if (existing) {
          results.push(existing)
          continue
        }
        const assignment = await tx.incidentAssignment.create({
          data: {
            incidentId: id,
            departmentId: dto.departmentId,
            assigneeId: assignee.id,
            assignedById: actor.id,
            observations: dto.observations?.trim() || null,
            status: 'PENDIENTE',
            active: true,
          },
        })
        results.push(assignment)
      }

      const primaryAssigneeId = assigneeIds[0] ?? null
      await tx.incident.update({
        where: { id },
        data: {
          departmentId: dto.departmentId,
          assigneeId: primaryAssigneeId,
          assignedAt: incident.assignedAt ?? new Date(),
        },
      })
      await tx.incidentHistory.create({
        data: {
          incidentId: id,
          actorId: actor.id,
          action: 'ASIGNACION_TECNICO',
          changes: { department: department.name, assignees: assignees.map(a => ({ id: a.id, name: a.fullName })), observations: dto.observations?.trim() || null, actorRole: actor.roleName },
        },
      })
      return results
    })

    await this.notifications.notifyUsers(assigneeIds, {
      type: 'NUEVA_ASIGNACION',
      title: 'Nueva asignación',
      message: `Se le asignó la incidencia ${incident.code} para verificación.`,
      incidentId: id,
    })

    return { data: created, count: created.length }
  }

  async myAssignments(actor: AuthUser, query: IncidentQueryDto) {
    if (actor.roleName !== TECH_ROLE && !isManager(actor.roleName)) {
      throw new ForbiddenException('No tiene permisos para consultar asignaciones')
    }
    const page = query.page ?? 1
    const pageSize = query.pageSize ?? 10
    const where: Prisma.IncidentAssignmentWhereInput = {
      active: true,
      ...(actor.roleName === TECH_ROLE ? { assigneeId: actor.id } : {}),
      ...(query.status ? { incident: { status: query.status } } : {}),
    }
    const [total, items] = await Promise.all([
      this.prisma.incidentAssignment.count({ where }),
      this.prisma.incidentAssignment.findMany({
        where,
        include: {
          incident: {
            select: {
              id: true, code: true, title: true, status: true, address: true, createdAt: true,
              category: { select: { name: true, color: true } },
              originReport: { select: { barrio: { select: { name: true } } } },
            },
          },
          department: { select: { id: true, name: true } },
          assignee: { select: { id: true, fullName: true } },
          assignedBy: { select: { id: true, fullName: true } },
        },
        orderBy: { assignedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ])
    return { data: items, meta: { total, page, pageSize, pageCount: Math.max(Math.ceil(total / pageSize), 1) } }
  }

  async technicalValidation(id: string, dto: { isValid: boolean; observation?: string }, actor: AuthUser) {
    if (actor.roleName === 'PRESIDENTE_BARRIO') throw new ForbiddenException('No tiene permisos para validar incidencias')
    if (actor.roleName !== TECH_ROLE && !isManager(actor.roleName)) throw new ForbiddenException('No tiene permisos para validar incidencias')
    const incident = await this.prisma.incident.findUnique({ where: { id }, include: { assignments: { where: { active: true } }, originReport: { select: { reportedById: true } } } })
    if (!incident) throw new NotFoundException('Incidencia no encontrada')
    if (incident.status !== 'EN_VERIFICACION') throw new BadRequestException('Solo se pueden validar incidencias en estado En verificación')
    if (actor.roleName === TECH_ROLE) {
      const assigned = incident.assignments.some((a) => a.assigneeId === actor.id)
      if (!assigned) throw new ForbiddenException('Solo el técnico asignado puede validar esta incidencia')
    }
    const observation = dto.observation?.trim() || null
    if (!dto.isValid && (!observation || observation.length < 3)) {
      throw new BadRequestException('Debe registrar una justificación para rechazar la incidencia')
    }
    const to: IncidentStatus = dto.isValid ? 'EN_ATENCION' : 'RECHAZADA'
    this.assertTransition(incident.status, to, actor.roleName)

    const result = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.incident.update({
        where: { id },
        data: {
          status: to,
          resolvedAt: to === 'RECHAZADA' ? new Date() : incident.resolvedAt,
          closedAt: to === 'RECHAZADA' ? new Date() : incident.closedAt,
          closedById: to === 'RECHAZADA' ? actor.id : incident.closedById,
        },
      })
      await tx.incidentStatusHistory.create({
        data: { incidentId: id, fromStatus: incident.status, toStatus: to, observation: observation || (dto.isValid ? 'Incidencia validada técnicamente' : 'Incidencia rechazada en validación técnica'), changedById: actor.id },
      })
      await tx.incidentHistory.create({
        data: { incidentId: id, actorId: actor.id, action: dto.isValid ? 'VALIDACION_TECNICA_APROBADA' : 'VALIDACION_TECNICA_RECHAZADA', changes: { isValid: dto.isValid, observation, actorRole: actor.roleName } },
      })
      return updated
    })

    if (to === 'RECHAZADA') {
      const presidentId = incident.originReport?.reportedById
      if (presidentId) await this.notifications.notifyUsers([presidentId], { type: 'INCIDENCIA_CERRADA', title: 'Reporte rechazado', message: `Su reporte ${incident.code} fue rechazado.${observation ? ` Motivo: ${observation}` : ''}`, incidentId: id })
    } else {
      const assigneeIds = incident.assignments.map(a => a.assigneeId).filter((x): x is string => Boolean(x))
      await this.notifications.notifyUsers(assigneeIds, { type: 'CAMBIO_ESTADO', title: 'Incidencia en atención', message: `La incidencia ${incident.code} fue validada y pasó a En atención.`, incidentId: id })
    }
    return result
  }

  async submitVerification(incidentId: string, assignmentId: string, dto: SubmitVerificationDto, actor: AuthUser) {
    const assignment = await this.prisma.incidentAssignment.findUnique({
      where: { id: assignmentId },
      include: { incident: { include: { originReport: { select: { reportedById: true } } } } },
    })
    if (!assignment || assignment.incidentId !== incidentId) throw new NotFoundException('Asignación no encontrada')
    if (actor.roleName === TECH_ROLE && assignment.assigneeId !== actor.id) {
      throw new ForbiddenException('Solo puede enviar su propia verificación')
    }
    if (!isManager(actor.roleName) && actor.roleName !== TECH_ROLE) {
      throw new ForbiddenException('No tiene permisos para enviar verificación')
    }
    if (!assignment.active) throw new BadRequestException('La asignación no está activa')
    if (assignment.incident.status !== 'EN_ATENCION' && assignment.incident.status !== 'REQUIERE_NUEVA_VERIFICACION') {
      throw new BadRequestException('La incidencia debe estar en atención para registrar el resultado')
    }

    const resolutionStatus = dto.resolutionStatus ?? null
    const observations = dto.observations?.trim() || null
    const isResolved = resolutionStatus === 'RESUELTA'
    const isNotResolved = resolutionStatus === 'NO_RESUELTA' || resolutionStatus === 'SOLO_VERIFICADA'
    if (!isResolved && !isNotResolved) {
      throw new BadRequestException('Debe indicar el resultado de la intervención')
    }
    if (isNotResolved && (!observations || observations.length < 3)) {
      throw new BadRequestException('Debe registrar una justificación cuando la incidencia no queda resuelta')
    }

    const nextIncidentStatus: IncidentStatus = isResolved ? 'SOLUCIONADA' : 'REQUIERE_NUEVA_VERIFICACION'
    const nextAssignmentStatus: AssignmentStatus = isResolved ? 'VERIFICACION_ENVIADA' : 'REQUIERE_NUEVA_VERIFICACION'
    const resolutionLabel =
      resolutionStatus === 'RESUELTA' ? 'Resuelta' : resolutionStatus === 'NO_RESUELTA' ? 'No resuelta' : 'Solo verificada'
    const historyObservation = [`Resultado: ${resolutionLabel}`, observations].filter(Boolean).join('. ')

    const result = await this.prisma.$transaction(async (tx) => {
      if (assignment.incident.status === 'REQUIERE_NUEVA_VERIFICACION') {
        await tx.incidentStatusHistory.create({
          data: { incidentId, fromStatus: 'REQUIERE_NUEVA_VERIFICACION', toStatus: 'EN_ATENCION', observation: 'El técnico retoma la atención de la incidencia', changedById: actor.id },
        })
        await tx.incidentHistory.create({
          data: { incidentId, actorId: actor.id, action: 'REANUDA_ATENCION', changes: { assignmentId, actorRole: actor.roleName } },
        })
      }
      const updated = await tx.incidentAssignment.update({
        where: { id: assignmentId },
        data: {
          status: nextAssignmentStatus,
          verificationExists: dto.exists,
          verificationNotes: observations,
          resolutionStatus,
          submittedAt: new Date(),
        },
      })
      await tx.incident.update({
        where: { id: incidentId },
        data: { status: nextIncidentStatus, resolvedAt: isResolved ? new Date() : assignment.incident.resolvedAt },
      })
      await tx.incidentStatusHistory.create({
        data: { incidentId, fromStatus: 'EN_ATENCION', toStatus: nextIncidentStatus, observation: historyObservation, changedById: actor.id },
      })
      await tx.incidentHistory.create({
        data: { incidentId, actorId: actor.id, action: isResolved ? 'SOLUCION_REGISTRADA' : 'NUEVA_VERIFICACION_SOLICITADA', changes: { assignmentId, exists: dto.exists, resolutionStatus, observations, actorRole: actor.roleName } },
      })
      return updated
    })

    await this.notifications.notifyRoles(['ENCARGADO', 'ADMIN'], {
      type: isResolved ? 'VERIFICACION_ENVIADA' : 'NUEVA_VERIFICACION_SOLICITADA',
      title: isResolved ? 'Solución registrada' : 'Nueva verificación solicitada',
      message: isResolved
        ? `La incidencia ${assignment.incident.code} fue marcada como solucionada por el técnico.`
        : `La incidencia ${assignment.incident.code} requiere nueva verificación.${observations ? ` Motivo: ${observations}` : ''}`,
      incidentId,
    }, [actor.id])

    return result
  }

  async reviewVerification(incidentId: string, assignmentId: string, dto: ReviewVerificationDto, actor: AuthUser) {
    if (!isManager(actor.roleName)) throw new ForbiddenException('Solo el encargado o administrador puede revisar la solución')
    const assignment = await this.prisma.incidentAssignment.findUnique({ where: { id: assignmentId }, include: { incident: { include: { originReport: { select: { reportedById: true } } } } } })
    if (!assignment || assignment.incidentId !== incidentId) throw new NotFoundException('Asignación no encontrada')
    if (assignment.incident.status !== 'SOLUCIONADA') {
      throw new BadRequestException('Solo se pueden revisar incidencias en estado Solucionada')
    }

    const decision = dto.decision
    const observations = dto.observations?.trim() || null
    if ((decision === 'RECHAZAR' || decision === 'REQUIERE_NUEVA_VERIFICACION') && (!observations || observations.length < 3)) {
      throw new BadRequestException('Debe registrar una observación/justificación para esta decisión')
    }

    const nextAssignmentStatus: AssignmentStatus = decision === 'APROBAR' ? 'APROBADA' : decision === 'RECHAZAR' ? 'RECHAZADA' : 'REQUIERE_NUEVA_VERIFICACION'
    const nextIncidentStatus: IncidentStatus = decision === 'APROBAR' ? 'CERRADA' : decision === 'RECHAZAR' ? 'RECHAZADA' : 'REQUIERE_NUEVA_VERIFICACION'

    const result = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.incidentAssignment.update({
        where: { id: assignmentId },
        data: { status: nextAssignmentStatus, reviewedAt: new Date(), reviewedById: actor.id, reviewNotes: observations },
      })
      await tx.incident.update({
        where: { id: incidentId },
        data: {
          status: nextIncidentStatus,
          closedAt: decision === 'APROBAR' ? new Date() : null,
          closedById: decision === 'APROBAR' ? actor.id : null,
          resolvedAt: decision === 'APROBAR' ? (assignment.incident.resolvedAt ?? new Date()) : assignment.incident.resolvedAt,
        },
      })
      await tx.incidentStatusHistory.create({
        data: { incidentId, fromStatus: assignment.incident.status, toStatus: nextIncidentStatus, observation: observations || `Revisión: ${decision.toLowerCase()}`, changedById: actor.id },
      })
      await tx.incidentHistory.create({
        data: { incidentId, actorId: actor.id, action: decision === 'APROBAR' ? 'SOLUCION_APROBADA_CIERRE' : decision === 'RECHAZAR' ? 'INCIDENCIA_RECHAZADA' : 'NUEVA_VERIFICACION_SOLICITADA', changes: { assignmentId, decision, observations, actorRole: actor.roleName } },
      })
      return updated
    })

    const assigneeIds = assignment.assigneeId ? [assignment.assigneeId] : []
    if (decision === 'APROBAR') {
      await this.notifications.notifyUsers(assigneeIds, { type: 'VERIFICACION_APROBADA', title: 'Solución aprobada', message: `La solución de ${assignment.incident.code} fue aprobada y la incidencia se cerró.`, incidentId })
      const presidentId = assignment.incident.originReport?.reportedById
      if (presidentId) await this.notifications.notifyUsers([presidentId], { type: 'INCIDENCIA_CERRADA', title: 'Incidencia cerrada', message: `Su reporte ${assignment.incident.code} fue resuelto y cerrado.`, incidentId })
    } else if (decision === 'RECHAZAR') {
      await this.notifications.notifyUsers(assigneeIds, { type: 'VERIFICACION_RECHAZADA', title: 'Incidencia rechazada', message: `La incidencia ${assignment.incident.code} fue rechazada.${observations ? ` Motivo: ${observations}` : ''}`, incidentId })
      const presidentId = assignment.incident.originReport?.reportedById
      if (presidentId) await this.notifications.notifyUsers([presidentId], { type: 'VERIFICACION_RECHAZADA', title: 'Reporte rechazado', message: `Su reporte ${assignment.incident.code} fue rechazado.${observations ? ` Motivo: ${observations}` : ''}`, incidentId })
    } else {
      await this.notifications.notifyUsers(assigneeIds, { type: 'NUEVA_VERIFICACION_SOLICITADA', title: 'Nueva verificación solicitada', message: `Se solicitó una nueva verificación para ${assignment.incident.code}.${observations ? ` Motivo: ${observations}` : ''}`, incidentId })
    }
    return result
  }

  async closeIncident(id: string, dto: { observation: string }, actor: AuthUser) {
    if (!isManager(actor.roleName)) throw new ForbiddenException('Solo el encargado o administrador puede cerrar incidencias')
    const incident = await this.prisma.incident.findUnique({ where: { id }, include: { originReport: { select: { reportedById: true } } } })
    if (!incident) throw new NotFoundException('Incidencia no encontrada')
    if (incident.status === 'CERRADA') throw new BadRequestException('La incidencia ya está cerrada')
    if (incident.status !== 'SOLUCIONADA') {
      throw new BadRequestException('Solo se pueden cerrar incidencias que estén en estado Solucionada')
    }
    const observation = dto.observation?.trim()
    if (!observation || observation.length < 3) throw new BadRequestException('La observación de cierre es obligatoria')

    const result = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.incident.update({ where: { id }, data: { status: 'CERRADA', closedAt: new Date(), closedById: actor.id, resolvedAt: incident.resolvedAt ?? new Date() } })
      await tx.incidentStatusHistory.create({ data: { incidentId: id, fromStatus: incident.status, toStatus: 'CERRADA', observation, changedById: actor.id } })
      await tx.incidentHistory.create({ data: { incidentId: id, actorId: actor.id, action: 'CIERRE', changes: { from: incident.status, observation, actorRole: actor.roleName } } })
      return updated
    })

    const presidentId = incident.originReport?.reportedById
    if (presidentId) await this.notifications.notifyUsers([presidentId], { type: 'INCIDENCIA_CERRADA', title: 'Incidencia cerrada', message: `Su reporte ${incident.code} fue cerrado.`, incidentId: id })
    const assigneeIds = (await this.prisma.incidentAssignment.findMany({ where: { incidentId: id, active: true, assigneeId: { not: null } }, select: { assigneeId: true } })).map(a => a.assigneeId!)
    await this.notifications.notifyUsers(assigneeIds, { type: 'INCIDENCIA_CERRADA', title: 'Incidencia cerrada', message: `La incidencia ${incident.code} fue cerrada.`, incidentId: id })
    return result
  }

  async reopenIncident(id: string, dto: { observation: string }, actor: AuthUser) {
    if (!isManager(actor.roleName)) throw new ForbiddenException('Solo el encargado o administrador puede reabrir incidencias')
    const incident = await this.prisma.incident.findUnique({ where: { id } })
    if (!incident) throw new NotFoundException('Incidencia no encontrada')
    if (incident.status !== 'CERRADA' && incident.status !== 'RECHAZADA') {
      throw new BadRequestException('Solo se pueden reabrir incidencias cerradas o rechazadas')
    }
    const observation = dto.observation?.trim()
    if (!observation || observation.length < 3) throw new BadRequestException('La observación de reapertura es obligatoria')
    const result = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.incident.update({ where: { id }, data: { status: 'EN_VERIFICACION', closedAt: null, closedById: null, resolvedAt: null } })
      await tx.incidentStatusHistory.create({ data: { incidentId: id, fromStatus: incident.status, toStatus: 'EN_VERIFICACION', observation, changedById: actor.id } })
      await tx.incidentHistory.create({ data: { incidentId: id, actorId: actor.id, action: 'REAPERTURA', changes: { from: incident.status, observation, actorRole: actor.roleName } } })
      return updated
    })
    return result
  }

  async getEvidenceFile(incidentId: string, evidenceId: string) {
    const evidence = await this.prisma.incidentEvidence.findFirst({
      where: { id: evidenceId, OR: [{ incidentId }, { report: { incidentId } }] },
    })
    if (!evidence) throw new NotFoundException('Evidencia no encontrada')

    const buffer = await readEvidenceFile(evidence.fileKey)
    if (!buffer) {
      throw new NotFoundException('El archivo de la evidencia no está disponible')
    }
    return { buffer, mimeType: evidence.mimeType, originalName: evidence.originalName }
  }
}
