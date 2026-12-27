import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator'
import { IncidentStatus } from '@prisma/client'

export class ChangeStatusDto {
  @IsEnum(IncidentStatus)
  status!: IncidentStatus

  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(1000)
  observation?: string
}
