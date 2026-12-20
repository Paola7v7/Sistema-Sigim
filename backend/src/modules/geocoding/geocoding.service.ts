import { BadGatewayException, Injectable } from '@nestjs/common'

export interface GeocodingResult {
  address: string | null
}

/**
 * Configurable geocoding proxy (Nominatim/OSM by default).
 * Set GEOCODING_URL to point to another compatible provider.
 */
@Injectable()
export class GeocodingService {
  async reverse(lat: number, lng: number): Promise<GeocodingResult> {
    const base =
      process.env.GEOCODING_URL ??
      'https://nominatim.openstreetmap.org/reverse'
    const url = new URL(base)
    url.searchParams.set('lat', String(lat))
    url.searchParams.set('lon', String(lng))
    url.searchParams.set('format', 'jsonv2')
    url.searchParams.set('accept-language', 'es')

    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent':
            process.env.GEOCODING_USER_AGENT ??
            'SIGIM-MunicipalIncidencias/1.0 (GAD Francisco de Orellana)',
        },
        signal: AbortSignal.timeout(6000),
      })
      if (!response.ok) {
        throw new BadGatewayException(
          'El servicio de geocodificación no está disponible',
        )
      }
      const payload = (await response.json()) as { display_name?: string }
      return { address: payload.display_name ?? null }
    } catch (error) {
      if (error instanceof BadGatewayException) throw error
      throw new BadGatewayException(
        'No se pudo obtener la dirección aproximada. Seleccione la ubicación en el mapa.',
      )
    }
  }
}
