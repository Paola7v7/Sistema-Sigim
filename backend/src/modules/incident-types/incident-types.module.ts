import { Module } from '@nestjs/common'
import { IncidentTypesController } from './incident-types.controller.js'
import { IncidentTypesService } from './incident-types.service.js'

@Module({
  controllers: [IncidentTypesController],
  providers: [IncidentTypesService],
  exports: [IncidentTypesService],
})
export class IncidentTypesModule {}
