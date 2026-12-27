import { useCallback, useState } from 'react'
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  RotateCcw,
  Timer,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { toast } from 'sonner'
import { useApiQuery } from '../../hooks/use-api-query'
import {
  exportReports,
  fetchReportsSummary,
  type ReportFilters,
} from '../../services/reports.service'
import {
  fetchCategories,
  fetchDepartments,
} from '../../services/catalogs.service'
import { formatDateTime, formatNumber, formatPercent } from '../../lib/format'
import { priorityMeta, statusMeta } from '../../lib/labels'
import type { IncidentStatus, Priority } from '../../types'
import { Button } from '../../components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/card'
import { Input } from '../../components/ui/input'
import { Select } from '../../components/ui/select'

const statuses: IncidentStatus[] = [
  'EN_VERIFICACION','EN_ATENCION','SOLUCIONADA',
  'REQUIERE_NUEVA_VERIFICACION',
  'CERRADA','RECHAZADA',
]
const priorities: Priority[] = ['P1', 'P2', 'P3', 'P4']

const statusHex: Record<IncidentStatus, string> = {
  EN_VERIFICACION: '#3b82f6',
  EN_ATENCION: '#f59e0b',
  SOLUCIONADA: '#14b8a6',
  REQUIERE_NUEVA_VERIFICACION: '#f97316',
  CERRADA: '#10b981',
  RECHAZADA: '#64748b',
}

function Kpi({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint?: string
}) {
  return (
    <Card className="py-3">
      <CardContent className="px-4">
        <p className="text-[10px] uppercase tracking-wide text-slate-400">
          {label}
        </p>
        <p className="mt-0.5 text-xl font-bold text-slate-800">{value}</p>
        {hint && <p className="mt-0.5 text-[10px] text-slate-400">{hint}</p>}
      </CardContent>
    </Card>
  )
}

