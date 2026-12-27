import { IsDateString, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator'

export class CreatePresidentAssignmentDto {
  @IsUUID()
  presidentId!: string

  @IsUUID()
  barrioId!: string

  @IsDateString()
  startedAt!: string

  @IsOptional()
  @IsDateString()
  endedAt?: string

  @IsOptional()
  @IsString()
  @MaxLength(500)
  observations?: string
}
