import {
  IsHexColor,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator'

export class CreateCategoryDto {
  @IsString()
  @MinLength(3)
  @MaxLength(80)
  name!: string

  @IsOptional()
  @IsString()
  @MaxLength(300)
  description?: string

  @IsHexColor()
  color!: string

  @IsOptional()
  @IsString()
  @MaxLength(60)
  icon?: string
}
