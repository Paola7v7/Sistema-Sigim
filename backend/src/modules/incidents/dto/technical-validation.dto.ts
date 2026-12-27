import { IsBoolean, IsOptional, IsString, MaxLength, MinLength } from 'class-validator'

export class TechnicalValidationDto {
  @IsBoolean()
  isValid!: boolean

  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(2000)
  observation?: string
}
