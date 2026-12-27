import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { JwtService } from '@nestjs/jwt'
import type { Request } from 'express'
import { PrismaService } from '../../database/prisma.service.js'
import { IS_PUBLIC_KEY, type AuthUser } from '../types/auth-user.js'

type AuthenticatedRequest = Request & { user?: AuthUser }

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    if (isPublic) return true

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>()
    const header = request.headers.authorization
    if (!header?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token de acceso requerido')
    }

    let subject: string
    try {
      const payload = await this.jwtService.verifyAsync<{ sub: string }>(
        header.slice('Bearer '.length),
      )
      subject = payload.sub
    } catch {
      throw new UnauthorizedException('Token inválido o expirado')
    }

    const user = await this.prisma.user.findUnique({
      where: { id: subject },
      include: {
        role: {
          include: {
            permissions: { include: { permission: true } },
          },
        },
      },
    })
    if (!user || !user.active) {
      throw new UnauthorizedException('Usuario inactivo o inexistente')
    }

    request.user = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      roleName: user.role.name,
      departmentId: user.departmentId,
      barrioId: user.barrioId,
      presidentId: user.presidentId,
      permissions: user.role.permissions.map((rp) => rp.permission.code),
    }
    return true
  }
}
