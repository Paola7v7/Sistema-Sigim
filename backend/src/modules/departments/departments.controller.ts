import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { DepartmentsService } from './departments.service.js'
import { CreateDepartmentDto } from './dto/create-department.dto.js'
import { UpdateDepartmentDto } from './dto/update-department.dto.js'
import { Public, RequirePermissions } from '../../common/decorators/access.decorators.js'
import { ToggleActiveDto } from '../../common/dto/toggle-active.dto.js'

@ApiTags('departments')
@Controller('departments')
export class DepartmentsController {
  constructor(private readonly departmentsService: DepartmentsService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Listar dependencias municipales' })
  async findAll(@Query('active') active?: string) {
    const filter =
      active === undefined ? undefined : active === 'true' || active === '1'
    return { data: await this.departmentsService.findAll(filter) }
  }

  @Post()
  @ApiBearerAuth()
  @RequirePermissions('departments:manage')
  @ApiOperation({ summary: 'Crear dependencia' })
  async create(@Body() dto: CreateDepartmentDto) {
    return { data: await this.departmentsService.create(dto) }
  }

  @Patch(':id')
  @ApiBearerAuth()
  @RequirePermissions('departments:manage')
  @ApiOperation({ summary: 'Actualizar dependencia' })
  async update(@Param('id') id: string, @Body() dto: UpdateDepartmentDto) {
    return { data: await this.departmentsService.update(id, dto) }
  }

  @Patch(':id/status')
  @ApiBearerAuth()
  @RequirePermissions('departments:manage')
  @ApiOperation({ summary: 'Activar o desactivar dependencia' })
  async setActive(@Param('id') id: string, @Body() dto: ToggleActiveDto) {
    return { data: await this.departmentsService.setActive(id, dto.active) }
  }

  @Get(':id/officials')
  @ApiBearerAuth()
  @RequirePermissions('incidents:assign')
  @ApiOperation({ summary: 'Funcionarios activos de una dependencia' })
  async officials(@Param('id') id: string) {
    return { data: await this.departmentsService.findOfficials(id) }
  }
}
