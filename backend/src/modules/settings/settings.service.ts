import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { PrismaService } from '../../database/prisma.service.js'
import { validateSettingValue } from './settings.validation.js'

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.systemSetting.findMany({ orderBy: { key: 'asc' } })
  }

  async update(key: string, value: unknown) {
    if (value === undefined) {
      throw new BadRequestException('Debe indicar el valor de la configuración')
    }
    const existing = await this.prisma.systemSetting.findUnique({
      where: { key },
    })
    if (!existing) {
      throw new NotFoundException(`No existe la configuración '${key}'`)
    }
    validateSettingValue(key, value)
    return this.prisma.systemSetting.update({
      where: { key },
      data: { value: value as Prisma.InputJsonValue },
    })
  }
}
