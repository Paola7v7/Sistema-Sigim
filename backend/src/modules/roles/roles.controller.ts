import { Body, Controller, Get, Param, Patch } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { RolesService } from './roles.service.js'
import { UpdateRolePermissionsDto } from './dto/update-role-permissions.dto.js'
import { RequirePermissions } from '../../common/decorators/access.decorators.js'

@ApiTags('roles')
@ApiBearerAuth()
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get()
  @RequirePermissions('users:manage')
  @ApiOperation({ summary: 'Listar roles con sus permisos y usuarios' })
  async findAll() {
    const roles = await this.rolesService.findAll()
    return {
      data: roles.map((role) => ({
        id: role.id,
        name: role.name,
        description: role.description,
        usersCount: role._count.users,
        permissions: role.permissions.map((rp) => rp.permission.code),
      })),
    }
  }

  @Patch(':id/permissions')
  @RequirePermissions('users:manage')
  @ApiOperation({ summary: 'Actualizar los permisos de un rol' })
  async updatePermissions(
    @Param('id') id: string,
    @Body() dto: UpdateRolePermissionsDto,
  ) {
    const role = await this.rolesService.updatePermissions(id, dto.permissions)
    return {
      data: {
        id: role.id,
        name: role.name,
        permissions: role.permissions.map((rp) => rp.permission.code),
      },
    }
  }
}