export function ReportsPage() {
  const [filters, setFilters] = useState<ReportFilters>({})
  const [exporting, setExporting] = useState<'pdf' | 'xlsx' | null>(null)

  const summaryFetcher = useCallback(
    (signal: AbortSignal) => fetchReportsSummary(filters, signal),
    [filters],
  )
  const categoriesFetcher = useCallback(
    (signal: AbortSignal) => fetchCategories(signal),
    [],
  )
  const departmentsFetcher = useCallback(
    (signal: AbortSignal) => fetchDepartments(signal),
    [],
  )

  const { data, loading, error } = useApiQuery(summaryFetcher, [filters])
  const { data: categories } = useApiQuery(categoriesFetcher, [])
  const { data: departments } = useApiQuery(departmentsFetcher, [])

  const activeFilters = Object.values(filters).filter(Boolean).length

  async function handleExport(format: 'pdf' | 'xlsx') {
    setExporting(format)
    try {
      await exportReports(format, filters)
      toast.success(`Reporte ${format.toUpperCase()} descargado`)
    } catch {
      toast.error('No se pudo generar el reporte')
    } finally {
      setExporting(null)
    }
  }

  const monthlyData = (data?.byMonth ?? []).map((row) => ({
    label: row.label,
    actual: row.count,
    anterior: row.previousCount,
  }))
  const priorityData = priorities.map((priority) => ({
    priority,
    label: priorityMeta[priority].label,
    count: data?.byPriority[priority] ?? 0,
    color: priorityMeta[priority].color,
  }))
  const categoryTotal =
    data?.byCategory.reduce((sum, row) => sum + row.count, 0) ?? 0
  const departmentTotal =
    data?.byDepartment.reduce((sum, row) => sum + row.count, 0) ?? 0

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-800">
            <BarChart3 className="h-5 w-5 text-brand-700" /> Reportes y
            estadísticas
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Incidencias por período, categoría, prioridad, dependencia y estado
            · tiempos de atención y exportación oficial.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={loading || exporting !== null}
            onClick={() => void handleExport('pdf')}
          >
            {exporting === 'pdf' ? (
              <Loader2 className="animate-spin" />
            ) : (
              <FileText />
            )}
            PDF
          </Button>
          <Button
            size="sm"
            disabled={loading || exporting !== null}
            onClick={() => void handleExport('xlsx')}
          >
            {exporting === 'xlsx' ? (
              <Loader2 className="animate-spin" />
            ) : (
              <FileSpreadsheet />
            )}
            Excel
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm">
        <Input
          type="date"
          className="w-40"
          value={filters.from ?? ''}
          onChange={(event) =>
            setFilters((current) => ({
              ...current,
              from: event.target.value || undefined,
            }))
          }
          aria-label="Desde"
        />
        <Input
          type="date"
          className="w-40"
          value={filters.to ?? ''}
          onChange={(event) =>
            setFilters((current) => ({
              ...current,
              to: event.target.value || undefined,
            }))
          }
          aria-label="Hasta"
        />
        <Select
          className="w-44"
          value={filters.categoryId ?? ''}
          onChange={(event) =>
            setFilters((current) => ({
              ...current,
              categoryId: event.target.value || undefined,
            }))
          }
        >
          <option value="">Todas las categorías</option>
          {(categories ?? []).map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
        <Select
          className="w-44"
          value={filters.departmentId ?? ''}
          onChange={(event) =>
            setFilters((current) => ({
              ...current,
              departmentId: event.target.value || undefined,
            }))
          }
        >
          <option value="">Todas las dependencias</option>
          {(departments ?? []).map((department) => (
            <option key={department.id} value={department.id}>
              {department.name}
            </option>
          ))}
        </Select>
        <Select
          className="w-40"
          value={filters.status ?? ''}
          onChange={(event) =>
            setFilters((current) => ({
              ...current,
              status: (event.target.value || undefined) as
                | IncidentStatus
                | undefined,
            }))
          }
        >
          <option value="">Todos los estados</option>
          {statuses.map((status) => (
            <option key={status} value={status}>
              {statusMeta[status].label}
            </option>
          ))}
        </Select>
        {activeFilters > 0 && (
          <Button variant="ghost" size="sm" onClick={() => setFilters({})}>
            <RotateCcw /> Limpiar ({activeFilters})
          </Button>
        )}
        {data && (
          <span className="ml-auto text-[10px] text-slate-400">
            Actualizado: {formatDateTime(data.generatedAt)}
          </span>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {!data ? (
        <div className="flex items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white py-16">
          {loading ? (
            <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
          ) : (
            <p className="text-xs text-slate-400">Sin datos disponibles.</p>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <Kpi
              label="Total"
              value={formatNumber(data.total)}
              hint={
                data.comparison
                  ? `${data.comparison.deltaPercent >= 0 ? '+' : ''}${data.comparison.deltaPercent}% vs. período anterior`
                  : 'Incidencias filtradas'
              }
            />
            <Kpi
              label="Atendidas"
              value={formatNumber(data.resolved)}
              hint={formatPercent(data.resolved, data.total)}
            />
            <Kpi
              label="Pendientes"
              value={formatNumber(data.pending)}
              hint={formatPercent(data.pending, data.total)}
            />
            <Kpi
              label="En proceso"
              value={formatNumber(data.inProgress)}
              hint={formatPercent(data.inProgress, data.total)}
            />
            <Kpi
              label="Rechazadas"
              value={formatNumber(data.rejected)}
              hint={formatPercent(data.rejected, data.total)}
            />
            <Kpi
              label="Tiempo promedio"
              value={
                data.averageAttentionHours === null
                  ? 'Sin datos'
                  : `${data.averageAttentionHours} h`
              }
              hint={
                data.medianAttentionHours === null
                  ? 'Atención (resueltas)'
                  : `Mediana: ${data.medianAttentionHours} h`
              }
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Evolución mensual</CardTitle>
                <CardDescription>
                  Incidencias por mes con comparación del año anterior
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={monthlyData}
                      margin={{ top: 8, right: 8, bottom: 0, left: -18 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#e2e8f0"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 10, fill: '#64748b' }}
                        axisLine={{ stroke: '#e2e8f0' }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: 10,
                          border: '1px solid #e2e8f0',
                          fontSize: 12,
                        }}
                      />
                      <Legend
                        verticalAlign="top"
                        height={28}
                        iconType="circle"
                        iconSize={8}
                        wrapperStyle={{ fontSize: 11 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="actual"
                        name="Período actual"
                        stroke="#1f5290"
                        strokeWidth={2.5}
                        dot={{ r: 3, fill: '#1f5290' }}
                      />
                      <Line
                        type="monotone"
                        dataKey="anterior"
                        name="Año anterior"
                        stroke="#94a3b8"
                        strokeWidth={2}
                        strokeDasharray="4 4"
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Por prioridad</CardTitle>
                <CardDescription>Validada o sugerida por el motor</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={priorityData}
                      margin={{ top: 8, right: 8, bottom: 0, left: -22 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#e2e8f0"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="priority"
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        axisLine={{ stroke: '#e2e8f0' }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: 10,
                          border: '1px solid #e2e8f0',
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="count" name="Incidencias" radius={[6, 6, 0, 0]}>
                        {priorityData.map((row) => (
                          <Cell key={row.priority} fill={row.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <ul className="mt-2 grid grid-cols-2 gap-1.5">
                  {priorityData.map((row) => (
                    <li
                      key={row.priority}
                      className="flex items-center gap-1.5 text-[11px] text-slate-600"
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: row.color }}
                      />
                      {row.label}
                      <span className="ml-auto font-semibold text-slate-700">
                        {row.count}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Por categoría</CardTitle>
                <CardDescription>Distribución del total filtrado</CardDescription>
              </CardHeader>
              <CardContent>
                {data.byCategory.length === 0 ? (
                  <p className="py-10 text-center text-xs text-slate-400">
                    Sin datos.
                  </p>
                ) : (
                  <div className="grid items-center gap-2 sm:grid-cols-2">
                    <div className="h-40">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={data.byCategory}
                            dataKey="count"
                            nameKey="name"
                            innerRadius={42}
                            outerRadius={68}
                            paddingAngle={2}
                            strokeWidth={0}
                          >
                            {data.byCategory.map((row) => (
                              <Cell key={row.id} fill={row.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              borderRadius: 10,
                              border: '1px solid #e2e8f0',
                              fontSize: 12,
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <ul className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                      {data.byCategory.map((row) => (
                        <li
                          key={row.id}
                          className="flex items-center gap-2 text-[11px] text-slate-600"
                        >
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: row.color }}
                          />
                          <span className="truncate">{row.name}</span>
                          <span className="ml-auto font-semibold text-slate-700">
                            {formatPercent(row.count, categoryTotal)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Por dependencia</CardTitle>
                <CardDescription>
                  Carga de trabajo por área municipal
                </CardDescription>
              </CardHeader>
              <CardContent>
                {data.byDepartment.length === 0 ? (
                  <p className="py-10 text-center text-xs text-slate-400">
                    Sin datos.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {data.byDepartment.slice(0, 9).map((row) => (
                      <li key={row.id ?? 'unassigned'}>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="truncate text-slate-600">
                            {row.name}
                          </span>
                          <span className="font-semibold text-slate-700">
                            {row.count}
                          </span>
                        </div>
                        <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-brand-600"
                            style={{
                              width: `${Math.max(
                                4,
                                Math.round((row.count / departmentTotal) * 100),
                              )}%`,
                            }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Detalle mensual</CardTitle>
                <CardDescription>
                  Comparación con el mismo mes del año anterior
                </CardDescription>
              </div>
              <span className="flex items-center gap-1 rounded-full border border-slate-200 px-2 py-1 text-[10px] text-slate-500">
                <Timer className="h-3 w-3" /> {data.byMonth.length} meses
              </span>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wide text-slate-400">
                    <th className="py-1.5 pr-3 font-medium">Mes</th>
                    <th className="py-1.5 pr-3 text-right font-medium">Actual</th>
                    <th className="py-1.5 pr-3 text-right font-medium">
                      Año anterior
                    </th>
                    <th className="py-1.5 text-right font-medium">Variación</th>
                  </tr>
                </thead>
                <tbody>
                  {data.byMonth.slice(-12).reverse().map((row) => {
                    const delta =
                      row.previousCount === 0
                        ? row.count > 0
                          ? 100
                          : 0
                        : Math.round(
                            ((row.count - row.previousCount) /
                              row.previousCount) *
                              100,
                          )
                    return (
                      <tr
                        key={row.month}
                        className="border-b border-slate-100 last:border-0"
                      >
                        <td className="py-1.5 pr-3 text-slate-600">{row.label}</td>
                        <td className="py-1.5 pr-3 text-right font-semibold text-slate-700">
                          {row.count}
                        </td>
                        <td className="py-1.5 pr-3 text-right text-slate-500">
                          {row.previousCount}
                        </td>
                        <td
                          className={`py-1.5 text-right font-medium ${
                            delta > 0
                              ? 'text-red-600'
                              : delta < 0
                                ? 'text-emerald-600'
                                : 'text-slate-400'
                          }`}
                        >
                          {delta > 0 ? '+' : ''}
                          {delta}%
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3 text-[11px] text-slate-500">
            <span className="font-semibold text-slate-600">Distribución por estado:</span>
            {statuses.map((status) => (
              <span key={status} className="flex items-center gap-1">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: statusHex[status] }}
                />
                {statusMeta[status].label} · {data.byStatus[status]}
              </span>
            ))}
            <span className="ml-auto flex items-center gap-1 text-slate-400">
              <Download className="h-3 w-3" /> Exporta el mismo filtro en PDF o
              Excel
            </span>
          </div>
        </>
      )}
    </div>
  )
}
