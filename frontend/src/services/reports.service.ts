import { apiClient } from './api-client'
import type { ApiEnvelope, IncidentStatus, Priority } from '../types'

export interface ReportFilters {
  from?: string
  to?: string
  categoryId?: string
  departmentId?: string
  status?: IncidentStatus
}

export interface ReportsSummary {
  total: number
  resolved: number
  pending: number
  inProgress: number
  rejected: number
  averageAttentionHours: number | null
  medianAttentionHours: number | null
  byStatus: Record<IncidentStatus, number>
  byPriority: Record<Priority, number>
  byCategory: Array<{ id: string; name: string; color: string; count: number }>
  byDepartment: Array<{ id: string | null; name: string; count: number }>
  byMonth: Array<{
    month: string
    label: string
    count: number
    previousCount: number
  }>
  comparison: { previousTotal: number; deltaPercent: number } | null
  generatedAt: string
}

function toQuery(filters: ReportFilters) {
  return Object.fromEntries(
    Object.entries(filters).filter(
      ([, value]) => value !== undefined && value !== '',
    ),
  )
}

export async function fetchReportsSummary(
  filters: ReportFilters,
  signal?: AbortSignal,
): Promise<ReportsSummary> {
  const response = await apiClient.get<ApiEnvelope<ReportsSummary>>(
    '/reports/summary',
    { params: toQuery(filters), signal },
  )
  return response.data.data
}

export async function exportReports(
  format: 'pdf' | 'xlsx',
  filters: ReportFilters,
): Promise<void> {
  const response = await apiClient.get<Blob>('/reports/export', {
    params: { ...toQuery(filters), format },
    responseType: 'blob',
  })
  const url = URL.createObjectURL(response.data)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `SIGIM-reporte-general-${new Date().toISOString().slice(0, 10)}.${format}`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}
