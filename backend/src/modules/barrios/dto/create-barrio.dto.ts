import { IsString, MaxLength, MinLength } from 'class-validator'

export class CreateBarrioDto {
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  name!: string
}
