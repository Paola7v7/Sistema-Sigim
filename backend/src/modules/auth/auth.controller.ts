import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common'
import { Throttle } from '@nestjs/throttler'
import { ApiOperation, ApiTags } from '@nestjs/swagger'
import { AuthService } from './auth.service.js'
import { LoginDto } from './dto/login.dto.js'
import { Public } from '../../common/decorators/access.decorators.js'
import { CurrentUser } from '../../common/decorators/current-user.decorator.js'
import type { AuthUser } from '../../common/types/auth-user.js'

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Iniciar sesión con correo y contraseña' })
  async login(@Body() dto: LoginDto) {
    return { data: await this.authService.login(dto) }
  }

  @Get('profile')
  @ApiOperation({ summary: 'Perfil del usuario autenticado' })
  async profile(@CurrentUser() user: AuthUser) {
    return { data: await this.authService.getProfile(user.id) }
  }
}
