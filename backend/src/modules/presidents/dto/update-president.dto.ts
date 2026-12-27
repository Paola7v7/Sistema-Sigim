import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator'

export class UpdatePresidentDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  fullName?: string

  @IsOptional()
  @IsString()
  @MaxLength(50)
  documentId?: string

  @IsOptional()
  @IsEmail()
  email?: string

  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string

  @IsOptional()
  active?: boolean
}
