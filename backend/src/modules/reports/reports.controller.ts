import {
  Controller,
  Get,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger'
import type { Response } from 'express'
import { ReportsService } from './reports.service.js'
import {
  ReportsExportQueryDto,
  ReportsQueryDto,
} from './dto/reports-query.dto.js'
import { RequirePermissions } from '../../common/decorators/access.decorators.js'

@ApiTags('reports')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('summary')
  @RequirePermissions('reports:read')
  @ApiOperation({ summary: 'Resumen estadístico de incidencias con filtros' })
  async summary(@Query() query: ReportsQueryDto) {
    return { data: await this.reportsService.getSummary(query) }
  }

  @Get('export')
  @RequirePermissions('reports:export')
  @ApiOperation({ summary: 'Exportar el reporte general en PDF o Excel' })
  async export(
    @Query() query: ReportsExportQueryDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const file = await this.reportsService.export(query)
    response.set({
      'Content-Type': file.mimeType,
      'Content-Disposition': `attachment; filename="${file.filename}"`,
    })
    return new StreamableFile(file.buffer)
  }
}
