import { Injectable, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import bcrypt from 'bcryptjs'
import { PrismaService } from '../../database/prisma.service.js'
import type { LoginDto } from './dto/login.dto.js'

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: { role: true, department: true, barrio: true, president: true },
    })

    const valid =
      user &&
      user.active &&
      (await bcrypt.compare(dto.password, user.passwordHash))
    if (!valid) {
      throw new UnauthorizedException('Credenciales inválidas')
    }

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
    })

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    })

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role.name,
        department: user.department?.name ?? null,
        barrio: user.barrio
          ? { id: user.barrio.id, name: user.barrio.name }
          : null,
        presidentId: user.presidentId ?? null,
        president: user.president
          ? {
              id: user.president.id,
              fullName: user.president.fullName,
              email: user.president.email,
              active: user.president.active,
            }
          : null,
      },
    }
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
        department: true,
        barrio: true,
        president: true,
      },
    })
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
      role: user.role.name,
      department: user.department?.name ?? null,
      barrio: user.barrio
        ? { id: user.barrio.id, name: user.barrio.name }
        : null,
      presidentId: user.presidentId ?? null,
      president: user.president
        ? {
            id: user.president.id,
            fullName: user.president.fullName,
            email: user.president.email,
            active: user.president.active,
          }
        : null,
      permissions: user.role.permissions.map((rp) => rp.permission.code),
    }
  }
}
