import { Controller, Get } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { RolesService } from './roles.service.js'
import { RequirePermissions } from '../../common/decorators/access.decorators.js'

@ApiTags('roles')
@ApiBearerAuth()
@Controller('permissions')
export class PermissionsController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  @RequirePermissions('users:manage')
  @ApiOperation({ summary: 'Listar todos los permisos disponibles' })
  async findAll() {
    return { data: await this.rolesService.findAllPermissions() }
  }
}
