import { useCallback, useMemo, useState } from 'react'
import { Pencil, Plus, Power, Search, Users } from 'lucide-react'
import { toast } from 'sonner'
import type { UserRow } from '../../types'
import { fetchUsers, fetchRoles, setUserActive } from '../../services/users.service'
import { fetchDepartments } from '../../services/catalogs.service'
import { fetchBarrios } from '../../services/barrios.service'
import { fetchPresidents } from '../../services/presidents.service'
import { useApiQuery } from '../../hooks/use-api-query'
import { getApiErrorMessage } from '../../services/api-client'
import { formatDateTime } from '../../lib/format'
import { Badge } from '../../components/ui/badge'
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
import { ErrorState } from '../../components/shared/state-panels'
import { PageHeader } from '../../components/shared/page-header'
import { UserFormDialog } from './user-form-dialog'

export function UsersPage() {
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [activeFilter, setActiveFilter] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<UserRow | null>(null)

  const users = useApiQuery(
    useCallback((signal: AbortSignal) => fetchUsers({}, signal), []),
    [],
  )
  const roles = useApiQuery(
    useCallback((signal: AbortSignal) => fetchRoles(signal), []),
    [],
  )
  const departments = useApiQuery(
    useCallback((signal: AbortSignal) => fetchDepartments(signal), []),
    [],
  )
  const barrios = useApiQuery(
    useCallback((signal: AbortSignal) => fetchBarrios(signal), []),
    [],
  )
  const presidents = useApiQuery(
    useCallback((signal: AbortSignal) => fetchPresidents({}, signal), []),
    [],
  )

  const filtered = useMemo(() => {
    const rows = users.data ?? []
    const term = search.trim().toLowerCase()
    return rows.filter((user) => {
      const matchesTerm =
        !term ||
        user.fullName.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term)
      const matchesRole = !roleFilter || user.role.id === roleFilter
      const matchesActive =
        activeFilter === ''
          ? true
          : activeFilter === 'true'
            ? user.active
            : !user.active
      return matchesTerm && matchesRole && matchesActive
    })
  }, [users.data, search, roleFilter, activeFilter])

  const toggleActive = async (user: UserRow) => {
    try {
      await setUserActive(user.id, !user.active)
      toast.success(
        user.active ? 'Usuario desactivado' : 'Usuario activado',
      )
      users.refetch()
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Usuarios y roles"
        description="Funcionarios municipales, roles y permisos del sistema."
        actions={
          <Button
            onClick={() => {
              setEditing(null)
              setDialogOpen(true)
            }}
          >
            <Plus /> Nuevo usuario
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
          className="w-44"
          value={roleFilter}
          onChange={(event) => setRoleFilter(event.target.value)}
        >
          <option value="">Todos los roles</option>
          {(roles.data ?? []).map((role) => (
            <option key={role.id} value={role.id}>
              {role.name}
            </option>
          ))}
        </Select>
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
        {users.error ? (
          <div className="p-4">
            <ErrorState message={users.error} onRetry={users.refetch} />
          </div>
        ) : users.loading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-14 text-center">
            <Users className="h-8 w-8 text-slate-300" />
            <p className="text-sm text-slate-500">No hay usuarios que coincidan con los filtros.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Usuario</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead className="hidden md:table-cell">Dependencia</TableHead>
                <TableHead className="hidden md:table-cell">Barrio</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="hidden lg:table-cell">Último acceso</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[11px] font-semibold text-brand-800">
                        {user.fullName
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((part) => part[0]?.toUpperCase())
                          .join('')}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-slate-800">
                          {user.fullName}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {user.email}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="muted">{user.role.name}</Badge>
                  </TableCell>
                  <TableCell className="hidden text-xs text-slate-600 md:table-cell">
                    {user.department?.name ?? '—'}
                  </TableCell>
                  <TableCell className="hidden text-xs text-slate-600 md:table-cell">
                    {user.barrio?.name ?? '—'}
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={
                        user.active
                          ? 'bg-emerald-100 text-emerald-700 border-emerald-200'
                          : 'bg-slate-200 text-slate-600 border-slate-300'
                      }
                    >
                      {user.active ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden text-xs text-slate-500 lg:table-cell">
                    {user.lastLoginAt ? formatDateTime(user.lastLoginAt) : 'Nunca'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => {
                          setEditing(user)
                          setDialogOpen(true)
                        }}
                        aria-label={`Editar ${user.fullName}`}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className={
                          user.active
                            ? 'h-7 w-7 text-red-600 hover:bg-red-50'
                            : 'h-7 w-7 text-emerald-600 hover:bg-emerald-50'
                        }
                        onClick={() => toggleActive(user)}
                        aria-label={user.active ? 'Desactivar' : 'Activar'}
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

      <UserFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        user={editing}
        roles={roles.data ?? []}
        departments={departments.data ?? []}
        barrios={barrios.data ?? []}
        presidents={presidents.data ?? []}
        onSaved={() => users.refetch()}
      />
    </div>
  )
}
