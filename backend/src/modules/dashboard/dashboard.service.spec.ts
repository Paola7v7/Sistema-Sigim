import { describe, expect, it, vi } from 'vitest'
import { DashboardService } from './dashboard.service.js'
import type { PrismaService } from '../../database/prisma.service.js'

function createPrismaMock() {
  return {
    incident: {
      count: vi.fn().mockResolvedValue(0),
      groupBy: vi.fn().mockResolvedValue([]),
      findMany: vi.fn().mockResolvedValue([]),
    },
    category: { findMany: vi.fn().mockResolvedValue([]) },
    $queryRaw: vi.fn().mockResolvedValue([]),
  }
}

function createService() {
  const prisma = createPrismaMock()
  const service = new DashboardService(prisma as unknown as PrismaService)
  return { prisma, service }
}

describe('DashboardService.getSummary', () => {
  it('applies date range and status filters to the base query', async () => {
    const { prisma, service } = createService()

    await service.getSummary({
      from: '2026-01-01',
      to: '2026-01-31',
      status: 'EN_VERIFICACION',
    })

    const firstWhere = prisma.incident.count.mock.calls[0][0]?.where
    expect(firstWhere.status).toBe('EN_VERIFICACION')
    expect(firstWhere.createdAt.gte).toEqual(new Date('2026-01-01'))
    expect(firstWhere.createdAt.lte).toEqual(
      new Date('2026-01-31T23:59:59.999Z'),
    )
  })

  it('omits filters that were not provided', async () => {
    const { prisma, service } = createService()

    await service.getSummary({})

    const firstWhere = prisma.incident.count.mock.calls[0][0]?.where
    expect(firstWhere).toEqual({})
  })

  it('returns zeroed indicators and six monthly points when there is no data', async () => {
    const { service } = createService()

    const summary = await service.getSummary({})

    expect(summary.total).toBe(0)
    expect(summary.byPriority).toEqual({ P1: 0, P2: 0, P3: 0, P4: 0 })
    expect(summary.monthly).toHaveLength(6)
    expect(summary.byCategory).toEqual([])
    expect(summary.recentIncidents).toEqual([])
  })
})
