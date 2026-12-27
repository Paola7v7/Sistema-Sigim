import { IsString, MaxLength, MinLength } from 'class-validator'

export class CloseIncidentDto {
  @IsString()
  @MinLength(3)
  @MaxLength(1000)
  observation!: string
}
