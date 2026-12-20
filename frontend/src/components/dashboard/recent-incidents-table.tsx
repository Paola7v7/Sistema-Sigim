import { Link } from 'react-router-dom'
import { Eye } from 'lucide-react'
import type { Incident } from '../../types'
import { formatDate } from '../../lib/format'
import { priorityMeta, statusMeta } from '../../lib/labels'
import { Badge } from '../ui/badge'
import { buttonVariants } from '../ui/button-variants'
import { cn } from '../../lib/utils'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table'

export function RecentIncidentsTable({ incidents }: { incidents: Incident[] }) {
  if (incidents.length === 0) {
    return (
      <p className="py-10 text-center text-xs text-slate-400">
        No hay incidencias registradas para los filtros seleccionados.
      </p>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Código</TableHead>
          <TableHead>Título</TableHead>
          <TableHead className="hidden md:table-cell">Categoría</TableHead>
          <TableHead className="hidden lg:table-cell">Ubicación</TableHead>
          <TableHead>Prioridad</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead className="hidden sm:table-cell">Fecha</TableHead>
          <TableHead className="text-right">Acciones</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {incidents.map((incident) => (
          <TableRow key={incident.id}>
            <TableCell className="font-mono text-xs font-medium text-brand-700">
              {incident.code}
            </TableCell>
            <TableCell className="max-w-48 truncate font-medium text-slate-800">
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
            <TableCell className="hidden max-w-40 truncate text-xs text-slate-500 lg:table-cell">
              {incident.location}
            </TableCell>
            <TableCell>
              <Badge className={priorityMeta[incident.priority].badgeClass}>
                {incident.priority}
              </Badge>
            </TableCell>
            <TableCell>
              <Badge className={statusMeta[incident.status].badgeClass}>
                {statusMeta[incident.status].label}
              </Badge>
            </TableCell>
            <TableCell className="hidden text-xs text-slate-500 sm:table-cell">
              {formatDate(incident.createdAt)}
            </TableCell>
            <TableCell className="text-right">
              <Link
                to={`/admin/incidencias?codigo=${incident.code}`}
                aria-label={`Ver incidencia ${incident.code}`}
                className={cn(
                  buttonVariants({ variant: 'ghost', size: 'icon' }),
                  'h-7 w-7',
                )}
              >
                <Eye />
              </Link>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
