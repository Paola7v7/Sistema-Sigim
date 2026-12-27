export type Priority = 'P1' | 'P2' | 'P3' | 'P4'

export type IncidentStatus =
  | 'EN_VERIFICACION'
  | 'EN_ATENCION'
  | 'SOLUCIONADA'
  | 'REQUIERE_NUEVA_VERIFICACION'
  | 'CERRADA'
  | 'RECHAZADA'

export interface CategoryRef {
  id: string
  name: string
  color: string
}

export interface Incident {
  id: string
  code: string
  title: string
  category: CategoryRef
  location: string
  priority: Priority
  status: IncidentStatus
  createdAt: string
}

export interface MonthlyPoint {
  month: string
  label: string
  count: number
  previousCount: number
}

export interface CategorySlice {
  id: string
  name: string
  color: string
  count: number
}

export interface DashboardSummary {
  total: number
  pending: number
  inProgress: number
  attended: number
  byPriority: Record<Priority, number>
  monthly: MonthlyPoint[]
  byCategory: CategorySlice[]
  recentIncidents: Incident[]
}

export interface DashboardFilters {
  from?: string
  to?: string
  categoryId?: string
  status?: IncidentStatus
  departmentId?: string
}

export interface Category {
  id: string
  name: string
  description?: string | null
  color: string
  icon?: string | null
  active: boolean
}

export interface IncidentType {
  id: string
  name: string
  description?: string | null
  categoryId: string
  category: { id: string; name: string }
  active: boolean
}

export interface Department {
  id: string
  name: string
  active: boolean
}

export interface Barrio {
  id: string
  name: string
  active: boolean
  president?: UserBrief | null
  activePresident?: President | null
}

export interface President {
  id: string
  fullName: string
  documentId: string | null
  email: string | null
  phone: string | null
  active: boolean
  createdAt: string
  updatedAt: string
}

export interface PresidentAssignment {
  id: string
  presidentId: string
  barrioId: string
  startedAt: string
  endedAt: string | null
  isActive: boolean
  president: President
  barrio: { id: string; name: string }
}

export interface UserRow {
  id: string
  email: string
  fullName: string
  phone: string | null
  avatarUrl: string | null
  active: boolean
  lastLoginAt: string | null
  createdAt: string
  role: { id: string; name: string }
  department: { id: string; name: string } | null
  barrio: { id: string; name: string } | null
  president: { id: string; fullName: string; email: string; active: boolean } | null
}

export interface ApiEnvelope<T> {
  data: T
  meta?: Record<string, unknown>
}

export interface ApiErrorEnvelope {
  statusCode: number
  message: string | string[]
  error?: string
}

// ── Fase 2 · Administración ──────────────────────────────────────────────

