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
import type { Response } from 'express'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { IncidentsService } from './incidents.service.js'
import { CreateIncidentDto } from './dto/create-incident.dto.js'
import { UpdateIncidentDto } from './dto/update-incident.dto.js'
import { IncidentQueryDto } from './dto/incident-query.dto.js'
import { ChangeStatusDto } from './dto/change-status.dto.js'
import { TechnicalValidationDto } from './dto/technical-validation.dto.js'
import { ValidatePriorityDto } from './dto/validate-priority.dto.js'
import { AssignIncidentDto } from './dto/assign-incident.dto.js'
import { SubmitVerificationDto } from './dto/submit-verification.dto.js'
import { ReviewVerificationDto } from './dto/review-verification.dto.js'
import { CloseIncidentDto } from './dto/close-incident.dto.js'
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
  findAll(@Query() query: IncidentQueryDto, @CurrentUser() actor: AuthUser) {
    return this.incidentsService.findAll(query, actor)
  }

  @Get('my-assignments')
  @RequirePermissions('incidents:read')
  @ApiOperation({ summary: 'Listar asignaciones del técnico autenticado (o todas para admin/encargado)' })
  myAssignments(@Query() query: IncidentQueryDto, @CurrentUser() actor: AuthUser) {
    return this.incidentsService.myAssignments(actor, query)
  }

  @Get('map')
  @RequirePermissions('incidents:read')
  @ApiOperation({ summary: 'Marcadores geográficos para el mapa general (mismos filtros)' })
  async map(@Query() query: IncidentQueryDto, @CurrentUser() actor: AuthUser) {
    return { data: await this.incidentsService.findMapMarkers(query, actor) }
  }

  @Get(':id')
  @RequirePermissions('incidents:read')
  @ApiOperation({ summary: 'Detalle completo con historial y asignaciones' })
  async findOne(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return { data: await this.incidentsService.findOne(id, actor) }
  }

  @Get(':id/evidence/:evidenceId/file')
  @RequirePermissions('incidents:read')
  @ApiOperation({ summary: 'Descargar/visualizar una evidencia (acceso protegido)' })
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
    return new StreamableFile(file.buffer)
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
  @ApiOperation({ summary: 'Cambio manual de estado deshabilitado (usar acciones del flujo)' })
  async changeStatus(
    @Param('id') id: string,
    @Body() dto: ChangeStatusDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return { data: await this.incidentsService.changeStatus(id, dto, actor) }
  }

  @Post(':id/technical-validation')
  @RequirePermissions('incidents:update-status')
  @ApiOperation({ summary: 'Validación técnica del reporte (técnico/encargado/admin)' })
  async technicalValidation(
    @Param('id') id: string,
    @Body() dto: TechnicalValidationDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return { data: await this.incidentsService.technicalValidation(id, dto, actor) }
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
    return { data: await this.incidentsService.validatePriority(id, dto, actor) }
  }

  @Patch(':id/assignment')
  @RequirePermissions('incidents:assign')
  @ApiOperation({ summary: 'Asignar uno o varios técnicos responsables' })
  async assign(
    @Param('id') id: string,
    @Body() dto: AssignIncidentDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.incidentsService.assign(id, dto, actor)
  }

  @Post(':id/assignments/:assignmentId/verification')
  @RequirePermissions('incidents:submit-verification')
  @ApiOperation({ summary: 'Enviar verificación de una asignación (técnico)' })
  async submitVerification(
    @Param('id') id: string,
    @Param('assignmentId') assignmentId: string,
    @Body() dto: SubmitVerificationDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return { data: await this.incidentsService.submitVerification(id, assignmentId, dto, actor) }
  }

  @Patch(':id/assignments/:assignmentId/review')
  @RequirePermissions('incidents:review-verification')
  @ApiOperation({ summary: 'Aprobar/rechazar/solicitar nueva verificación (encargado/admin)' })
  async reviewVerification(
    @Param('id') id: string,
    @Param('assignmentId') assignmentId: string,
    @Body() dto: ReviewVerificationDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return { data: await this.incidentsService.reviewVerification(id, assignmentId, dto, actor) }
  }

  @Post(':id/close')
  @RequirePermissions('incidents:close')
  @ApiOperation({ summary: 'Cerrar incidencia (encargado/admin)' })
  async close(@Param('id') id: string, @Body() dto: CloseIncidentDto, @CurrentUser() actor: AuthUser) {
    return { data: await this.incidentsService.closeIncident(id, { observation: dto.observation }, actor) }
  }

  @Post(':id/reopen')
  @RequirePermissions('incidents:close')
  @ApiOperation({ summary: 'Reabrir incidencia (encargado/admin)' })
  async reopen(@Param('id') id: string, @Body() dto: CloseIncidentDto, @CurrentUser() actor: AuthUser) {
    return { data: await this.incidentsService.reopenIncident(id, { observation: dto.observation }, actor) }
  }
}
