import { IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator'

export class UpdateIncidentTypeDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(80)
  name?: string

  @IsOptional()
  @IsUUID()
  categoryId?: string

  @IsOptional()
  @IsString()
  @MaxLength(300)
  description?: string
}
