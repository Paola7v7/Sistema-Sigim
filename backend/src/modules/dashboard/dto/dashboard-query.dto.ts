import { IsDateString, IsEnum, IsOptional, IsUUID } from 'class-validator'
import { IncidentStatus } from '@prisma/client'

export class DashboardQueryDto {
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
  @IsEnum(IncidentStatus)
  status?: IncidentStatus

  @IsOptional()
  @IsUUID()
  departmentId?: string
}
