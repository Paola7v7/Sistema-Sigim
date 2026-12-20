import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { PrismaService } from '../../database/prisma.service.js'
import type { CreateBarrioDto } from './dto/create-barrio.dto.js'
import type { UpdateBarrioDto } from './dto/update-barrio.dto.js'

const barrioSelect = {
  id: true,
  name: true,
  active: true,
  users: {
    where: { active: true, role: { name: 'PRESIDENTE_BARRIO' } },
    select: { id: true, fullName: true, email: true },
    take: 1,
  },
} as const

@Injectable()
export class BarriosService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(active?: boolean) {
    const barrios = await this.prisma.barrio.findMany({
      where: active === undefined ? {} : { active },
      orderBy: { name: 'asc' },
      select: barrioSelect,
    })
    return barrios.map((barrio) => ({
      id: barrio.id,
      name: barrio.name,
      active: barrio.active,
      president: barrio.users[0] ?? null,
    }))
  }

  async create(dto: CreateBarrioDto) {
    const existing = await this.prisma.barrio.findUnique({
      where: { name: dto.name },
    })
    if (existing) {
      throw new ConflictException('Ya existe un barrio con ese nombre')
    }
    return this.prisma.barrio.create({
      data: dto,
      select: { id: true, name: true, active: true },
    })
  }

  async update(id: string, dto: UpdateBarrioDto) {
    const barrio = await this.prisma.barrio.findUnique({ where: { id } })
    if (!barrio) throw new NotFoundException('Barrio no encontrado')
    if (dto.name && dto.name !== barrio.name) {
      const existing = await this.prisma.barrio.findUnique({
        where: { name: dto.name },
      })
      if (existing) {
        throw new ConflictException('Ya existe un barrio con ese nombre')
      }
    }
    return this.prisma.barrio.update({
      where: { id },
      data: dto,
      select: { id: true, name: true, active: true },
    })
  }

  async setActive(id: string, active: boolean) {
    const barrio = await this.prisma.barrio.findUnique({ where: { id } })
    if (!barrio) throw new NotFoundException('Barrio no encontrado')
    return this.prisma.barrio.update({
      where: { id },
      data: { active },
      select: { id: true, name: true, active: true },
    })
  }
}
