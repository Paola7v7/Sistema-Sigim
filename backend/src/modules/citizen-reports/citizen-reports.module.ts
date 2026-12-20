import { Module } from '@nestjs/common'
import { CitizenReportsController } from './citizen-reports.controller.js'
import { CitizenReportsService } from './citizen-reports.service.js'
import { PriorityModule } from '../priority/priority.module.js'
import { NotificationsModule } from '../notifications/notifications.module.js'

@Module({
  imports: [PriorityModule, NotificationsModule],
  controllers: [CitizenReportsController],
  providers: [CitizenReportsService],
})
export class CitizenReportsModule {}
