import {
  IsEmail,
  IsOptional,
  IsString,
  IsUUID,
  MinLength,
} from 'class-validator'

export class UpdateUserDto {
  @IsOptional()
  @IsEmail()
  email?: string

  @IsOptional()
  @IsString()
  @MinLength(8)
  password?: string

  @IsOptional()
  @IsString()
  @MinLength(3)
  fullName?: string

  @IsOptional()
  @IsString()
  phone?: string

  @IsOptional()
  @IsUUID()
  roleId?: string

  @IsOptional()
  @IsUUID()
  departmentId?: string

  @IsOptional()
  @IsUUID()
  barrioId?: string

  @IsOptional()
  @IsUUID()
  presidentId?: string
}
