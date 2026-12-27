import { Module } from '@nestjs/common'
import { PresidentsController } from './presidents.controller.js'
import { PresidentsService } from './presidents.service.js'

@Module({
  controllers: [PresidentsController],
  providers: [PresidentsService],
  exports: [PresidentsService],
})
export class PresidentsModule {}
