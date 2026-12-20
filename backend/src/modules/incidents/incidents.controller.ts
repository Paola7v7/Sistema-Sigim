import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common'
import { createReadStream } from 'node:fs'
import type { Response } from 'express'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { IncidentsService } from './incidents.service.js'
import { CreateIncidentDto } from './dto/create-incident.dto.js'
import { UpdateIncidentDto } from './dto/update-incident.dto.js'
import { IncidentQueryDto } from './dto/incident-query.dto.js'
import { ChangeStatusDto } from './dto/change-status.dto.js'
import { ValidatePriorityDto } from './dto/validate-priority.dto.js'
import { AssignIncidentDto } from './dto/assign-incident.dto.js'
import { RequirePermissions } from '../../common/decorators/access.decorators.js'
import { CurrentUser } from '../../common/decorators/current-user.decorator.js'
import type { AuthUser } from '../../common/types/auth-user.js'

@ApiTags('incidents')
@ApiBearerAuth()
@Controller('incidents')
export class IncidentsController {
  constructor(private readonly incidentsService: IncidentsService) {}

  @Get()
  @RequirePermissions('incidents:read')
  @ApiOperation({ summary: 'Listar incidencias con búsqueda, filtros y paginación' })
  findAll(@Query() query: IncidentQueryDto) {
    return this.incidentsService.findAll(query)
  }

  @Get('map')
  @RequirePermissions('incidents:read')
  @ApiOperation({
    summary: 'Marcadores geográficos para el mapa general (mismos filtros)',
  })
  async map(@Query() query: IncidentQueryDto) {
    return { data: await this.incidentsService.findMapMarkers(query) }
  }

  @Get(':id')
  @RequirePermissions('incidents:read')
  @ApiOperation({ summary: 'Detalle completo con historial y asignaciones' })
  async findOne(@Param('id') id: string) {
    return { data: await this.incidentsService.findOne(id) }
  }

  @Get(':id/evidence/:evidenceId/file')
  @RequirePermissions('incidents:read')
  @ApiOperation({
    summary: 'Descargar/visualizar una evidencia (acceso protegido)',
  })
  async evidenceFile(
    @Param('id') id: string,
    @Param('evidenceId') evidenceId: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const file = await this.incidentsService.getEvidenceFile(id, evidenceId)
    response.set({
      'Content-Type': file.mimeType,
      'Content-Disposition': `inline; filename="${encodeURIComponent(file.originalName)}"`,
    })
    return new StreamableFile(createReadStream(file.path))
  }

  @Post()
  @RequirePermissions('incidents:create')
  @ApiOperation({ summary: 'Registrar incidencia (funcionario)' })
  async create(@Body() dto: CreateIncidentDto, @CurrentUser() actor: AuthUser) {
    return { data: await this.incidentsService.create(dto, actor) }
  }

  @Patch(':id')
  @RequirePermissions('incidents:update')
  @ApiOperation({ summary: 'Editar datos generales de la incidencia' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateIncidentDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return { data: await this.incidentsService.update(id, dto, actor) }
  }

  @Patch(':id/status')
  @RequirePermissions('incidents:update-status')
  @ApiOperation({ summary: 'Cambiar estado (guarda fecha, usuario y observación)' })
  async changeStatus(
    @Param('id') id: string,
    @Body() dto: ChangeStatusDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return { data: await this.incidentsService.changeStatus(id, dto, actor) }
  }

  @Post(':id/assess-priority')
  @RequirePermissions('incidents:validate-priority')
  @ApiOperation({ summary: 'Recalcular la prioridad sugerida (solo si está pendiente)' })
  async assessPriority(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return { data: await this.incidentsService.assessPriority(id, actor) }
  }

  @Patch(':id/priority')
  @RequirePermissions('incidents:validate-priority')
  @ApiOperation({ summary: 'Aprobar o modificar la prioridad sugerida' })
  async validatePriority(
    @Param('id') id: string,
    @Body() dto: ValidatePriorityDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return {
      data: await this.incidentsService.validatePriority(id, dto, actor),
    }
  }

  @Patch(':id/assignment')
  @RequirePermissions('incidents:assign')
  @ApiOperation({ summary: 'Asignar dependencia y funcionario responsable' })
  async assign(
    @Param('id') id: string,
    @Body() dto: AssignIncidentDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return { data: await this.incidentsService.assign(id, dto, actor) }
  }
}
