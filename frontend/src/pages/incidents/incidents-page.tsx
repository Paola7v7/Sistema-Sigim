import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardList, Eye, Plus, Search } from 'lucide-react'
import type {
  IncidentListParams,
  IncidentStatus,
  Priority,
  PriorityValidationStatus,
} from '../../types'
import { fetchIncidents } from '../../services/incidents.service'
import {
  fetchCategories,
  fetchDepartments,
} from '../../services/catalogs.service'
import { useApiQuery } from '../../hooks/use-api-query'
import { formatDate } from '../../lib/format'
import { priorityMeta, statusMeta } from '../../lib/labels'
import { Badge } from '../../components/ui/badge'
import { buttonVariants } from '../../components/ui/button-variants'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Select } from '../../components/ui/select'
import { Skeleton } from '../../components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table'
import { Pagination } from '../../components/ui/pagination'
import { ErrorState } from '../../components/shared/state-panels'
import { PageHeader } from '../../components/shared/page-header'
import { IncidentFormDialog } from './incident-form-dialog'

const statuses = Object.keys(statusMeta) as IncidentStatus[]
const priorities: Priority[] = ['P1', 'P2', 'P3', 'P4']

export function IncidentsPage() {
  const [searchInput, setSearchInput] = useState('')
  const [filters, setFilters] = useState<IncidentListParams>({
    page: 1,
    pageSize: 10,
  })
  const [dialogOpen, setDialogOpen] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((current) => ({
        ...current,
        search: searchInput.trim() || undefined,
        page: 1,
      }))
    }, 350)
    return () => clearTimeout(timer)
  }, [searchInput])

  const incidents = useApiQuery(
    useCallback(
      (signal: AbortSignal) => fetchIncidents(filters, signal),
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

  const updateFilter = (patch: Partial<IncidentListParams>) =>
    setFilters((current) => ({ ...current, ...patch, page: 1 }))

  return (
    <div className="space-y-4">
      <PageHeader
        title="Incidencias"
        description="Registro, seguimiento y gestión de las incidencias del municipio."
        actions={
          <Button onClick={() => setDialogOpen(true)}>
            <Plus /> Nueva incidencia
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm">
        <div className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <Input
            className="pl-8"
            placeholder="Buscar por código, título o descripción…"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
        </div>
        <Select
          className="w-40"
          value={filters.status ?? ''}
          onChange={(event) =>
            updateFilter({
              status: (event.target.value || undefined) as
                | IncidentStatus
                | undefined,
            })
          }
        >
          <option value="">Todos los estados</option>
          {statuses.map((status) => (
            <option key={status} value={status}>
              {statusMeta[status].label}
            </option>
          ))}
        </Select>
        <Select
          className="w-44"
          value={filters.validationStatus ?? ''}
          onChange={(event) =>
            updateFilter({
              validationStatus: (event.target.value || undefined) as
                | PriorityValidationStatus
                | undefined,
            })
          }
        >
          <option value="">Validación de prioridad</option>
          <option value="PENDIENTE">Pendiente</option>
          <option value="APROBADA">Aprobada</option>
          <option value="MODIFICADA">Modificada</option>
        </Select>
        <Select
          className="w-36"
          value={filters.priority ?? ''}
          onChange={(event) =>
            updateFilter({
              priority: (event.target.value || undefined) as
                | Priority
                | undefined,
            })
          }
        >
          <option value="">Prioridad</option>
          {priorities.map((priority) => (
            <option key={priority} value={priority}>
              {priority}
            </option>
          ))}
        </Select>
        <Select
          className="w-44"
          value={filters.categoryId ?? ''}
          onChange={(event) =>
            updateFilter({ categoryId: event.target.value || undefined })
          }
        >
          <option value="">Categoría</option>
          {(categories.data ?? []).map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
        <Select
          className="w-44"
          value={filters.departmentId ?? ''}
          onChange={(event) =>
            updateFilter({ departmentId: event.target.value || undefined })
          }
        >
          <option value="">Dependencia</option>
          {(departments.data ?? []).map((department) => (
            <option key={department.id} value={department.id}>
              {department.name}
            </option>
          ))}
        </Select>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
        {incidents.error ? (
          <div className="p-4">
            <ErrorState message={incidents.error} onRetry={incidents.refetch} />
          </div>
        ) : incidents.loading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : (incidents.data?.data.length ?? 0) === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <ClipboardList className="h-8 w-8 text-slate-300" />
            <p className="text-sm text-slate-500">
              No hay incidencias que coincidan con los filtros.
            </p>
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Código</TableHead>
                  <TableHead>Título</TableHead>
                  <TableHead className="hidden md:table-cell">Categoría</TableHead>
                  <TableHead>Prioridad</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="hidden lg:table-cell">Dependencia</TableHead>
                  <TableHead className="hidden sm:table-cell">Fecha</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {incidents.data?.data.map((incident) => {
                  const priority =
                    incident.validatedPriority ?? incident.suggestedPriority
                  return (
                    <TableRow key={incident.id}>
                      <TableCell className="font-mono text-xs font-medium text-brand-700">
                        {incident.code}
                      </TableCell>
                      <TableCell className="max-w-56 truncate font-medium text-slate-800">
                        {incident.title}
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: incident.category.color }}
                          />
                          {incident.category.name}
                        </span>
                      </TableCell>
                      <TableCell>
                        {priority ? (
                          <Badge className={priorityMeta[priority].badgeClass}>
                            {priority}
                          </Badge>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge className={statusMeta[incident.status].badgeClass}>
                          {statusMeta[incident.status].label}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden max-w-40 truncate text-xs text-slate-600 lg:table-cell">
                        {incident.department?.name ?? '—'}
                      </TableCell>
                      <TableCell className="hidden text-xs text-slate-500 sm:table-cell">
                        {formatDate(incident.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Link
                          to={`/admin/incidencias/${incident.id}`}
                          className={`${buttonVariants({ variant: 'ghost', size: 'icon' })} h-7 w-7`}
                          aria-label={`Ver ${incident.code}`}
                        >
                          <Eye />
                        </Link>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
            {incidents.data && (
              <Pagination
                page={incidents.data.meta.page}
                totalPages={incidents.data.meta.totalPages}
                total={incidents.data.meta.total}
                onPageChange={(page) =>
                  setFilters((current) => ({ ...current, page }))
                }
              />
            )}
          </>
        )}
      </div>

      <IncidentFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        categories={categories.data ?? []}
        onSaved={() => incidents.refetch()}
      />
    </div>
  )
}
