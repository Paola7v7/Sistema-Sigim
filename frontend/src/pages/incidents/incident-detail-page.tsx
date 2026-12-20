import { useCallback, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarClock,
  ClipboardList,
  History,
  ImageOff,
  MapPin,
  Pencil,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { toast } from 'sonner'
import type {
  IncidentDetail,
  IncidentStatus,
  Priority,
  PriorityValidationStatus,
} from '../../types'
import {
  assessIncidentPriority,
  assignIncident,
  changeIncidentStatus,
  fetchIncident,
  validateIncidentPriority,
} from '../../services/incidents.service'
import {
  fetchCategories,
  fetchDepartments,
  fetchOfficials,
} from '../../services/catalogs.service'
import { useApiQuery } from '../../hooks/use-api-query'
import { getApiErrorMessage } from '../../services/api-client'
import { apiClient } from '../../services/api-client'
import { useAuth } from '../../contexts/auth-context'
import { formatDate, formatDateTime } from '../../lib/format'
import { priorityMeta, statusMeta } from '../../lib/labels'
import { Badge } from '../../components/ui/badge'
import { Button } from '../../components/ui/button'
import { Select } from '../../components/ui/select'
import { Textarea } from '../../components/ui/textarea'
import { Skeleton } from '../../components/ui/skeleton'
import { ErrorState } from '../../components/shared/state-panels'
import { FormField } from '../../components/shared/form-field'
import { IncidentFormDialog } from './incident-form-dialog'

const statuses = Object.keys(statusMeta) as IncidentStatus[]
const priorities: Priority[] = ['P1', 'P2', 'P3', 'P4']

const validationLabels: Record<PriorityValidationStatus, string> = {
  PENDIENTE: 'Pendiente de validación',
  APROBADA: 'Aprobada por supervisor',
  MODIFICADA: 'Modificada por supervisor',
}

export function IncidentDetailPage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const role = user?.role ?? ''
  const canValidate = role === 'ADMIN' || role === 'SUPERVISOR'
  const canAssign = role === 'ADMIN' || role === 'SUPERVISOR'
  const canChangeStatus = canAssign || role === 'OPERADOR'

  const [tab, setTab] = useState<'historial' | 'auditoria' | 'asignaciones'>(
    'historial',
  )
  const [editOpen, setEditOpen] = useState(false)
  const [statusForm, setStatusForm] = useState<{
    status: IncidentStatus | ''
    observation: string
  }>({ status: '', observation: '' })
  const [priorityForm, setPriorityForm] = useState<{
    mode: 'APROBAR' | 'MODIFICAR'
    priority: Priority | ''
    notes: string
  }>({ mode: 'APROBAR', priority: '', notes: '' })
  const [assignForm, setAssignForm] = useState({
    departmentId: '',
    assigneeId: '',
    observations: '',
  })
  const [busy, setBusy] = useState<string | null>(null)

  const detail = useApiQuery(
    useCallback((signal: AbortSignal) => fetchIncident(id, signal), [id]),
    [id],
  )
  const categories = useApiQuery(
    useCallback((signal: AbortSignal) => fetchCategories(signal), []),
    [],
  )
  const departments = useApiQuery(
    useCallback((signal: AbortSignal) => fetchDepartments(signal), []),
    [],
  )
  const officials = useApiQuery(
    useCallback(
      (signal: AbortSignal) =>
        assignForm.departmentId
          ? fetchOfficials(assignForm.departmentId, signal)
          : Promise.resolve([]),
      [assignForm.departmentId],
    ),
    [assignForm.departmentId],
  )

  const incident = detail.data
  const effectivePriority = incident
    ? incident.validatedPriority ?? incident.suggestedPriority
    : null

  const activeAssignment = useMemo(
    () => incident?.assignments.find((assignment) => assignment.active),
    [incident],
  )

  const run = async (key: string, action: () => Promise<unknown>, success: string) => {
    setBusy(key)
    try {
      await action()
      toast.success(success)
      detail.refetch()
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    } finally {
      setBusy(null)
    }
  }

  const viewEvidence = async (evidenceId: string) => {
    if (!incident) return
    try {
      const response = await apiClient.get(
        `/incidents/${incident.id}/evidence/${evidenceId}/file`,
        { responseType: 'blob' },
      )
      const url = URL.createObjectURL(response.data as Blob)
      window.open(url, '_blank', 'noopener')
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    }
  }

  if (detail.loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }
  if (detail.error || !incident) {
    return (
      <ErrorState
        message={detail.error ?? 'Incidencia no encontrada'}
        onRetry={detail.refetch}
      />
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          to="/admin/incidencias"
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-brand-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Incidencias
        </Link>
        <span className="font-mono text-xs font-semibold text-brand-700">
          {incident.code}
        </span>
        <Badge className={statusMeta[incident.status].badgeClass}>
          {statusMeta[incident.status].label}
        </Badge>
        {effectivePriority && (
          <Badge className={priorityMeta[effectivePriority].badgeClass}>
            {priorityMeta[effectivePriority].label}
          </Badge>
        )}
        <Badge variant="muted">{validationLabels[incident.priorityValidationStatus]}</Badge>
        <Button
          variant="outline"
          size="sm"
          className="ml-auto"
          onClick={() => setEditOpen(true)}
        >
          <Pencil /> Editar datos
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <h1 className="text-lg font-bold text-slate-800">{incident.title}</h1>
            <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">
              {incident.description}
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs sm:grid-cols-3">
              <Info label="Categoría" value={incident.category.name} />
              <Info
                label="Dependencia"
                value={incident.department?.name ?? 'Sin asignar'}
              />
              <Info
                label="Responsable"
                value={incident.assignee?.fullName ?? 'Sin asignar'}
              />
              <Info label="Origen" value={incident.source === 'CIUDADANO' ? 'Reporte ciudadano' : 'Funcionario'} />
              <Info
                label="Reporte ciudadano"
                value={
                  incident.originReport
                    ? incident.originReport.trackingCode
                    : 'No aplica'
                }
              />
              <Info
                label="Registrada por"
                value={incident.registeredBy?.fullName ?? 'Sistema'}
              />
              <Info label="Registro" value={formatDateTime(incident.createdAt)} />
              <Info
                label="Asignada"
                value={incident.assignedAt ? formatDateTime(incident.assignedAt) : 'Pendiente'}
              />
              <Info
                label="Resuelta"
                value={incident.resolvedAt ? formatDateTime(incident.resolvedAt) : 'Pendiente'}
              />
            </dl>
            <div className="mt-4 flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>
                {incident.address ?? 'Dirección no registrada'} ·{' '}
                {incident.latitude.toFixed(6)}, {incident.longitude.toFixed(6)}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white shadow-sm">
            <div className="flex gap-1 border-b border-slate-100 px-3 pt-3">
              {(
                [
                  ['historial', 'Historial de estados'],
                  ['auditoria', 'Auditoría'],
                  ['asignaciones', 'Asignaciones'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setTab(key)}
                  className={`rounded-t-lg px-3 py-2 text-xs font-medium transition-colors ${
                    tab === key
                      ? 'border-b-2 border-brand-700 text-brand-800'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="max-h-96 overflow-y-auto p-4 scrollbar-thin">
              {tab === 'historial' &&
                (incident.statusHistory.length === 0 ? (
                  <Empty text="Sin cambios de estado registrados." />
                ) : (
                  <ul className="space-y-3">
                    {incident.statusHistory.map((entry) => (
                      <li key={entry.id} className="flex gap-3 text-xs">
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-500" />
                        <div className="min-w-0">
                          <p className="font-medium text-slate-700">
                            {entry.fromStatus
                              ? `${statusMeta[entry.fromStatus].label} → `
                              : 'Registro → '}
                            {statusMeta[entry.toStatus].label}
                          </p>
                          {entry.observation && (
                            <p className="mt-0.5 text-slate-500">{entry.observation}</p>
                          )}
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {formatDateTime(entry.changedAt)} ·{' '}
                            {entry.changedBy?.fullName ?? 'Sistema'}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ))}
              {tab === 'auditoria' &&
                (incident.history.length === 0 ? (
                  <Empty text="Sin registros de auditoría." />
                ) : (
                  <ul className="space-y-2">
                    {incident.history.map((entry) => (
                      <li key={entry.id} className="rounded-lg border border-slate-100 px-3 py-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-slate-700">{entry.action}</span>
                          <span className="text-[11px] text-slate-400">
                            {formatDateTime(entry.createdAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {entry.actor?.fullName ?? 'Sistema'} ·{' '}
                          {JSON.stringify(entry.changes)}
                        </p>
                      </li>
                    ))}
                  </ul>
                ))}
              {tab === 'asignaciones' &&
                (incident.assignments.length === 0 ? (
                  <Empty text="Sin asignaciones registradas." />
                ) : (
                  <ul className="space-y-2">
                    {incident.assignments.map((assignment) => (
                      <li key={assignment.id} className="rounded-lg border border-slate-100 px-3 py-2 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-slate-700">
                            {assignment.department.name}
                            {assignment.assignee ? ` · ${assignment.assignee.fullName}` : ''}
                          </span>
                          {assignment.active && <Badge variant="muted">Activa</Badge>}
                        </div>
                        {assignment.observations && (
                          <p className="mt-0.5 text-slate-500">{assignment.observations}</p>
                        )}
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {formatDateTime(assignment.assignedAt)} · por {assignment.assignedBy.fullName}
                        </p>
                      </li>
                    ))}
                  </ul>
                ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <ImageOff className="h-4 w-4 text-slate-400" /> Evidencias
            </h2>
            {incident.evidence.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                Sin evidencias adjuntas. La carga y visualización de fotografías
                se habilita en la Fase 3.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-100">
                {incident.evidence.map((item) => (
                  <li key={item.id} className="flex items-center gap-2 py-1.5 text-xs text-slate-600">
                    <span className="min-w-0 flex-1 truncate">
                      {item.originalName} · {Math.round(item.sizeBytes / 1024)} KB ·{' '}
                      {formatDate(item.createdAt)}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7"
                      onClick={() => viewEvidence(item.id)}
                    >
                      Ver
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <ShieldCheck className="h-4 w-4 text-brand-600" /> Prioridad
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-slate-50 px-3 py-2">
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Sugerida</p>
                <p className="mt-0.5 font-semibold text-slate-700">
                  {incident.suggestedPriority ?? '—'}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 px-3 py-2">
                <p className="text-[10px] uppercase tracking-wide text-slate-400">Validada</p>
                <p className="mt-0.5 font-semibold text-slate-700">
                  {incident.validatedPriority ?? '—'}
                </p>
              </div>
            </div>
            {incident.priorityValidationNotes && (
              <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                Justificación: {incident.priorityValidationNotes}
              </p>
            )}
            {incident.validatedBy && (
              <p className="mt-2 text-[11px] text-slate-400">
                {validationLabels[incident.priorityValidationStatus]} ·{' '}
                {incident.validatedBy.fullName} ·{' '}
                {incident.validatedAt ? formatDateTime(incident.validatedAt) : ''}
              </p>
            )}

            {incident.priorityAssessments[0] && (
              <AssessmentBreakdown assessment={incident.priorityAssessments[0]} />
            )}

            {canValidate &&
              incident.priorityValidationStatus === 'PENDIENTE' && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2 w-full"
                  disabled={busy !== null}
                  onClick={() =>
                    run(
                      'assess',
                      () => assessIncidentPriority(incident.id),
                      'Prioridad recalculada y registrada',
                    )
                  }
                >
                  <RefreshCw /> Recalcular prioridad
                </Button>
              )}

            {canValidate && incident.priorityValidationStatus === 'PENDIENTE' && incident.suggestedPriority && (
              <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    className="flex-1"
                    disabled={busy !== null}
                    onClick={() =>
                      run(
                        'approve',
                        () =>
                          validateIncidentPriority(incident.id, {
                            decision: 'APROBAR',
                          }),
                        'Prioridad aprobada',
                      )
                    }
                  >
                    Aprobar {incident.suggestedPriority}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() =>
                      setPriorityForm((form) => ({ ...form, mode: 'MODIFICAR' }))
                    }
                  >
                    Modificar
                  </Button>
                </div>
                {priorityForm.mode === 'MODIFICAR' && (
                  <div className="space-y-2 rounded-lg border border-slate-200 p-2.5">
                    <FormField label="Nueva prioridad">
                      <Select
                        value={priorityForm.priority}
                        onChange={(event) =>
                          setPriorityForm((form) => ({
                            ...form,
                            priority: event.target.value as Priority,
                          }))
                        }
                      >
                        <option value="">Seleccione…</option>
                        {priorities.map((priority) => (
                          <option key={priority} value={priority}>
                            {priorityMeta[priority].label}
                          </option>
                        ))}
                      </Select>
                    </FormField>
                    <FormField
                      label="Justificación (obligatoria)"
                      hint="Quedará registrada en el historial"
                    >
                      <Textarea
                        rows={2}
                        value={priorityForm.notes}
                        onChange={(event) =>
                          setPriorityForm((form) => ({
                            ...form,
                            notes: event.target.value,
                          }))
                        }
                      />
                    </FormField>
                    <Button
                      size="sm"
                      className="w-full"
                      disabled={busy !== null}
                      onClick={() =>
                        run(
                          'modify',
                          () =>
                            validateIncidentPriority(incident.id, {
                              decision: 'MODIFICAR',
                              priority: priorityForm.priority as Priority,
                              notes: priorityForm.notes,
                            }),
                          'Prioridad modificada y registrada',
                        )
                      }
                    >
                      Guardar modificación
                    </Button>
                  </div>
                )}
              </div>
            )}
            {!incident.suggestedPriority && (
              <p className="mt-3 text-[11px] text-slate-400">
                El motor automático de prioridades se habilita en la Fase 4.
              </p>
            )}
          </section>

          {canChangeStatus && (
            <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <ClipboardList className="h-4 w-4 text-brand-600" /> Cambiar estado
              </h2>
              <div className="mt-3 space-y-2">
                <FormField label="Nuevo estado">
                  <Select
                    value={statusForm.status}
                    onChange={(event) =>
                      setStatusForm((form) => ({
                        ...form,
                        status: event.target.value as IncidentStatus,
                      }))
                    }
                  >
                    <option value="">Seleccione…</option>
                    {statuses
                      .filter((status) => status !== incident.status)
                      .map((status) => (
                        <option key={status} value={status}>
                          {statusMeta[status].label}
                        </option>
                      ))}
                  </Select>
                </FormField>
                <FormField label="Observación (obligatoria)">
                  <Textarea
                    rows={2}
                    value={statusForm.observation}
                    onChange={(event) =>
                      setStatusForm((form) => ({
                        ...form,
                        observation: event.target.value,
                      }))
                    }
                  />
                </FormField>
                <Button
                  size="sm"
                  className="w-full"
                  disabled={
                    busy !== null || !statusForm.status || statusForm.observation.trim().length < 5
                  }
                  onClick={() =>
                    run(
                      'status',
                      () =>
                        changeIncidentStatus(incident.id, {
                          status: statusForm.status as IncidentStatus,
                          observation: statusForm.observation,
                        }),
                      'Estado actualizado',
                    )
                  }
                >
                  Registrar cambio
                </Button>
              </div>
            </section>
          )}

          {canAssign && (
            <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <UserRound className="h-4 w-4 text-brand-600" /> Asignación manual
              </h2>
              {activeAssignment && (
                <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                  Actual: {activeAssignment.department.name}
                  {activeAssignment.assignee ? ` · ${activeAssignment.assignee.fullName}` : ''}
                </p>
              )}
              <div className="mt-3 space-y-2">
                <FormField label="Dependencia responsable">
                  <Select
                    value={assignForm.departmentId}
                    onChange={(event) =>
                      setAssignForm((form) => ({
                        ...form,
                        departmentId: event.target.value,
                        assigneeId: '',
                      }))
                    }
                  >
                    <option value="">Seleccione…</option>
                    {(departments.data ?? [])
                      .filter((department) => department.active)
                      .map((department) => (
                        <option key={department.id} value={department.id}>
                          {department.name}
                        </option>
                      ))}
                  </Select>
                </FormField>
                <FormField
                  label="Funcionario responsable"
                  hint={
                    assignForm.departmentId
                      ? officials.data?.length
                        ? undefined
                        : 'Esta dependencia no tiene funcionarios activos'
                      : 'Seleccione primero la dependencia'
                  }
                >
                  <Select
                    value={assignForm.assigneeId}
                    disabled={!assignForm.departmentId}
                    onChange={(event) =>
                      setAssignForm((form) => ({
                        ...form,
                        assigneeId: event.target.value,
                      }))
                    }
                  >
                    <option value="">Sin funcionario</option>
                    {(officials.data ?? []).map((official) => (
                      <option key={official.id} value={official.id}>
                        {official.fullName}
                      </option>
                    ))}
                  </Select>
                </FormField>
                <FormField label="Observaciones">
                  <Textarea
                    rows={2}
                    value={assignForm.observations}
                    onChange={(event) =>
                      setAssignForm((form) => ({
                        ...form,
                        observations: event.target.value,
                      }))
                    }
                  />
                </FormField>
                <Button
                  size="sm"
                  className="w-full"
                  disabled={busy !== null || !assignForm.departmentId}
                  onClick={() =>
                    run(
                      'assign',
                      () =>
                        assignIncident(incident.id, {
                          departmentId: assignForm.departmentId,
                          assigneeId: assignForm.assigneeId || undefined,
                          observations: assignForm.observations || undefined,
                        }),
                      'Incidencia asignada',
                    )
                  }
                >
                  Asignar
                </Button>
              </div>
            </section>
          )}

          <section className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <History className="h-4 w-4 text-brand-600" /> Registro
            </h2>
            <dl className="mt-3 space-y-2 text-xs">
              <Info label="Código" value={incident.code} />
              <Info label="Puntaje de prioridad" value={incident.priorityScore != null ? String(incident.priorityScore) : 'No evaluado'} />
              <Info label="Evaluaciones del motor" value={String(incident.priorityAssessments.length)} />
              <Info label="Última actualización" value={formatDateTime(incident.createdAt)} />
            </dl>
            <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400">
              <CalendarClock className="h-3 w-3" /> La clasificación original nunca se oculta ni se pierde su historial.
            </p>
          </section>
        </div>
      </div>

      <IncidentFormDialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        incident={incident}
        categories={categories.data ?? []}
        onSaved={() => detail.refetch()}
      />
    </div>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="truncate font-medium text-slate-700">{value}</dd>
    </div>
  )
}

function Empty({ text }: { text: string }) {
  return <p className="py-6 text-center text-xs text-slate-400">{text}</p>
}

const factorKeys = [
  'riskToPeople',
  'communityImpact',
  'severity',
  'locationExposure',
  'reportedUrgency',
] as const

const factorLabels: Record<(typeof factorKeys)[number], string> = {
  riskToPeople: 'Riesgo para las personas',
  communityImpact: 'Impacto comunitario',
  severity: 'Gravedad',
  locationExposure: 'Ubicación y exposición',
  reportedUrgency: 'Urgencia reportada',
}

function AssessmentBreakdown({
  assessment,
}: {
  assessment: IncidentDetail['priorityAssessments'][number]
}) {
  return (
    <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50/60 p-2.5">
      <p className="text-[10px] uppercase tracking-wide text-slate-400">
        Evaluación automática · {formatDateTime(assessment.evaluatedAt)} ·
        puntaje {assessment.score}
      </p>
      <ul className="mt-1.5 space-y-1.5">
        {factorKeys.map((key) => {
          const value = assessment.factors[key]
          const weight = assessment.weightsSnapshot[key] ?? 0
          return (
            <li key={key} className="flex items-center gap-2 text-[11px]">
              <span className="w-40 shrink-0 text-slate-500">
                {factorLabels[key]}{' '}
                <span className="text-slate-400">
                  ({Math.round(weight * 100)}%)
                </span>
              </span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                <span
                  className="block h-full rounded-full bg-brand-600"
                  style={{ width: `${value}%` }}
                />
              </span>
              <span className="w-7 text-right font-medium text-slate-600">
                {value}
              </span>
            </li>
          )
        })}
      </ul>
      {assessment.specialRuleTriggered && (
        <p className="mt-1.5 rounded bg-red-50 px-2 py-1 text-[10px] font-medium text-red-700">
          Regla especial aplicada: {assessment.specialRuleTriggered}
        </p>
      )}
    </div>
  )
}
