import { IsEnum, IsIn, IsOptional, IsString } from 'class-validator'
import { Priority } from '@prisma/client'

export class ValidatePriorityDto {
  @IsIn(['APROBAR', 'MODIFICAR'])
  decision!: 'APROBAR' | 'MODIFICAR'

  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority

  @IsOptional()
  @IsString()
  notes?: string
}