export interface PaginationMeta {
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface Role {
  id: string
  name: string
  description: string | null
  usersCount: number
  permissions: string[]
}

export interface UserRow {
  id: string
  email: string
  fullName: string
  phone: string | null
  avatarUrl: string | null
  active: boolean
  lastLoginAt: string | null
  createdAt: string
  role: { id: string; name: string }
  department: { id: string; name: string } | null
  barrio: { id: string; name: string } | null
}

export type PriorityValidationStatus = 'PENDIENTE' | 'APROBADA' | 'MODIFICADA'

export interface IncidentRow {
  id: string
  code: string
  title: string
  status: IncidentStatus
  source: 'CIUDADANO' | 'FUNCIONARIO'
  suggestedPriority: Priority | null
  validatedPriority: Priority | null
  priorityValidationStatus: PriorityValidationStatus
  address: string | null
  latitude: number
  longitude: number
  createdAt: string
  assignedAt: string | null
  resolvedAt: string | null
  category: CategoryRef
  incidentType: { id: string; name: string } | null
  department: { id: string; name: string } | null
  assignee: { id: string; fullName: string } | null
}

export interface IncidentListResponse {
  data: IncidentRow[]
  meta: PaginationMeta
}

export interface UserBrief {
  id: string
  fullName: string
  email: string
}

export interface AssignmentEntry {
  id: string
  active: boolean
  status?: string
  observations: string | null
  assignedAt: string
  verificationExists?: boolean | null
  verificationNotes?: string | null
  resolutionStatus?: 'RESUELTA' | 'NO_RESUELTA' | 'SOLO_VERIFICADA' | null
  submittedAt?: string | null
  reviewedAt?: string | null
  reviewNotes?: string | null
  department: { id: string; name: string }
  assignee: { id: string; fullName: string; email?: string } | null
  assignedBy: { id: string; fullName: string }
  reviewedBy?: { id: string; fullName: string } | null
}

export interface StatusHistoryEntry {
  id: string
  fromStatus: IncidentStatus | null
  toStatus: IncidentStatus
  observation: string | null
  changedAt: string
  changedBy: { id: string; fullName: string } | null
}

export interface HistoryEntry {
  id: string
  action: string
  changes: unknown
  createdAt: string
  actor: { id: string; fullName: string } | null
}

export interface IncidentDetail extends Omit<IncidentRow, 'department' | 'assignee' | 'incidentType'> {
  description: string
  incidentType: { id: string; name: string } | null
  priorityScore: number | null
  priorityValidationNotes: string | null
  validatedAt: string | null
  validatedBy: UserBrief | null
  registeredBy: UserBrief | null
  closedAt?: string | null
  closedBy?: UserBrief | null
  originReport: { id: string; trackingCode: string; createdAt: string; barrio?: { id: string; name: string } | null } | null
  department: { id: string; name: string } | null
  assignee: UserBrief | null
  assignments: AssignmentEntry[]
  statusHistory: StatusHistoryEntry[]
  history: HistoryEntry[]
  evidence: Array<{
    id: string
    originalName: string
    mimeType: string
    sizeBytes: number
    createdAt: string
  }>
  priorityAssessments: Array<{
    id: string
    score: number
    suggestedPriority: Priority
    specialRuleTriggered: string | null
    evaluatedAt: string
    factors: {
      riskToPeople: number
      communityImpact: number
      severity: number
      locationExposure: number
      reportedUrgency: number
      matchedRules: string[]
      categoryProfile: string
    }
    weightsSnapshot: Record<string, number>
  }>
}

export interface IncidentListParams {
  search?: string
  status?: IncidentStatus
  priority?: Priority
  validationStatus?: PriorityValidationStatus
  categoryId?: string
  departmentId?: string
  from?: string
  to?: string
  page?: number
  pageSize?: number
}

// ── Fase 5 · Mapas, notificaciones y seguimiento ────────────────────────

export interface MapMarker {
  id: string
  code: string
  title: string
  status: IncidentStatus
  suggestedPriority: Priority | null
  validatedPriority: Priority | null
  address: string | null
  latitude: number
  longitude: number
  createdAt: string
  category: { name: string; color: string }
  department: { name: string } | null
}

export type NotificationType =
  | 'NUEVO_REPORTE_CIUDADANO'
  | 'INCIDENCIA_CRITICA'
  | 'PENDIENTE_VALIDACION'
  | 'PRIORIDAD_MODIFICADA'
  | 'NUEVA_ASIGNACION'
  | 'CAMBIO_ESTADO'
  | 'INCIDENCIA_ATENDIDA'
  | 'VERIFICACION_ENVIADA'
  | 'VERIFICACION_APROBADA'
  | 'VERIFICACION_RECHAZADA'
  | 'NUEVA_VERIFICACION_SOLICITADA'
  | 'INCIDENCIA_CERRADA'

export interface AppNotification {
  id: string
  type: NotificationType
  title: string
  message: string
  incidentId: string | null
  readAt: string | null
  createdAt: string
}

export interface NotificationListResponse {
  data: AppNotification[]
  meta: {
    total: number
    unreadCount: number
    page: number
    pageSize: number
  }
}
