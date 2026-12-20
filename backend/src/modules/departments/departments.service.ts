import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../database/prisma.service.js'
import type { CreateDepartmentDto } from './dto/create-department.dto.js'
import type { UpdateDepartmentDto } from './dto/update-department.dto.js'

@Injectable()
export class DepartmentsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(active?: boolean) {
    return this.prisma.department.findMany({
      where: active === undefined ? {} : { active },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        contactName: true,
        email: true,
        phone: true,
        active: true,
        _count: { select: { users: true } },
      },
    })
  }

  async create(dto: CreateDepartmentDto) {
    const existing = await this.prisma.department.findUnique({
      where: { name: dto.name },
    })
    if (existing) {
      throw new ConflictException('Ya existe una dependencia con ese nombre')
    }
    return this.prisma.department.create({ data: dto })
  }

  async update(id: string, dto: UpdateDepartmentDto) {
    const department = await this.prisma.department.findUnique({ where: { id } })
    if (!department) throw new NotFoundException('Dependencia no encontrada')
    if (dto.name && dto.name !== department.name) {
      const existing = await this.prisma.department.findUnique({
        where: { name: dto.name },
      })
      if (existing) {
        throw new ConflictException('Ya existe una dependencia con ese nombre')
      }
    }
    return this.prisma.department.update({ where: { id }, data: dto })
  }

  async setActive(id: string, active: boolean) {
    const department = await this.prisma.department.findUnique({ where: { id } })
    if (!department) throw new NotFoundException('Dependencia no encontrada')
    return this.prisma.department.update({ where: { id }, data: { active } })
  }

  findOfficials(departmentId: string) {
    return this.prisma.user.findMany({
      where: { departmentId, active: true },
      orderBy: { fullName: 'asc' },
      select: { id: true, fullName: true, email: true },
    })
  }
}
