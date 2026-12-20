import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator'

export class AssignIncidentDto {
  @IsUUID()
  departmentId!: string

  @IsOptional()
  @IsUUID()
  assigneeId?: string

  @IsOptional()
  @IsString()
  @MaxLength(500)
  observations?: string
}
