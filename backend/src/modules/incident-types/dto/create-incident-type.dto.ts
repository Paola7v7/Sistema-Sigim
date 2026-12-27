import { IsHexColor, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator'

export class CreateIncidentTypeDto {
  @IsString()
  @MinLength(3)
  @MaxLength(80)
  name!: string

  @IsUUID()
  categoryId!: string

  @IsOptional()
  @IsString()
  @MaxLength(300)
  description?: string
}
