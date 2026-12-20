import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../database/prisma.service.js'
import type { CreateCategoryDto } from './dto/create-category.dto.js'
import type { UpdateCategoryDto } from './dto/update-category.dto.js'

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(active?: boolean) {
    return this.prisma.category.findMany({
      where: active === undefined ? {} : { active },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        description: true,
        color: true,
        icon: true,
        active: true,
      },
    })
  }

  async create(dto: CreateCategoryDto) {
    const existing = await this.prisma.category.findUnique({
      where: { name: dto.name },
    })
    if (existing) {
      throw new ConflictException('Ya existe una categoría con ese nombre')
    }
    return this.prisma.category.create({ data: dto })
  }

  async update(id: string, dto: UpdateCategoryDto) {
    const category = await this.prisma.category.findUnique({ where: { id } })
    if (!category) throw new NotFoundException('Categoría no encontrada')
    if (dto.name && dto.name !== category.name) {
      const existing = await this.prisma.category.findUnique({
        where: { name: dto.name },
      })
      if (existing) {
        throw new ConflictException('Ya existe una categoría con ese nombre')
      }
    }
    return this.prisma.category.update({ where: { id }, data: dto })
  }

  async setActive(id: string, active: boolean) {
    const category = await this.prisma.category.findUnique({ where: { id } })
    if (!category) throw new NotFoundException('Categoría no encontrada')
    return this.prisma.category.update({ where: { id }, data: { active } })
  }
}
