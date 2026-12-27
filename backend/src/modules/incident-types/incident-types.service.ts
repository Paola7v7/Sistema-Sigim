import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { PrismaService } from '../../database/prisma.service.js'
import type { CreateIncidentTypeDto } from './dto/create-incident-type.dto.js'
import type { UpdateIncidentTypeDto } from './dto/update-incident-type.dto.js'

@Injectable()
export class IncidentTypesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(categoryId?: string, active?: boolean) {
    return this.prisma.incidentType.findMany({
      where: {
        ...(categoryId ? { categoryId } : {}),
        ...(active === undefined ? {} : { active }),
      },
      orderBy: { name: 'asc' },
      include: {
        category: { select: { id: true, name: true } },
      },
    })
  }

  async findOne(id: string) {
    const incidentType = await this.prisma.incidentType.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, name: true } },
      },
    })
    if (!incidentType) throw new NotFoundException('Tipo de incidencia no encontrado')
    return incidentType
  }

  async create(dto: CreateIncidentTypeDto) {
    const category = await this.prisma.category.findUnique({
      where: { id: dto.categoryId },
    })
    if (!category) {
      throw new NotFoundException('La categoría indicada no existe')
    }

    const existing = await this.prisma.incidentType.findFirst({
      where: {
        categoryId: dto.categoryId,
        name: dto.name,
      },
    })
    if (existing) {
      throw new ConflictException(
        'Ya existe un tipo de incidencia con ese nombre en esta categoría',
      )
    }

    return this.prisma.incidentType.create({
      data: {
        name: dto.name,
        categoryId: dto.categoryId,
        ...(dto.description ? { description: dto.description } : {}),
      },
      include: {
        category: { select: { id: true, name: true } },
      },
    })
  }

  async update(id: string, dto: UpdateIncidentTypeDto) {
    const incidentType = await this.prisma.incidentType.findUnique({
      where: { id },
    })
    if (!incidentType) throw new NotFoundException('Tipo de incidencia no encontrado')

    if (dto.categoryId && dto.categoryId !== incidentType.categoryId) {
      const category = await this.prisma.category.findUnique({
        where: { id: dto.categoryId },
      })
      if (!category) {
        throw new NotFoundException('La categoría indicada no existe')
      }
    }

    if (dto.name) {
      const existing = await this.prisma.incidentType.findFirst({
        where: {
          categoryId: dto.categoryId ?? incidentType.categoryId,
          name: dto.name,
          id: { not: id },
        },
      })
      if (existing) {
        throw new ConflictException(
          'Ya existe un tipo de incidencia con ese nombre en esta categoría',
        )
      }
    }

    return this.prisma.incidentType.update({
      where: { id },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.categoryId ? { categoryId: dto.categoryId } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
      },
      include: {
        category: { select: { id: true, name: true } },
      },
    })
  }

  async setActive(id: string, active: boolean) {
    const incidentType = await this.prisma.incidentType.findUnique({
      where: { id },
    })
    if (!incidentType) throw new NotFoundException('Tipo de incidencia no encontrado')
    return this.prisma.incidentType.update({
      where: { id },
      data: { active },
    })
  }
}
