import { apiClient } from './api-client'
import type { ApiEnvelope, DashboardFilters, DashboardSummary } from '../types'

export async function fetchDashboardSummary(
  filters: DashboardFilters,
  signal?: AbortSignal,
): Promise<DashboardSummary> {
  const params = Object.fromEntries(
    Object.entries(filters).filter(
      ([, value]) => value !== undefined && value !== '',
    ),
  )
  const response = await apiClient.get<ApiEnvelope<DashboardSummary>>(
    '/dashboard/summary',
    { params, signal },
  )
  return response.data.data
}
