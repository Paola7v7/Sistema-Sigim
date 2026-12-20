import { RotateCcw, SlidersHorizontal } from 'lucide-react'
import type {
  Category,
  DashboardFilters as Filters,
  Department,
  IncidentStatus,
} from '../../types'
import { statusMeta } from '../../lib/labels'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { Select } from '../ui/select'

interface DashboardFiltersProps {
  filters: Filters
  categories: Category[]
  departments: Department[]
  onChange: (filters: Filters) => void
}

const statuses = Object.keys(statusMeta) as IncidentStatus[]

export function DashboardFilters({
  filters,
  categories,
  departments,
  onChange,
}: DashboardFiltersProps) {
  const update = (patch: Partial<Filters>) => onChange({ ...filters, ...patch })
  const hasFilters = Object.values(filters).some(Boolean)

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-slate-600">
        <SlidersHorizontal className="h-3.5 w-3.5" />
        Filtros
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto h-7 text-[11px] text-slate-500"
            onClick={() => onChange({})}
          >
            <RotateCcw className="h-3 w-3" /> Limpiar
          </Button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <div className="space-y-1">
          <Label htmlFor="filter-from">Desde</Label>
          <Input
            id="filter-from"
            type="date"
            value={filters.from ?? ''}
            onChange={(event) => update({ from: event.target.value || undefined })}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="filter-to">Hasta</Label>
          <Input
            id="filter-to"
            type="date"
            value={filters.to ?? ''}
            onChange={(event) => update({ to: event.target.value || undefined })}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="filter-category">Categoría</Label>
          <Select
            id="filter-category"
            value={filters.categoryId ?? ''}
            onChange={(event) =>
              update({ categoryId: event.target.value || undefined })
            }
          >
            <option value="">Todas</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="filter-status">Estado</Label>
          <Select
            id="filter-status"
            value={filters.status ?? ''}
            onChange={(event) =>
              update({
                status: (event.target.value || undefined) as
                  | IncidentStatus
                  | undefined,
              })
            }
          >
            <option value="">Todos</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {statusMeta[status].label}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="filter-department">Dependencia</Label>
          <Select
            id="filter-department"
            value={filters.departmentId ?? ''}
            onChange={(event) =>
              update({ departmentId: event.target.value || undefined })
            }
          >
            <option value="">Todas</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </Select>
        </div>
      </div>
    </div>
  )
}
