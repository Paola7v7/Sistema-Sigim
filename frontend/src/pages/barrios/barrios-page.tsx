import { useCallback, useState } from 'react'
import { MapPinned, Pencil, Plus, Power } from 'lucide-react'
import { toast } from 'sonner'
import type { Barrio } from '../../types'
import {
  fetchBarrios,
  setBarrioActive,
} from '../../services/barrios.service'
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
import { BarrioFormDialog } from './barrio-form-dialog'

export function BarriosPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Barrio | null>(null)

  const barrios = useApiQuery(
    useCallback((signal: AbortSignal) => fetchBarrios(signal), []),
    [],
  )

  const toggleActive = async (barrio: Barrio) => {
    try {
      await setBarrioActive(barrio.id, !barrio.active)
      toast.success(barrio.active ? 'Barrio desactivado' : 'Barrio activado')
      barrios.refetch()
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Barrios"
        description="Catálogo de barrios y el presidente asignado a cada uno (se asigna en Usuarios)."
        actions={
          <Button
            onClick={() => {
              setEditing(null)
              setDialogOpen(true)
            }}
          >
            <Plus /> Nuevo barrio
          </Button>
        }
      />

      <div className="rounded-xl border border-slate-200/80 bg-white shadow-sm">
        {barrios.error ? (
          <div className="p-4">
            <ErrorState message={barrios.error} onRetry={barrios.refetch} />
          </div>
        ) : barrios.loading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : (barrios.data ?? []).length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-14 text-center">
            <MapPinned className="h-8 w-8 text-slate-300" />
            <p className="text-sm text-slate-500">No hay barrios registrados.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Barrio</TableHead>
                <TableHead>Presidente</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(barrios.data ?? []).map((barrio) => (
                <TableRow key={barrio.id}>
                  <TableCell className="text-[13px] font-medium text-slate-800">
                    {barrio.name}
                  </TableCell>
                  <TableCell className="text-xs text-slate-600">
                    {barrio.president ? (
                      <span>
                        {barrio.president.fullName}
                        <span className="block text-[11px] text-slate-400">
                          {barrio.president.email}
                        </span>
                      </span>
                    ) : (
                      <span className="text-slate-400">Sin presidente asignado</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={
                        barrio.active
                          ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                          : 'bg-slate-200 text-slate-600 border-slate-300'
                      }
                    >
                      {barrio.active ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => {
                          setEditing(barrio)
                          setDialogOpen(true)
                        }}
                        aria-label={`Editar ${barrio.name}`}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className={
                          barrio.active
                            ? 'h-7 w-7 text-red-600 hover:bg-red-50'
                            : 'h-7 w-7 text-emerald-600 hover:bg-emerald-50'
                        }
                        onClick={() => toggleActive(barrio)}
                        aria-label={barrio.active ? 'Desactivar' : 'Activar'}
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

      <BarrioFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        barrio={editing}
        onSaved={() => barrios.refetch()}
      />
    </div>
  )
}
