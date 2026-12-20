import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardList, MapPin, Plus } from 'lucide-react'
import { fetchMyBarrioReports } from '../../services/citizen.service'
import { useApiQuery } from '../../hooks/use-api-query'
import { formatDateTime } from '../../lib/format'
import { priorityMeta, statusMeta } from '../../lib/labels'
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

export function PresidentReportsPage() {
  const mine = useApiQuery(
    useCallback(
      (signal: AbortSignal) => fetchMyBarrioReports(signal),
      [],
    ),
    [],
  )

  const reports = mine.data?.reports ?? []

  return (
    <div className="space-y-4">
      <PageHeader
        title={
          mine.data ? `Reportes del barrio ${mine.data.barrio.name}` : 'Mis reportes'
        }
        description="Reportes registrados para su barrio y el estado de su atención."
        actions={
          <Link to="/presidente/reportar">
            <Button>
              <Plus /> Nuevo reporte
            </Button>
          </Link>
        }
      />

      <div className="rounded-xl border border-slate-200/80 bg-white shadow-sm">
        {mine.error ? (
          <div className="p-4">
            <ErrorState message={mine.error} onRetry={mine.refetch} />
          </div>
        ) : mine.loading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : reports.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-14 text-center">
            <ClipboardList className="h-8 w-8 text-slate-300" />
            <p className="text-sm text-slate-500">
              Aún no hay reportes registrados para su barrio.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Reporte</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="hidden md:table-cell">Prioridad</TableHead>
                <TableHead className="hidden lg:table-cell">Dependencia</TableHead>
                <TableHead className="hidden lg:table-cell">Fecha</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.map((report) => {
                const priority =
                  report.incident?.validatedPriority ?? report.preliminaryPriority
                const status = report.incident?.status
                return (
                  <TableRow key={report.id}>
                    <TableCell className="font-mono text-[11px] text-slate-500">
                      {report.trackingCode}
                    </TableCell>
                    <TableCell>
                      <p className="text-[13px] font-medium text-slate-800">
                        {report.title}
                      </p>
                      <p className="flex items-center gap-1 text-[11px] text-slate-500">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: report.category.color }}
                        />
                        {report.category.name}
                        {report.address && (
                          <>
                            <MapPin className="ml-1 h-3 w-3" />
                            {report.address}
                          </>
                        )}
                      </p>
                    </TableCell>
                    <TableCell>
                      {status ? (
                        <Badge className={statusMeta[status].badgeClass}>
                          {statusMeta[status].label}
                        </Badge>
                      ) : (
                        <Badge variant="muted">{report.status}</Badge>
                      )}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {priority ? (
                        <Badge className={priorityMeta[priority].badgeClass}>
                          {priorityMeta[priority].label}
                        </Badge>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </TableCell>
                    <TableCell className="hidden text-xs text-slate-600 lg:table-cell">
                      {report.incident?.department?.name ?? 'Sin asignar'}
                    </TableCell>
                    <TableCell className="hidden text-xs text-slate-500 lg:table-cell">
                      {formatDateTime(report.createdAt)}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  )
}
