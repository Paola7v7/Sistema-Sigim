export interface MarkerCluster<T> {
  key: string
  latitude: number
  longitude: number
  items: T[]
}

/**
 * Agrupación por celdas geográficas: el tamaño de celda se deriva del zoom
 * (≈70 px), así los marcadores cercanos se resumen al alejar el mapa y se
 * separan al acercar. No depende de librerías externas de clustering.
 */
export function clusterMarkers<T extends { latitude: number; longitude: number }>(
  markers: T[],
  zoom: number,
): Array<MarkerCluster<T>> {
  const cell = (360 / 2 ** zoom) * (70 / 256)
  const groups = new Map<string, T[]>()
  for (const marker of markers) {
    const key = `${Math.floor(marker.latitude / cell)}:${Math.floor(marker.longitude / cell)}`
    const group = groups.get(key)
    if (group) group.push(marker)
    else groups.set(key, [marker])
  }
  return [...groups.entries()].map(([key, items]) => ({
    key,
    latitude: items.reduce((sum, item) => sum + item.latitude, 0) / items.length,
    longitude:
      items.reduce((sum, item) => sum + item.longitude, 0) / items.length,
    items,
  }))
}
