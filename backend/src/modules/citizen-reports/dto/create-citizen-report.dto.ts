import {
  IsInt,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator'

export class CreateCitizenReportDto {
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title!: string

  @IsString()
  @MinLength(10)
  @MaxLength(5000)
  description!: string

  @IsOptional()
  @IsString()
  @MaxLength(80)
  problemType?: string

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

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  perceivedUrgency?: number
}
