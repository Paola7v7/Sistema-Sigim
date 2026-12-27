import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { IncidentTypesService } from './incident-types.service.js'
import { CreateIncidentTypeDto } from './dto/create-incident-type.dto.js'
import { UpdateIncidentTypeDto } from './dto/update-incident-type.dto.js'
import { RequirePermissions } from '../../common/decorators/access.decorators.js'
import { ToggleActiveDto } from '../../common/dto/toggle-active.dto.js'

@ApiTags('incident-types')
@ApiBearerAuth()
@Controller('incident-types')
export class IncidentTypesController {
  constructor(private readonly service: IncidentTypesService) {}

  @Get()
  @ApiOperation({ summary: 'Listar tipos de incidencia, opcionalmente filtrados por categoría' })
  async findAll(
    @Query('categoryId') categoryId?: string,
    @Query('active') active?: string,
  ) {
    const filter =
      active === undefined ? undefined : active === 'true' || active === '1'
    return { data: await this.service.findAll(categoryId, filter) }
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un tipo de incidencia por su ID' })
  async findOne(@Param('id') id: string) {
    return { data: await this.service.findOne(id) }
  }

  @Post()
  @RequirePermissions('categories:manage')
  @ApiOperation({ summary: 'Crear un tipo de incidencia dentro de una categoría' })
  async create(@Body() dto: CreateIncidentTypeDto) {
    return { data: await this.service.create(dto) }
  }

  @Patch(':id')
  @RequirePermissions('categories:manage')
  @ApiOperation({ summary: 'Actualizar un tipo de incidencia' })
  async update(@Param('id') id: string, @Body() dto: UpdateIncidentTypeDto) {
    return { data: await this.service.update(id, dto) }
  }

  @Patch(':id/status')
  @RequirePermissions('categories:manage')
  @ApiOperation({ summary: 'Activar o desactivar un tipo de incidencia' })
  async setActive(@Param('id') id: string, @Body() dto: ToggleActiveDto) {
    return { data: await this.service.setActive(id, dto.active) }
  }
}
