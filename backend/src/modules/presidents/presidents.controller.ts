import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { PresidentsService } from './presidents.service.js'
import { CreatePresidentDto } from './dto/create-president.dto.js'
import { UpdatePresidentDto } from './dto/update-president.dto.js'
import { CreatePresidentAssignmentDto } from './dto/create-president-assignment.dto.js'
import { RequirePermissions } from '../../common/decorators/access.decorators.js'

@ApiTags('presidents')
@ApiBearerAuth()
@Controller('presidents')
export class PresidentsController {
  constructor(private readonly service: PresidentsService) {}

  @Get()
  @RequirePermissions('barrios:manage')
  @ApiOperation({ summary: 'Listar presidentes barriales con sus asignaciones activas' })
  async findAll(@Query('active') active?: string) {
    const filter =
      active === undefined ? undefined : active === 'true' || active === '1'
    return { data: await this.service.findAll(filter) }
  }

  @Get(':id')
  @RequirePermissions('barrios:manage')
  @ApiOperation({ summary: 'Obtener un presidente con su historial de asignaciones' })
  async findOne(@Param('id') id: string) {
    return { data: await this.service.findOne(id) }
  }

  @Post()
  @RequirePermissions('barrios:manage')
  @ApiOperation({ summary: 'Registrar un nuevo presidente barrial' })
  async create(@Body() dto: CreatePresidentDto) {
    return { data: await this.service.create(dto) }
  }

  @Patch(':id')
  @RequirePermissions('barrios:manage')
  @ApiOperation({ summary: 'Actualizar datos de un presidente barrial' })
  async update(@Param('id') id: string, @Body() dto: UpdatePresidentDto) {
    return { data: await this.service.update(id, dto) }
  }

  @Post('assignments')
  @RequirePermissions('barrios:manage')
  @ApiOperation({ summary: 'Asignar un presidente a un barrio (período de representación)' })
  async createAssignment(@Body() dto: CreatePresidentAssignmentDto) {
    return { data: await this.service.createAssignment(dto) }
  }

  @Patch('assignments/:id/end')
  @RequirePermissions('barrios:manage')
  @ApiOperation({ summary: 'Finalizar una asignación presidencial activa' })
  async endAssignment(@Param('id') id: string) {
    return { data: await this.service.endAssignment(id) }
  }

  @Get('barrio/:barrioId/active')
  @RequirePermissions('barrios:manage')
  @ApiOperation({ summary: 'Obtener el presidente activo de un barrio' })
  async getActiveForBarrio(@Param('barrioId') barrioId: string) {
    const president = await this.service.getActivePresidentForBarrio(barrioId)
    return { data: president }
  }

  @Get('barrio/:barrioId/assignments')
  @RequirePermissions('barrios:manage')
  @ApiOperation({ summary: 'Obtener el historial de asignaciones de un barrio' })
  async getAssignmentsForBarrio(@Param('barrioId') barrioId: string) {
    return { data: await this.service.getAssignmentsForBarrio(barrioId) }
  }
}
