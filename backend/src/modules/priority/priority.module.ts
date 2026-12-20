import { Module } from '@nestjs/common'
import { IncidentPriorityService } from './incident-priority.service.js'

@Module({
  providers: [IncidentPriorityService],
  exports: [IncidentPriorityService],
})
export class PriorityModule {}
