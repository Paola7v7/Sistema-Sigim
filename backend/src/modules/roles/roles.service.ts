import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { PrismaService } from '../../database/prisma.service.js'

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.role.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        description: true,
        permissions: { select: { permission: { select: { code: true } } } },
        _count: { select: { users: true } },
      },
    })
  }

  findAllPermissions() {
    return this.prisma.permission.findMany({
      orderBy: { code: 'asc' },
      select: { code: true, description: true },
    })
  }

  async updatePermissions(roleId: string, codes: string[]) {
    const role = await this.prisma.role.findUnique({ where: { id: roleId } })
    if (!role) throw new NotFoundException('Rol no encontrado')
    if (role.name === 'ADMIN') {
      throw new BadRequestException(
        'El rol Administrador tiene acceso completo y no puede modificarse',
      )
    }
    const permissions = await this.prisma.permission.findMany({
      where: { code: { in: codes } },
      select: { id: true },
    })
    if (permissions.length !== codes.length) {
      throw new BadRequestException('Uno o más permisos no existen')
    }
    await this.prisma.$transaction([
      this.prisma.rolePermission.deleteMany({ where: { roleId } }),
      this.prisma.rolePermission.createMany({
        data: permissions.map((permission) => ({
          roleId,
          permissionId: permission.id,
        })),
      }),
    ])
    return this.prisma.role.findUniqueOrThrow({
      where: { id: roleId },
      select: {
        id: true,
        name: true,
        permissions: { select: { permission: { select: { code: true } } } },
      },
    })
  }
}
