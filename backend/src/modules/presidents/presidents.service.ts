import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { PrismaService } from '../../database/prisma.service.js'
import type { CreatePresidentDto } from './dto/create-president.dto.js'
import type { UpdatePresidentDto } from './dto/update-president.dto.js'
import type { CreatePresidentAssignmentDto } from './dto/create-president-assignment.dto.js'

@Injectable()
export class PresidentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(active?: boolean) {
    return this.prisma.president.findMany({
      where: active === undefined ? {} : { active },
      orderBy: { fullName: 'asc' },
      include: {
        assignments: {
          where: { isActive: true },
          include: {
            barrio: { select: { id: true, name: true } },
          },
          orderBy: { startedAt: 'desc' },
        },
      },
    })
  }

  async findOne(id: string) {
    const president = await this.prisma.president.findUnique({
      where: { id },
      include: {
        assignments: {
          include: {
            barrio: { select: { id: true, name: true } },
          },
          orderBy: { startedAt: 'desc' },
        },
        user: { select: { id: true, email: true, fullName: true, active: true } },
      },
    })
    if (!president) throw new NotFoundException('Presidente no encontrado')
    return president
  }

  async create(dto: CreatePresidentDto) {
    if (dto.email) {
      const existing = await this.prisma.president.findFirst({
        where: { email: dto.email },
      })
      if (existing) {
        throw new ConflictException('Ya existe un presidente con ese correo')
      }
    }

    return this.prisma.president.create({
      data: {
        fullName: dto.fullName,
        ...(dto.documentId ? { documentId: dto.documentId } : {}),
        ...(dto.email ? { email: dto.email } : {}),
        ...(dto.phone ? { phone: dto.phone } : {}),
      },
      include: {
        assignments: {
          include: {
            barrio: { select: { id: true, name: true } },
          },
        },
      },
    })
  }

  async update(id: string, dto: UpdatePresidentDto) {
    const president = await this.prisma.president.findUnique({
      where: { id },
    })
    if (!president) throw new NotFoundException('Presidente no encontrado')

    if (dto.email && dto.email !== president.email) {
      const existing = await this.prisma.president.findFirst({
        where: { email: dto.email },
      })
      if (existing) {
        throw new ConflictException('Ya existe un presidente con ese correo')
      }
    }

    return this.prisma.president.update({
      where: { id },
      data: {
        ...(dto.fullName ? { fullName: dto.fullName } : {}),
        ...(dto.documentId !== undefined ? { documentId: dto.documentId } : {}),
        ...(dto.email ? { email: dto.email } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
        ...(dto.active !== undefined ? { active: dto.active } : {}),
      },
      include: {
        assignments: {
          include: {
            barrio: { select: { id: true, name: true } },
          },
          orderBy: { startedAt: 'desc' },
        },
      },
    })
  }

  async createAssignment(dto: CreatePresidentAssignmentDto) {
    const president = await this.prisma.president.findUnique({
      where: { id: dto.presidentId },
    })
    if (!president) throw new NotFoundException('Presidente no encontrado')
    if (!president.active) {
      throw new BadRequestException('El presidente no está activo')
    }

    const barrio = await this.prisma.barrio.findUnique({
      where: { id: dto.barrioId },
    })
    if (!barrio) throw new NotFoundException('Barrio no encontrado')
    if (!barrio.active) {
      throw new BadRequestException('El barrio está inactivo')
    }

    const startedAt = new Date(dto.startedAt)
    const endedAt = dto.endedAt ? new Date(dto.endedAt) : null

    if (endedAt && endedAt <= startedAt) {
      throw new BadRequestException(
        'La fecha de finalización debe ser posterior a la fecha de inicio',
      )
    }

    // Si la asignación está activa, desactivar cualquier otra asignación activa del mismo barrio
    // (una excepción solo si el administrador lo decide explícitamente)
    const existingActive = await this.prisma.presidentAssignment.findFirst({
      where: {
        barrioId: dto.barrioId,
        isActive: true,
        presidentId: { not: dto.presidentId },
      },
    })
    if (existingActive) {
      throw new ConflictException(
        'Este barrio ya tiene un presidente activo asignado. Desactive la asignación actual antes de crear una nueva.',
      )
    }

    return this.prisma.$transaction(async (tx) => {
      const assignment = await tx.presidentAssignment.create({
        data: {
          presidentId: dto.presidentId,
          barrioId: dto.barrioId,
          startedAt,
          ...(endedAt ? { endedAt } : {}),
          isActive: true,
        },
        include: {
          president: { select: { id: true, fullName: true, email: true } },
          barrio: { select: { id: true, name: true } },
        },
      })

      return assignment
    })
  }

  async endAssignment(assignmentId: string) {
    const assignment = await this.prisma.presidentAssignment.findUnique({
      where: { id: assignmentId },
      include: { president: true, barrio: true },
    })
    if (!assignment) throw new NotFoundException('Asignación no encontrada')
    if (!assignment.isActive) {
      throw new BadRequestException('La asignación ya está inactiva')
    }

    return this.prisma.presidentAssignment.update({
      where: { id: assignmentId },
      data: {
        isActive: false,
        endedAt: new Date(),
      },
      include: {
        president: { select: { id: true, fullName: true, email: true } },
        barrio: { select: { id: true, name: true } },
      },
    })
  }

  async getActivePresidentForBarrio(barrioId: string) {
    const assignment = await this.prisma.presidentAssignment.findFirst({
      where: {
        barrioId,
        isActive: true,
        president: { active: true },
      },
      include: {
        president: true,
      },
      orderBy: { startedAt: 'desc' },
    })
    return assignment ? assignment.president : null
  }

  async getAssignmentsForBarrio(barrioId: string) {
    return this.prisma.presidentAssignment.findMany({
      where: { barrioId },
      include: {
        president: { select: { id: true, fullName: true, email: true, active: true } },
      },
      orderBy: { startedAt: 'desc' },
    })
  }
}
