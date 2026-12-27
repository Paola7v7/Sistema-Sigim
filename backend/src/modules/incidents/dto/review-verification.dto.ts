import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator'

export class ReviewVerificationDto {
  @IsIn(['APROBAR', 'RECHAZAR', 'REQUIERE_NUEVA_VERIFICACION'])
  decision!: 'APROBAR' | 'RECHAZAR' | 'REQUIERE_NUEVA_VERIFICACION'

  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(2000)
  observations?: string
}
