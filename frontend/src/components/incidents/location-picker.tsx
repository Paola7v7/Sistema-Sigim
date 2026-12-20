import { CircleMarker, MapContainer, TileLayer, useMapEvents } from 'react-leaflet'

interface LocationPickerProps {
  latitude: number
  longitude: number
  onChange: (latitude: number, longitude: number) => void
}

function ClickHandler({
  onChange,
}: {
  onChange: (latitude: number, longitude: number) => void
}) {
  useMapEvents({
    click(event) {
      onChange(event.latlng.lat, event.latlng.lng)
    },
  })
  return null
}

/**
 * Mapa OpenStreetMap para seleccionar la ubicación de una incidencia.
 * El marcador puede ajustarse con un clic (o toque) en el mapa.
 */
export function LocationPicker({
  latitude,
  longitude,
  onChange,
}: LocationPickerProps) {
  return (
    <div className="h-56 overflow-hidden rounded-lg border border-slate-300">
      <MapContainer
        center={[latitude, longitude]}
        zoom={13}
        scrollWheelZoom
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <CircleMarker
          center={[latitude, longitude]}
          radius={9}
          pathOptions={{
            color: '#0b2545',
            fillColor: '#2d69ae',
            fillOpacity: 0.9,
            weight: 2,
          }}
        />
        <ClickHandler onChange={onChange} />
      </MapContainer>
    </div>
  )
}
