import { Controller, Get, Query } from '@nestjs/common'
import { ApiOperation, ApiTags } from '@nestjs/swagger'
import { DashboardService } from './dashboard.service.js'
import { DashboardQueryDto } from './dto/dashboard-query.dto.js'

@ApiTags('dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  @ApiOperation({
    summary: 'Indicadores del dashboard con filtros opcionales',
  })
  async getSummary(@Query() query: DashboardQueryDto) {
    return { data: await this.dashboardService.getSummary(query) }
  }
}
