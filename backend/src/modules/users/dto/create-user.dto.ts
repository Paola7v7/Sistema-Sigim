import {
  IsEmail,
  IsOptional,
  IsString,
  IsUUID,
  MinLength,
} from 'class-validator'

export class CreateUserDto {
  @IsEmail()
  email!: string

  @IsString()
  @MinLength(8)
  password!: string

  @IsString()
  @MinLength(3)
  fullName!: string

  @IsOptional()
  @IsString()
  phone?: string

  @IsUUID()
  roleId!: string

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
