import { useCallback, useMemo, useState } from 'react'
import { Plus, Pencil, Power, Search, ShieldUser } from 'lucide-react'
import { toast } from 'sonner'
import type { President } from '../../types'
import {
  fetchPresidents,
  createPresident,
  updatePresident,
} from '../../services/presidents.service'
import { fetchBarrios } from '../../services/barrios.service'
import { useApiQuery } from '../../hooks/use-api-query'
import { getApiErrorMessage } from '../../services/api-client'
import { Badge } from '../../components/ui/badge'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Select } from '../../components/ui/select'
import { FormField } from '../../components/shared/form-field'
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
import { Dialog } from '../../components/ui/dialog'

interface PresidentFormValues {
  fullName: string
  documentId: string
  email: string
  phone: string
}

export function PresidentsPage() {
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<President | null>(null)

  const presidents = useApiQuery(
    useCallback((signal: AbortSignal) => fetchPresidents({}, signal), []),
    [],
  )
  const barrios = useApiQuery(
    useCallback((signal: AbortSignal) => fetchBarrios(signal), []),
    [],
  )
  void barrios

  const filtered = useMemo(() => {
    const rows = presidents.data ?? []
    const term = search.trim().toLowerCase()
    return rows.filter((president) => {
      const matchesTerm =
        !term ||
        president.fullName.toLowerCase().includes(term) ||
        (president.email ?? '').toLowerCase().includes(term)
      const matchesActive =
        activeFilter === ''
          ? true
          : activeFilter === 'true'
            ? president.active
            : !president.active
      return matchesTerm && matchesActive
    })
  }, [presidents.data, search, activeFilter])

  const toggleActive = async (president: President) => {
    try {
      await updatePresident(president.id, { active: !president.active })
      toast.success(
        president.active ? 'Presidente desactivado' : 'Presidente activado',
      )
      presidents.refetch()
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    }
  }

  const handleSave = async (values: PresidentFormValues) => {
    try {
      if (editing) {
        await updatePresident(editing.id, {
          fullName: values.fullName,
          documentId: values.documentId || undefined,
          email: values.email || undefined,
          phone: values.phone || undefined,
          active: editing.active,
        })
        toast.success('Presidente actualizado')
      } else {
        await createPresident({
          fullName: values.fullName,
          documentId: values.documentId || undefined,
          email: values.email || undefined,
          phone: values.phone || undefined,
        })
        toast.success('Presidente registrado')
      }
      presidents.refetch()
      setDialogOpen(false)
      setEditing(null)
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    }
  }

  // barrios loaded for future assignment UI

  return (
    <div className="space-y-4">
      <PageHeader
        title="Gestión de presidentes barriales"
        description="Administre los presidentes de los 30 barrios oficiales y sus períodos de representación."
        actions={
          <Button
            onClick={() => {
              setEditing(null)
              setDialogOpen(true)
            }}
          >
            <Plus /> Nuevo presidente
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm">
        <div className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <Input
            className="pl-8"
            placeholder="Buscar por nombre o correo…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <Select
          className="w-40"
          value={activeFilter}
          onChange={(event) => setActiveFilter(event.target.value)}
        >
          <option value="">Todos los estados</option>
          <option value="true">Activos</option>
          <option value="false">Inactivos</option>
        </Select>
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-white shadow-sm">
        {presidents.error ? (
          <div className="p-4">
            <ErrorState message={presidents.error} onRetry={presidents.refetch} />
          </div>
        ) : presidents.loading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="animate-pulse rounded-md h-10 w-full bg-slate-200" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-14 text-center">
            <ShieldUser className="h-8 w-8 text-slate-300" />
            <p className="text-sm text-slate-500">
              No hay presidentes registrados.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Presidente</TableHead>
                <TableHead className="hidden md:table-cell">Documento</TableHead>
                <TableHead className="hidden md:table-cell">Correo</TableHead>
                <TableHead className="hidden lg:table-cell">Teléfono</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((president) => {
                const activeAssignment = (president as any).assignments?.[0]
                return (
                  <TableRow key={president.id}>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[11px] font-semibold text-brand-800">
                          {president.fullName
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((part) => part[0]?.toUpperCase())
                            .join('')}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-medium text-slate-800">
                            {president.fullName}
                          </p>
                          {activeAssignment && (
                            <p className="truncate text-[11px] text-slate-500">
                              Barrio: {activeAssignment.barrio.name}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden text-[11px] text-slate-500 md:table-cell">
                      {president.documentId ?? '—'}
                    </TableCell>
                    <TableCell className="hidden text-[11px] text-slate-500 md:table-cell">
                      {president.email ?? '—'}
                    </TableCell>
                    <TableCell className="hidden text-[11px] text-slate-500 lg:table-cell">
                      {president.phone ?? '—'}
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={
                          president.active
                            ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                            : 'bg-slate-200 text-slate-600 border-slate-300'
                        }
                      >
                        {president.active ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => {
                            setEditing(president)
                            setDialogOpen(true)
                          }}
                          aria-label={`Editar ${president.fullName}`}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className={
                            president.active
                              ? 'h-7 w-7 text-red-600 hover:bg-red-50'
                              : 'h-7 w-7 text-emerald-600 hover:bg-emerald-50'
                          }
                          onClick={() => toggleActive(president)}
                          aria-label={president.active ? 'Desactivar' : 'Activar'}
                        >
                          <Power />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={editing ? 'Editar presidente' : 'Nuevo presidente'}
        description={
          editing
            ? 'Actualice los datos del presidente barrial.'
            : 'Registre los datos personales del presidente. La cuenta de acceso se crea por separado desde Usuarios.'
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const formData = new FormData(e.target as HTMLFormElement)
            handleSave({
              fullName: formData.get('fullName') as string,
              documentId: formData.get('documentId') as string,
              email: formData.get('email') as string,
              phone: formData.get('phone') as string,
            })
          }}
          className="grid gap-3 sm:grid-cols-2"
          noValidate
        >
          <div className="sm:col-span-2">
            <FormField label="Nombre completo" htmlFor="pres-fullName">
              <Input
                id="pres-fullName"
                defaultValue={editing?.fullName ?? ''}
                placeholder="Nombre completo del presidente"
                required
              />
            </FormField>
          </div>
          <FormField label="Documento de identidad" htmlFor="pres-documentId">
            <Input
              id="pres-documentId"
              defaultValue={editing?.documentId ?? ''}
              placeholder="Cédula o RUC"
            />
          </FormField>
          <FormField label="Correo electrónico" htmlFor="pres-email">
            <Input
              id="pres-email"
              type="email"
              defaultValue={editing?.email ?? ''}
              placeholder="presidente@barrio.gob.ec"
            />
          </FormField>
          <FormField label="Teléfono" htmlFor="pres-phone">
            <Input
              id="pres-phone"
              defaultValue={editing?.phone ?? ''}
              placeholder="Opcional"
            />
          </FormField>
          <div className="sm:col-span-2 flex gap-2">
            <Button variant="outline" type="button" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit">
              {editing ? 'Guardar cambios' : 'Registrar presidente'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
