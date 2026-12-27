import type { IncidentStatus, Priority } from '../types'

export const priorityMeta: Record<
  Priority,
  { label: string; color: string; badgeClass: string }
> = {
  P1: {
    label: 'P1 · Crítica',
    color: '#dc2626',
    badgeClass: 'bg-red-100 text-red-700 border-red-200',
  },
  P2: {
    label: 'P2 · Alta',
    color: '#ea580c',
    badgeClass: 'bg-orange-100 text-orange-700 border-orange-200',
  },
  P3: {
    label: 'P3 · Media',
    color: '#d97706',
    badgeClass: 'bg-amber-100 text-amber-700 border-amber-200',
  },
  P4: {
    label: 'P4 · Baja',
    color: '#059669',
    badgeClass: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  },
}

export const statusMeta: Record<
  IncidentStatus,
  { label: string; badgeClass: string }
> = {
  EN_VERIFICACION: { label: 'En verificación', badgeClass: 'bg-blue-100 text-blue-700 border-blue-200' },
  EN_ATENCION: { label: 'En atención', badgeClass: 'bg-amber-100 text-amber-800 border-amber-200' },
  SOLUCIONADA: { label: 'Solucionada', badgeClass: 'bg-teal-100 text-teal-700 border-teal-200' },
  REQUIERE_NUEVA_VERIFICACION: { label: 'Requiere nueva verificación', badgeClass: 'bg-orange-100 text-orange-700 border-orange-200' },
  CERRADA: { label: 'Cerrada', badgeClass: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  RECHAZADA: { label: 'Rechazada', badgeClass: 'bg-rose-100 text-rose-700 border-rose-200' },
}

export const incidentActionLabels: Record<string, string> = {
  CREAR: 'Registro de incidencia',
  ASIGNACION_TECNICO: 'Asignación de técnico',
  ASIGNACION: 'Asignación de técnico',
  VALIDACION_TECNICA_APROBADA: 'Validación técnica aprobada',
  VALIDACION_TECNICA_RECHAZADA: 'Validación técnica rechazada',
  SOLUCION_REGISTRADA: 'Registro de solución',
  SOLUCION_APROBADA_CIERRE: 'Aprobación de solución y cierre',
  NUEVA_VERIFICACION_SOLICITADA: 'Solicitud de nueva verificación',
  REANUDA_ATENCION: 'Reanudación de atención',
  INCIDENCIA_RECHAZADA: 'Incidencia rechazada',
  CIERRE: 'Cierre de incidencia',
  REAPERTURA: 'Reapertura de incidencia',
  CAMBIO_ESTADO: 'Cambio de estado',
  VERIFICACION_ENVIADA: 'Envío de verificación',
  VERIFICACION_APROBAR: 'Aprobación de verificación',
  VERIFICACION_RECHAZAR: 'Rechazo de verificación',
  VERIFICACION_REQUIERE_NUEVA_VERIFICACION: 'Solicitud de nueva verificación',
  PRIORIDAD_MODIFICADA: 'Actualización de prioridad',
  PRIORIDAD_APROBADA: 'Validación de prioridad',
  PRIORIDAD_RECALCULADA: 'Recalculo de prioridad',
  ACTUALIZAR: 'Actualización de datos',
}

export function formatAuditAction(action: string) {
  return incidentActionLabels[action] ?? action.replaceAll('_', ' ').toLowerCase().replace(/^w/, (c) => c.toUpperCase())
}

export function formatAuditDescription(action: string, changes: Record<string, unknown> | null | undefined) {
  const c = (changes ?? {}) as Record<string, unknown>
  switch (action) {
    case 'CAMBIO_ESTADO':
      return `La incidencia pasó de ${String(c.from ?? 'estado inicial')} a ${String(c.to ?? '')}.${c.observation ? ` Observación: ${String(c.observation)}` : ''}`
    case 'ASIGNACION_TECNICO':
    case 'ASIGNACION': {
      const assignees = Array.isArray(c.assignees) ? c.assignees.map((a: any) => a?.name).filter(Boolean).join(', ') : ''
      return `Se asignó la incidencia${assignees ? ` a ${assignees}` : ''}.${c.observations ? ` Observación: ${String(c.observations)}` : ''}`
    }
    case 'VALIDACION_TECNICA_APROBADA':
      return `El técnico validó la incidencia y pasó a atención.${c.observation ? ` Observación: ${String(c.observation)}` : ''}`
    case 'VALIDACION_TECNICA_RECHAZADA':
      return `El técnico rechazó la incidencia en validación.${c.observation ? ` Motivo: ${String(c.observation)}` : ''}`
    case 'SOLUCION_REGISTRADA':
      return `El técnico registró el resultado de la intervención.${c.observations ? ` Observación: ${String(c.observations)}` : ''}`
    case 'SOLUCION_APROBADA_CIERRE':
      return `El encargado aprobó la solución y cerró la incidencia.${c.observations ? ` Observación: ${String(c.observations)}` : ''}`
    case 'NUEVA_VERIFICACION_SOLICITADA':
      return `Se solicitó una nueva verificación.${c.observations ? ` Motivo: ${String(c.observations)}` : ''}`
    case 'REANUDA_ATENCION':
      return 'El técnico retomó la atención de la incidencia.'
    case 'INCIDENCIA_RECHAZADA':
      return `La incidencia fue rechazada.${c.observations ? ` Motivo: ${String(c.observations)}` : ''}`
    case 'CIERRE':
      return `La incidencia fue cerrada.${c.observation ? ` Observación: ${String(c.observation)}` : ''}`
    case 'REAPERTURA':
      return `La incidencia fue reabierta.${c.observation ? ` Observación: ${String(c.observation)}` : ''}`
    case 'PRIORIDAD_APROBADA':
    case 'PRIORIDAD_MODIFICADA':
      return `La prioridad fue ${action === 'PRIORIDAD_MODIFICADA' ? 'modificada' : 'validada'}${c.validated ? ` a ${String(c.validated)}` : ''}.${c.notes ? ` Nota: ${String(c.notes)}` : ''}`
    case 'VERIFICACION_ENVIADA':
      return `Se envió el resultado de verificación/atención.${c.observations ? ` Observación: ${String(c.observations)}` : ''}`
    case 'VERIFICACION_APROBAR':
      return 'Se aprobó la verificación presentada por el técnico.'
    case 'VERIFICACION_RECHAZAR':
      return `Se rechazó la verificación.${c.observations ? ` Motivo: ${String(c.observations)}` : ''}`
    case 'VERIFICACION_REQUIERE_NUEVA_VERIFICACION':
      return `Se solicitó una nueva verificación.${c.observations ? ` Motivo: ${String(c.observations)}` : ''}`
    default:
      return c.observation ? String(c.observation) : c.observations ? String(c.observations) : 'Acción registrada en auditoría.'
  }
}
