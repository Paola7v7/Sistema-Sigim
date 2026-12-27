import { Injectable } from '@nestjs/common'
import { Prisma, type IncidentStatus } from '@prisma/client'
import { PrismaService } from '../../database/prisma.service.js'
import type { DashboardQueryDto } from './dto/dashboard-query.dto.js'

type PriorityKey = 'P1' | 'P2' | 'P3' | 'P4'

export interface DashboardSummary {
  total: number
  pending: number
  inProgress: number
  attended: number
  byPriority: Record<PriorityKey, number>
  monthly: Array<{
    month: string
    label: string
    count: number
    previousCount: number
  }>
  byCategory: Array<{
    id: string
    name: string
    color: string
    count: number
  }>
  recentIncidents: Array<{
    id: string
    code: string
    title: string
    category: { id: string; name: string; color: string }
    location: string
    priority: PriorityKey
    status: IncidentStatus
    createdAt: string
  }>
}

const monthShort = new Intl.DateTimeFormat('es-EC', { month: 'short' })

function endOfDay(value: string): Date {
  return value.includes('T')
    ? new Date(value)
    : new Date(`${value}T23:59:59.999Z`)
}

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  private buildWhere(query: DashboardQueryDto): Prisma.IncidentWhereInput {
    return {
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.departmentId ? { departmentId: query.departmentId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: endOfDay(query.to) } : {}),
            },
          }
        : {}),
    }
  }

  /** SQL conditions mirroring buildWhere, for aggregate raw queries. */
  private buildSqlConditions(query: DashboardQueryDto): Prisma.Sql[] {
    const conditions: Prisma.Sql[] = [Prisma.sql`1=1`]
    if (query.from) {
      conditions.push(Prisma.sql`i."createdAt" >= ${new Date(query.from)}`)
    }
    if (query.to) {
      conditions.push(Prisma.sql`i."createdAt" <= ${endOfDay(query.to)}`)
    }
    if (query.categoryId) {
      conditions.push(Prisma.sql`i."categoryId" = ${query.categoryId}`)
    }
    if (query.departmentId) {
      conditions.push(Prisma.sql`i."departmentId" = ${query.departmentId}`)
    }
    if (query.status) {
      conditions.push(Prisma.sql`i."status"::text = ${query.status}`)
    }
    return conditions
  }

  async getSummary(query: DashboardQueryDto): Promise<DashboardSummary> {
    const where = this.buildWhere(query)
    const conditions = this.buildSqlConditions(query)

    const [total, pending, inProgress, attended] = await Promise.all([
      this.prisma.incident.count({ where }),
      this.prisma.incident.count({ where: { ...where, status: 'EN_VERIFICACION' as any } }),
      this.prisma.incident.count({ where: { ...where, status: { in: ['EN_ATENCION', 'SOLUCIONADA', 'REQUIERE_NUEVA_VERIFICACION'] as any } } }),
      this.prisma.incident.count({ where: { ...where, status: { in: ['CERRADA', 'RECHAZADA'] as any } } }),
    ])

    const priorityRows = await this.prisma.$queryRaw<
      Array<{ priority: string | null; count: bigint }>
    >(
      Prisma.sql`SELECT COALESCE(i."validatedPriority", i."suggestedPriority")::text AS priority, COUNT(*) AS count
                 FROM "incidents" i WHERE ${Prisma.join(conditions, ' AND ')} GROUP BY 1`,
    )
    const byPriority: Record<PriorityKey, number> = { P1: 0, P2: 0, P3: 0, P4: 0 }
    for (const row of priorityRows) {
      if (row.priority && row.priority in byPriority) {
        byPriority[row.priority as PriorityKey] = Number(row.count)
      }
    }

    const now = new Date()
    const windowStart = new Date(now.getFullYear(), now.getMonth() - 11, 1)
    const monthRows = await this.prisma.$queryRaw<
      Array<{ month: string; count: bigint }>
    >(
      Prisma.sql`SELECT to_char(date_trunc('month', i."createdAt"), 'YYYY-MM') AS month, COUNT(*) AS count
                 FROM "incidents" i
                 WHERE ${Prisma.join(
                   [...conditions, Prisma.sql`i."createdAt" >= ${windowStart}`],
                   ' AND ',
                 )}
                 GROUP BY 1`,
    )
    const monthMap = new Map(monthRows.map((row) => [row.month, Number(row.count)]))
    const monthly: DashboardSummary['monthly'] = []
    for (let offset = 5; offset >= 0; offset -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - offset, 1)
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      const previous = new Date(date.getFullYear(), date.getMonth() - 6, 1)
      const previousKey = `${previous.getFullYear()}-${String(previous.getMonth() + 1).padStart(2, '0')}`
      const rawLabel = monthShort.format(date).replace('.', '')
      monthly.push({
        month: key,
        label: rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1),
        count: monthMap.get(key) ?? 0,
        previousCount: monthMap.get(previousKey) ?? 0,
      })
    }

    const categoryGroups = await this.prisma.incident.groupBy({
      by: ['categoryId'],
      where,
      _count: { _all: true },
    })
    const categoryRecords = await this.prisma.category.findMany({
      where: { id: { in: categoryGroups.map((group) => group.categoryId) } },
    })
    const categoryMap = new Map(categoryRecords.map((category) => [category.id, category]))
    const byCategory = categoryGroups
      .map((group) => ({
        id: group.categoryId,
        name: categoryMap.get(group.categoryId)?.name ?? 'Sin categoría',
        color: categoryMap.get(group.categoryId)?.color ?? '#94a3b8',
        count: group._count._all,
      }))
      .sort((a, b) => b.count - a.count)

    const recent = await this.prisma.incident.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 8,
      include: { category: true },
    })

    return {
      total,
      pending,
      inProgress,
      attended,
      byPriority,
      monthly,
      byCategory,
      recentIncidents: recent.map((incident) => ({
        id: incident.id,
        code: incident.code,
        title: incident.title,
        category: {
          id: incident.category.id,
          name: incident.category.name,
          color: incident.category.color,
        },
        location:
          incident.address ??
          `${incident.latitude.toString()}, ${incident.longitude.toString()}`,
        priority:
          (incident.validatedPriority ??
            incident.suggestedPriority ??
            'P4') as PriorityKey,
        status: incident.status,
        createdAt: incident.createdAt.toISOString(),
      })),
    }
  }
}
