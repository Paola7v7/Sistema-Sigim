import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { Prisma } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { PrismaService } from '../../database/prisma.service.js'
import type { CreateUserDto } from './dto/create-user.dto.js'
import type { UpdateUserDto } from './dto/update-user.dto.js'
import type { UserQueryDto } from './dto/user-query.dto.js'

const publicUserSelect = {
  id: true,
  email: true,
  fullName: true,
  phone: true,
  avatarUrl: true,
  active: true,
  lastLoginAt: true,
  createdAt: true,
  role: { select: { id: true, name: true } },
  department: { select: { id: true, name: true } },
  barrio: { select: { id: true, name: true } },
  president: { select: { id: true, fullName: true, email: true, active: true } },
} satisfies Prisma.UserSelect

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: UserQueryDto) {
    const where: Prisma.UserWhereInput = {
      ...(query.roleId ? { roleId: query.roleId } : {}),
      ...(query.departmentId ? { departmentId: query.departmentId } : {}),
      ...(query.active !== undefined ? { active: query.active } : {}),
      ...(query.search
        ? {
            OR: [
              { fullName: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    }
    const users = await this.prisma.user.findMany({
      where,
      select: publicUserSelect,
      orderBy: { fullName: 'asc' },
    })
    return users
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: publicUserSelect,
    })
    if (!user) throw new NotFoundException('Usuario no encontrado')
    return user
  }

  async create(dto: CreateUserDto) {
    const email = dto.email.toLowerCase()
    const existing = await this.prisma.user.findUnique({ where: { email } })
    if (existing) {
      throw new ConflictException('Ya existe un usuario con ese correo')
    }
    const role = await this.prisma.role.findUnique({
      where: { id: dto.roleId },
    })
    if (!role) throw new BadRequestException('El rol indicado no existe')
    if (dto.departmentId) {
      const department = await this.prisma.department.findUnique({
        where: { id: dto.departmentId },
      })
      if (!department) {
        throw new BadRequestException('La dependencia indicada no existe')
      }
    }
    await this.validateBarrioAssignment(
      role.name,
      dto.barrioId,
      undefined,
    )

    const passwordHash = await bcrypt.hash(dto.password, 12)
    return this.prisma.user.create({
      data: {
        email,
        passwordHash,
        fullName: dto.fullName,
        phone: dto.phone,
        roleId: dto.roleId,
        departmentId: dto.departmentId,
        barrioId: dto.barrioId,
        ...(dto.presidentId ? { presidentId: dto.presidentId } : {}),
      },
      select: publicUserSelect,
    })
  }

  /**
   * A president must belong to a barrio, and a barrio can only have one
   * active president at a time. Other roles cannot hold a barrio.
   */
  private async validateBarrioAssignment(
    roleName: string,
    barrioId: string | undefined,
    currentUserId: string | undefined,
  ) {
    if (roleName !== 'PRESIDENTE_BARRIO') {
      if (barrioId) {
        throw new BadRequestException(
          'Solo un presidente de barrio puede tener un barrio asignado',
        )
      }
      return
    }
    if (!barrioId) {
      throw new BadRequestException(
        'Un presidente de barrio debe tener un barrio asignado',
      )
    }
    const barrio = await this.prisma.barrio.findUnique({
      where: { id: barrioId },
    })
    if (!barrio) {
      throw new BadRequestException('El barrio indicado no existe')
    }
    if (!barrio.active) {
      throw new BadRequestException('El barrio indicado está inactivo')
    }
    const otherPresident = await this.prisma.user.findFirst({
      where: {
        barrioId,
        active: true,
        role: { name: 'PRESIDENTE_BARRIO' },
        ...(currentUserId ? { id: { not: currentUserId } } : {}),
      },
    })
    if (otherPresident) {
      throw new ConflictException(
        'Ese barrio ya tiene un presidente activo asignado',
      )
    }
  }

  async update(id: string, dto: UpdateUserDto) {
    const current = await this.prisma.user.findUnique({
      where: { id },
      include: { role: true },
    })
    if (!current) throw new NotFoundException('Usuario no encontrado')
    if (dto.email) {
      const email = dto.email.toLowerCase()
      const existing = await this.prisma.user.findUnique({ where: { email } })
      if (existing && existing.id !== id) {
        throw new ConflictException('Ya existe un usuario con ese correo')
      }
    }
    let roleName = current.role.name
    if (dto.roleId) {
      const role = await this.prisma.role.findUnique({
        where: { id: dto.roleId },
      })
      if (!role) throw new BadRequestException('El rol indicado no existe')
      roleName = role.name
    }
    if (dto.departmentId) {
      const department = await this.prisma.department.findUnique({
        where: { id: dto.departmentId },
      })
      if (!department) {
        throw new BadRequestException('La dependencia indicada no existe')
      }
    }
    const barrioId =
      dto.barrioId !== undefined ? dto.barrioId : current.barrioId ?? undefined
    await this.validateBarrioAssignment(roleName, barrioId, id)

    return this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.email ? { email: dto.email.toLowerCase() } : {}),
        ...(dto.fullName ? { fullName: dto.fullName } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone || null } : {}),
        ...(dto.roleId ? { roleId: dto.roleId } : {}),
        ...(dto.departmentId ? { departmentId: dto.departmentId } : {}),
        ...(dto.barrioId !== undefined ? { barrioId: dto.barrioId } : {}),
        ...(dto.presidentId !== undefined ? { presidentId: dto.presidentId } : {}),
        ...(roleName === 'PRESIDENTE_BARRIO' && !dto.barrioId && !current.barrioId
          ? { barrioId: null }
          : {}),
        ...(dto.password
          ? { passwordHash: await bcrypt.hash(dto.password, 12) }
          : {}),
      },
      select: publicUserSelect,
    })
  }

  async setActive(id: string, active: boolean, actorId: string) {
    if (id === actorId && !active) {
      throw new BadRequestException('No puede desactivar su propio usuario')
    }
    await this.findOne(id)
    return this.prisma.user.update({
      where: { id },
      data: { active },
      select: publicUserSelect,
    })
  }
}
