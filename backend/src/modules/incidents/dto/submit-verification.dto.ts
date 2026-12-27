import { IsBoolean, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator'

export enum VerificationResolutionDto {
  RESUELTA = 'RESUELTA',
  NO_RESUELTA = 'NO_RESUELTA',
  SOLO_VERIFICADA = 'SOLO_VERIFICADA',
}

export class SubmitVerificationDto {
  @IsBoolean()
  exists!: boolean

  @IsOptional()
  @IsEnum(VerificationResolutionDto)
  resolutionStatus?: VerificationResolutionDto

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  observations?: string
}
