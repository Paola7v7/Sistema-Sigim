import { unlink } from 'node:fs/promises'
import {
  Body,
  Controller,
  Get,
  Post,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common'
import { FilesInterceptor } from '@nestjs/platform-express'
import { Throttle } from '@nestjs/throttler'
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger'
import { CitizenReportsService } from './citizen-reports.service.js'
import { CreateCitizenReportDto } from './dto/create-citizen-report.dto.js'
import { RequirePermissions } from '../../common/decorators/access.decorators.js'
import { CurrentUser } from '../../common/decorators/current-user.decorator.js'
import type { AuthUser } from '../../common/types/auth-user.js'
import { evidenceMulterOptions } from '../../common/storage/evidence-storage.js'

@ApiTags('citizen-reports')
@ApiBearerAuth()
@Controller('citizen-reports')
export class CitizenReportsController {
  constructor(private readonly citizenReportsService: CitizenReportsService) {}

  @Post()
  @RequirePermissions('presidential-reports:create')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @UseInterceptors(FilesInterceptor('photos', 5, evidenceMulterOptions))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Registrar un reporte del presidente de barrio con fotografías',
  })
  async create(
    @Body() dto: CreateCitizenReportDto,
    @CurrentUser() user: AuthUser,
    @UploadedFiles() files?: Express.Multer.File[],
  ) {
    const uploaded = files ?? []
    try {
      return {
        data: await this.citizenReportsService.create(dto, uploaded, user.id),
      }
    } catch (error) {
      await Promise.all(
        uploaded.map((file) => unlink(file.path).catch(() => undefined)),
      )
      throw error
    }
  }

  @Get('mine')
  @RequirePermissions('presidential-reports:read')
  @ApiOperation({
    summary: 'Listar los reportes del barrio del presidente autenticado',
  })
  async findMine(@CurrentUser() user: AuthUser) {
    return { data: await this.citizenReportsService.findMine(user.id) }
  }
}
