import {
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator'

export class CreateIncidentDto {
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title!: string

  @IsString()
  @MinLength(10)
  @MaxLength(5000)
  description!: string

  @IsUUID()
  categoryId!: string

  @IsOptional()
  @IsUUID()
  incidentTypeId?: string

  @IsLatitude()
  latitude!: number

  @IsLongitude()
  longitude!: number

  @IsOptional()
  @IsString()
  @MaxLength(300)
  address?: string
}
