import { ArrayMinSize, IsArray, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator'

export class AssignIncidentDto {
  @IsUUID()
  departmentId!: string

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  @ArrayMinSize(1)
  assigneeIds?: string[]

  /** Compat: single assignee */
  @IsOptional()
  @IsUUID()
  assigneeId?: string

  @IsOptional()
  @IsString()
  @MaxLength(500)
  observations?: string
}
