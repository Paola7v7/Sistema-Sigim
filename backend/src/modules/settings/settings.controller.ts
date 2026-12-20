import { Body, Controller, Get, Param, Patch } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import { SettingsService } from './settings.service.js'
import { UpdateSettingDto } from './dto/update-setting.dto.js'
import { RequirePermissions } from '../../common/decorators/access.decorators.js'

@ApiTags('settings')
@ApiBearerAuth()
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  @RequirePermissions('settings:manage')
  @ApiOperation({ summary: 'Listar la configuración del sistema' })
  async findAll() {
    return { data: await this.settingsService.findAll() }
  }

  @Patch(':key')
  @RequirePermissions('settings:manage')
  @ApiOperation({ summary: 'Actualizar el valor de una configuración' })
  async update(@Param('key') key: string, @Body() dto: UpdateSettingDto) {
    return { data: await this.settingsService.update(key, dto.value) }
  }
}
