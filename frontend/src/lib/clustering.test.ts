import { describe, expect, it } from 'vitest'
import { clusterMarkers } from './clustering'

const point = (id: string, latitude: number, longitude: number) => ({
  id,
  latitude,
  longitude,
})

describe('clusterMarkers', () => {
  it('returns an empty list for no markers', () => {
    expect(clusterMarkers([], 13)).toEqual([])
  })

  it('groups nearby markers into one cluster at low zoom', () => {
    const clusters = clusterMarkers(
      [
        point('a', -0.4625, -76.987),
        point('b', -0.4626, -76.9871),
        point('c', -0.4627, -76.9872),
      ],
      13,
    )
    expect(clusters).toHaveLength(1)
    expect(clusters[0].items).toHaveLength(3)
  })

  it('separates the same markers when zooming in', () => {
    const markers = [
      point('a', -0.4625, -76.987),
      point('b', -0.4635, -76.988),
    ]
    expect(clusterMarkers(markers, 13)).toHaveLength(1)
    expect(clusterMarkers(markers, 19)).toHaveLength(2)
  })

  it('keeps distant markers in different clusters', () => {
    const clusters = clusterMarkers(
      [point('a', -0.4625, -76.987), point('b', -0.2, -76.5)],
      13,
    )
    expect(clusters).toHaveLength(2)
  })

  it('centers each cluster on the average of its markers', () => {
    const [cluster] = clusterMarkers(
      [point('a', -0.46, -76.98), point('b', -0.48, -77.0)],
      10,
    )
    expect(cluster.latitude).toBeCloseTo(-0.47, 6)
    expect(cluster.longitude).toBeCloseTo(-76.99, 6)
  })
})
