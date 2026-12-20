import { Module } from '@nestjs/common'
import { IncidentsController } from './incidents.controller.js'
import { IncidentsService } from './incidents.service.js'
import { PriorityModule } from '../priority/priority.module.js'
import { NotificationsModule } from '../notifications/notifications.module.js'

@Module({
  imports: [PriorityModule, NotificationsModule],
  controllers: [IncidentsController],
  providers: [IncidentsService],
})
export class IncidentsModule {}
