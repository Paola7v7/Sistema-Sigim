import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { CategoriesService } from './categories.service.js'
import { CreateCategoryDto } from './dto/create-category.dto.js'
import { UpdateCategoryDto } from './dto/update-category.dto.js'
import { Public, RequirePermissions } from '../../common/decorators/access.decorators.js'
import { ToggleActiveDto } from '../../common/dto/toggle-active.dto.js'

@ApiTags('categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Listar categorías (opcionalmente solo activas)' })
  async findAll(@Query('active') active?: string) {
    const filter =
      active === undefined ? undefined : active === 'true' || active === '1'
    return { data: await this.categoriesService.findAll(filter) }
  }

  @Post()
  @ApiBearerAuth()
  @RequirePermissions('categories:manage')
  @ApiOperation({ summary: 'Crear categoría' })
  async create(@Body() dto: CreateCategoryDto) {
    return { data: await this.categoriesService.create(dto) }
  }

  @Patch(':id')
  @ApiBearerAuth()
  @RequirePermissions('categories:manage')
  @ApiOperation({ summary: 'Actualizar categoría' })
  async update(@Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    return { data: await this.categoriesService.update(id, dto) }
  }

  @Patch(':id/status')
  @ApiBearerAuth()
  @RequirePermissions('categories:manage')
  @ApiOperation({ summary: 'Activar o desactivar categoría' })
  async setActive(@Param('id') id: string, @Body() dto: ToggleActiveDto) {
    return { data: await this.categoriesService.setActive(id, dto.active) }
  }
}
