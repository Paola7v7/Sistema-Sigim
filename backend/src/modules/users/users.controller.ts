import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { UsersService } from './users.service.js'
import { CreateUserDto } from './dto/create-user.dto.js'
import { UpdateUserDto } from './dto/update-user.dto.js'
import {
  ToggleUserStatusDto,
  UserQueryDto,
} from './dto/user-query.dto.js'
import { RequirePermissions } from '../../common/decorators/access.decorators.js'
import { CurrentUser } from '../../common/decorators/current-user.decorator.js'
import type { AuthUser } from '../../common/types/auth-user.js'

@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermissions('users:manage')
  @ApiOperation({ summary: 'Listar usuarios con filtros' })
  async findAll(@Query() query: UserQueryDto) {
    return { data: await this.usersService.findAll(query) }
  }

  @Get(':id')
  @RequirePermissions('users:manage')
  @ApiOperation({ summary: 'Detalle de un usuario' })
  async findOne(@Param('id') id: string) {
    return { data: await this.usersService.findOne(id) }
  }

  @Post()
  @RequirePermissions('users:manage')
  @ApiOperation({ summary: 'Crear usuario' })
  async create(@Body() dto: CreateUserDto) {
    return { data: await this.usersService.create(dto) }
  }

  @Patch(':id')
  @RequirePermissions('users:manage')
  @ApiOperation({ summary: 'Actualizar usuario' })
  async update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return { data: await this.usersService.update(id, dto) }
  }

  @Patch(':id/status')
  @RequirePermissions('users:manage')
  @ApiOperation({ summary: 'Activar o desactivar un usuario' })
  async setActive(
    @Param('id') id: string,
    @Body() dto: ToggleUserStatusDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return {
      data: await this.usersService.setActive(id, dto.active, actor.id),
    }
  }
}
