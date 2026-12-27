import { apiClient } from './api-client'
import type {
  ApiEnvelope,
  IncidentDetail,
  IncidentListParams,
  IncidentListResponse,
  MapMarker,
  Priority,
} from '../types'

export interface CreateIncidentInput {
  title: string
  description: string
  categoryId: string
  incidentTypeId?: string
  latitude: number
  longitude: number
  address?: string
}

export async function fetchIncidents(
  params: IncidentListParams,
  signal?: AbortSignal,
): Promise<IncidentListResponse> {
  const query = Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== '',
    ),
  )
  const response = await apiClient.get<IncidentListResponse>('/incidents', {
    params: query,
    signal,
  })
  return response.data
}

export async function fetchIncident(
  id: string,
  signal?: AbortSignal,
): Promise<IncidentDetail> {
  const response = await apiClient.get<ApiEnvelope<IncidentDetail>>(
    `/incidents/${id}`,
    { signal },
  )
  return response.data.data
}

export async function fetchIncidentMapMarkers(
  params: IncidentListParams,
  signal?: AbortSignal,
): Promise<MapMarker[]> {
  const query = Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== '',
    ),
  )
  const response = await apiClient.get<ApiEnvelope<MapMarker[]>>(
    '/incidents/map',
    { params: query, signal },
  )
  return response.data.data
}

export async function createIncident(
  input: CreateIncidentInput,
): Promise<{ id: string; code: string }> {
  const response = await apiClient.post<ApiEnvelope<{ id: string; code: string }>>(
    '/incidents',
    input,
  )
  return response.data.data
}

export async function updateIncident(
  id: string,
  input: Partial<CreateIncidentInput>,
): Promise<unknown> {
  const response = await apiClient.patch(`/incidents/${id}`, input)
  return response.data
}

export async function submitTechnicalValidation(
  id: string,
  input: { isValid: boolean; observation?: string },
): Promise<unknown> {
  const response = await apiClient.post(`/incidents/${id}/technical-validation`, input)
  return response.data
}

export async function validateIncidentPriority(
  id: string,
  input: { decision: 'APROBAR' | 'MODIFICAR'; priority?: Priority; notes?: string },
): Promise<IncidentDetail> {
  const response = await apiClient.patch<ApiEnvelope<IncidentDetail>>(
    `/incidents/${id}/priority`,
    input,
  )
  return response.data.data
}

export async function assignIncident(
  id: string,
  input: { departmentId: string; assigneeIds?: string[]; assigneeId?: string; observations?: string },
): Promise<unknown> {
  const response = await apiClient.patch(`/incidents/${id}/assignment`, input)
  return response.data
}

export async function assessIncidentPriority(id: string): Promise<unknown> {
  const response = await apiClient.post(`/incidents/${id}/assess-priority`)
  return response.data
}

export async function reviewAssignmentVerification(
  incidentId: string,
  assignmentId: string,
  input: { decision: 'APROBAR' | 'RECHAZAR' | 'REQUIERE_NUEVA_VERIFICACION'; observations?: string },
): Promise<unknown> {
  const response = await apiClient.patch(
    `/incidents/${incidentId}/assignments/${assignmentId}/review`,
    input,
  )
  return response.data
}

export async function closeIncident(
  id: string,
  input: { observation: string },
): Promise<unknown> {
  const response = await apiClient.post(`/incidents/${id}/close`, input)
  return response.data
}

export async function reopenIncident(
  id: string,
  input: { observation: string },
): Promise<unknown> {
  const response = await apiClient.post(`/incidents/${id}/reopen`, input)
  return response.data
}
