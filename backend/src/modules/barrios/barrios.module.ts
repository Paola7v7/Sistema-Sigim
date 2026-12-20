import { Module } from '@nestjs/common'
import { BarriosController } from './barrios.controller.js'
import { BarriosService } from './barrios.service.js'

@Module({
  controllers: [BarriosController],
  providers: [BarriosService],
})
export class BarriosModule {}
