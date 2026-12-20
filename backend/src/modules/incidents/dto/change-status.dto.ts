import { IsEnum, IsString, MinLength } from 'class-validator'
import { IncidentStatus } from '@prisma/client'

export class ChangeStatusDto {
  @IsEnum(IncidentStatus)
  status!: IncidentStatus

  @IsString()
  @MinLength(5)
  observation!: string
}
