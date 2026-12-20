import { IsDateString, IsEnum, IsIn, IsOptional, IsUUID } from 'class-validator'
import { IncidentStatus } from '@prisma/client'

export class ReportsQueryDto {
  @IsOptional()
  @IsDateString()
  from?: string

  @IsOptional()
  @IsDateString()
  to?: string

  @IsOptional()
  @IsUUID()
  categoryId?: string

  @IsOptional()
  @IsUUID()
  departmentId?: string

  @IsOptional()
  @IsEnum(IncidentStatus)
  status?: IncidentStatus
}

export class ReportsExportQueryDto extends ReportsQueryDto {
  @IsOptional()
  @IsIn(['pdf', 'xlsx'])
  format?: 'pdf' | 'xlsx'
}
