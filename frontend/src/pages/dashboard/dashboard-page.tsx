import { useCallback, useState } from 'react'
import {
  CheckCircle2,
  ClipboardList,
  Clock3,
  FileWarning,
  MapPin,
} from 'lucide-react'
import type { DashboardFilters as Filters } from '../../types'
import {
  fetchCategories,
  fetchDepartments,
} from '../../services/catalogs.service'
import { fetchDashboardSummary } from '../../services/dashboard.service'
import { useApiQuery } from '../../hooks/use-api-query'
import { institution } from '../../config/institution'
import { Card, CardHeader, CardTitle } from '../../components/ui/card'
import { StatCard } from '../../components/dashboard/stat-card'
import { PriorityCards } from '../../components/dashboard/priority-cards'
import { MonthlyTrendChart } from '../../components/dashboard/monthly-trend-chart'
import { CategoryDonut } from '../../components/dashboard/category-donut'
import { PriorityDistribution } from '../../components/dashboard/priority-distribution'
import { RecentIncidentsTable } from '../../components/dashboard/recent-incidents-table'
import { DashboardFilters } from '../../components/dashboard/dashboard-filters'
import {
  EmptyState,
  ErrorState,
} from '../../components/shared/state-panels'
import { Skeleton } from '../../components/ui/skeleton'

export function DashboardPage() {
  const [filters, setFilters] = useState<Filters>({})

  const summary = useApiQuery(
    useCallback(
      (signal: AbortSignal) => fetchDashboardSummary(filters, signal),
      [filters],
    ),
    [filters],
  )
  const categories = useApiQuery(
    useCallback((signal: AbortSignal) => fetchCategories(signal), []),
    [],
  )
  const departments = useApiQuery(
    useCallback((signal: AbortSignal) => fetchDepartments(signal), []),
    [],
  )

  const data = summary.data

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Dashboard</h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Resumen operativo de incidencias ciudadanas · {institution.entityName}
        </p>
      </div>

      <DashboardFilters
        filters={filters}
        categories={categories.data ?? []}
        departments={departments.data ?? []}
        onChange={setFilters}
      />

      {summary.error ? (
        <ErrorState message={summary.error} onRetry={summary.refetch} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total de incidencias"
              value={data?.total ?? null}
              icon={ClipboardList}
              accent="#1f5290"
              hint="Registradas en el período"
            />
            <StatCard
              title="Incidencias pendientes"
              value={data?.pending ?? null}
              icon={FileWarning}
              accent="#d97706"
              hint="En espera de atención"
            />
            <StatCard
              title="En proceso"
              value={data?.inProgress ?? null}
              icon={Clock3}
              accent="#2d69ae"
              hint="Siendo atendidas"
            />
            <StatCard
              title="Atendidas"
              value={data?.attended ?? null}
              icon={CheckCircle2}
              accent="#059669"
              hint="Resueltas o cerradas"
            />
          </div>

          <PriorityCards counts={data?.byPriority ?? null} />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="lg:col-span-2">
              {data ? (
                <MonthlyTrendChart data={data.monthly} />
              ) : (
                <Card>
                  <div className="p-5">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="mt-4 h-56 w-full" />
                  </div>
                </Card>
              )}
            </div>
            {data ? (
              <CategoryDonut data={data.byCategory} />
            ) : (
              <Skeleton className="h-72 w-full rounded-xl" />
            )}
            {data ? (
              <PriorityDistribution counts={data.byPriority} />
            ) : (
              <Skeleton className="h-56 w-full rounded-xl" />
            )}
          </div>

          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Incidencias recientes</CardTitle>
              <span className="flex items-center gap-1 text-[11px] text-slate-400">
                <MapPin className="h-3 w-3" /> Últimos registros
              </span>
            </CardHeader>
            <div className="px-1 pb-2">
              {summary.loading ? (
                <div className="space-y-2 px-4 pb-4">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Skeleton key={index} className="h-9 w-full" />
                  ))}
                </div>
              ) : data && data.recentIncidents.length > 0 ? (
                <RecentIncidentsTable incidents={data.recentIncidents} />
              ) : (
                <div className="px-4 pb-4">
                  <EmptyState
                    title="Sin incidencias recientes"
                    message={`No se encontraron incidencias para los filtros seleccionados.`}
                  />
                </div>
              )}
            </div>
          </Card>
        </>
      )}
    </div>
  )
}
