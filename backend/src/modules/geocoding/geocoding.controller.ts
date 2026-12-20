import { Controller, Get, Query } from '@nestjs/common'
import { Throttle } from '@nestjs/throttler'
import { ApiOperation, ApiTags } from '@nestjs/swagger'
import { GeocodingService } from './geocoding.service.js'
import { ReverseGeocodeDto } from './dto/reverse-geocode.dto.js'
import { Public } from '../../common/decorators/access.decorators.js'

@ApiTags('geocoding')
@Controller('geocoding')
export class GeocodingController {
  constructor(private readonly geocodingService: GeocodingService) {}

  @Get('reverse')
  @Public()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Obtener una dirección aproximada para una coordenada',
  })
  async reverse(@Query() query: ReverseGeocodeDto) {
    return { data: await this.geocodingService.reverse(query.lat, query.lng) }
  }
}
