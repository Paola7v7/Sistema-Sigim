import { useCallback, useState } from 'react'
import { Building2, Pencil, Plus, Power } from 'lucide-react'
import { toast } from 'sonner'
import type { DepartmentRow } from '../../services/catalogs.service'
import {
  fetchDepartments,
  setDepartmentActive,
} from '../../services/catalogs.service'
import { useApiQuery } from '../../hooks/use-api-query'
import { getApiErrorMessage } from '../../services/api-client'
import { Badge } from '../../components/ui/badge'
import { Button } from '../../components/ui/button'
import { Skeleton } from '../../components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table'
import { ErrorState } from '../../components/shared/state-panels'
import { PageHeader } from '../../components/shared/page-header'
import { DepartmentFormDialog } from './department-form-dialog'

export function DepartmentsPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<DepartmentRow | null>(null)

  const departments = useApiQuery(
    useCallback((signal: AbortSignal) => fetchDepartments(signal), []),
    [],
  )

  const toggleActive = async (department: DepartmentRow) => {
    try {
      await setDepartmentActive(department.id, !department.active)
      toast.success(
        department.active
          ? 'Dependencia desactivada'
          : 'Dependencia activada',
      )
      departments.refetch()
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Dependencias"
        description="Direcciones y unidades municipales responsables de atender incidencias."
        actions={
          <Button
            onClick={() => {
              setEditing(null)
              setDialogOpen(true)
            }}
          >
            <Plus /> Nueva dependencia
          </Button>
        }
      />

      <div className="rounded-xl border border-slate-200/80 bg-white shadow-sm">
        {departments.error ? (
          <div className="p-4">
            <ErrorState message={departments.error} onRetry={departments.refetch} />
          </div>
        ) : departments.loading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : (departments.data ?? []).length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-14 text-center">
            <Building2 className="h-8 w-8 text-slate-300" />
            <p className="text-sm text-slate-500">
              No hay dependencias registradas.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Dependencia</TableHead>
                <TableHead className="hidden md:table-cell">Responsable</TableHead>
                <TableHead className="hidden lg:table-cell">Contacto</TableHead>
                <TableHead>Funcionarios</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(departments.data ?? []).map((department) => (
                <TableRow key={department.id}>
                  <TableCell className="text-[13px] font-medium text-slate-800">
                    {department.name}
                  </TableCell>
                  <TableCell className="hidden text-xs text-slate-600 md:table-cell">
                    {department.contactName ?? '—'}
                  </TableCell>
                  <TableCell className="hidden text-xs text-slate-500 lg:table-cell">
                    {department.email ?? department.phone ?? '—'}
                  </TableCell>
                  <TableCell className="text-xs text-slate-600">
                    {department._count.users}
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={
                        department.active
                          ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                          : 'bg-slate-200 text-slate-600 border-slate-300'
                      }
                    >
                      {department.active ? 'Activa' : 'Inactiva'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => {
                          setEditing(department)
                          setDialogOpen(true)
                        }}
                        aria-label={`Editar ${department.name}`}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className={
                          department.active
                            ? 'h-7 w-7 text-red-600 hover:bg-red-50'
                            : 'h-7 w-7 text-emerald-600 hover:bg-emerald-50'
                        }
                        onClick={() => toggleActive(department)}
                        aria-label={department.active ? 'Desactivar' : 'Activar'}
                      >
                        <Power />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <DepartmentFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        department={editing}
        onSaved={() => departments.refetch()}
      />
    </div>
  )
}
