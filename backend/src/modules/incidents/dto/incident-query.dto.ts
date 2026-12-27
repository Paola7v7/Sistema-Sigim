import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator'
import {
  IncidentStatus,
  Priority,
  PriorityValidationStatus,
} from '@prisma/client'

export class IncidentQueryDto {
  @IsOptional()
  @IsString()
  search?: string

  @IsOptional()
  @IsEnum(IncidentStatus)
  status?: IncidentStatus

  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority

  @IsOptional()
  @IsEnum(PriorityValidationStatus)
  validationStatus?: PriorityValidationStatus

  @IsOptional()
  @IsUUID()
  categoryId?: string

  @IsOptional()
  @IsUUID()
  departmentId?: string

  @IsOptional()
  @IsUUID()
  barrioId?: string

  @IsOptional()
  @IsUUID()
  technicianId?: string

  @IsOptional()
  @IsDateString()
  from?: string

  @IsOptional()
  @IsDateString()
  to?: string

  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number
}
