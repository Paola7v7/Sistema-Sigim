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
  PENDIENTE: {
    label: 'Pendiente',
    badgeClass: 'bg-amber-100 text-amber-700 border-amber-200',
  },
  EN_PROCESO: {
    label: 'En proceso',
    badgeClass: 'bg-blue-100 text-blue-700 border-blue-200',
  },
  ATENDIDA: {
    label: 'Atendida',
    badgeClass: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  },
  RECHAZADA: {
    label: 'Rechazada',
    badgeClass: 'bg-slate-200 text-slate-600 border-slate-300',
  },
}
