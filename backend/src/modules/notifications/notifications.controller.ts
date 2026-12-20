import { Controller, Get, Param, Patch, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { NotificationsService } from './notifications.service.js'
import { NotificationQueryDto } from './dto/notification-query.dto.js'
import { CurrentUser } from '../../common/decorators/current-user.decorator.js'
import type { AuthUser } from '../../common/types/auth-user.js'

@ApiTags('notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({
    summary: 'Listar mis notificaciones con contador de no leídas',
  })
  list(@CurrentUser() user: AuthUser, @Query() query: NotificationQueryDto) {
    return this.notificationsService.listForUser(user.id, query)
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Marcar todas mis notificaciones como leídas' })
  async markAllRead(@CurrentUser() user: AuthUser) {
    return { data: await this.notificationsService.markAllRead(user.id) }
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Marcar una notificación como leída' })
  async markRead(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return { data: await this.notificationsService.markRead(id, user.id) }
  }
}
