import { Module } from '@nestjs/common'
import { RolesController } from './roles.controller.js'
import { PermissionsController } from './permissions.controller.js'
import { RolesService } from './roles.service.js'

@Module({
  controllers: [RolesController, PermissionsController],
  providers: [RolesService],
  exports: [RolesService],
})
export class RolesModule {}
