import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { BarriosService } from './barrios.service.js'
import { CreateBarrioDto } from './dto/create-barrio.dto.js'
import { UpdateBarrioDto } from './dto/update-barrio.dto.js'
import { RequirePermissions } from '../../common/decorators/access.decorators.js'
import { ToggleActiveDto } from '../../common/dto/toggle-active.dto.js'

@ApiTags('barrios')
@ApiBearerAuth()
@Controller('barrios')
export class BarriosController {
  constructor(private readonly barriosService: BarriosService) {}

  @Get()
  @RequirePermissions('barrios:manage')
  @ApiOperation({ summary: 'Listar barrios con su presidente asignado' })
  async findAll(@Query('active') active?: string) {
    const filter =
      active === undefined ? undefined : active === 'true' || active === '1'
    return { data: await this.barriosService.findAll(filter) }
  }

  @Post()
  @RequirePermissions('barrios:manage')
  @ApiOperation({ summary: 'Crear barrio' })
  async create(@Body() dto: CreateBarrioDto) {
    return { data: await this.barriosService.create(dto) }
  }

  @Patch(':id')
  @RequirePermissions('barrios:manage')
  @ApiOperation({ summary: 'Actualizar barrio' })
  async update(@Param('id') id: string, @Body() dto: UpdateBarrioDto) {
    return { data: await this.barriosService.update(id, dto) }
  }

  @Patch(':id/status')
  @RequirePermissions('barrios:manage')
  @ApiOperation({ summary: 'Activar o desactivar barrio' })
  async setActive(@Param('id') id: string, @Body() dto: ToggleActiveDto) {
    return { data: await this.barriosService.setActive(id, dto.active) }
  }
}
