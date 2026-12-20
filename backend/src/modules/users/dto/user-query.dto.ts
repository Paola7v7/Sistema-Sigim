import { IsBoolean, IsOptional, IsString, IsUUID } from 'class-validator'

export class UserQueryDto {
  @IsOptional()
  @IsString()
  search?: string

  @IsOptional()
  @IsUUID()
  roleId?: string

  @IsOptional()
  @IsUUID()
  departmentId?: string

  @IsOptional()
  @IsBoolean()
  active?: boolean
}

export class ToggleUserStatusDto {
  @IsBoolean()
  active!: boolean
}
