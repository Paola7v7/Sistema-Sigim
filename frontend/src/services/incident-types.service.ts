import { apiClient } from './api-client'
import type { ApiEnvelope, IncidentType } from '../types'

export interface IncidentTypeInput {
  name: string
  categoryId: string
  description?: string
}

export async function fetchIncidentTypes(
  params: { categoryId?: string; active?: boolean } = {},
  signal?: AbortSignal,
): Promise<IncidentType[]> {
  const query = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== ''),
  )
  const response = await apiClient.get<ApiEnvelope<IncidentType[]>>('/incident-types', {
    params: query,
    signal,
  })
  return response.data.data
}

export async function fetchIncidentType(
  id: string,
  signal?: AbortSignal,
): Promise<IncidentType> {
  const response = await apiClient.get<ApiEnvelope<IncidentType>>(`/incident-types/${id}`, {
    signal,
  })
  return response.data.data
}

export async function createIncidentType(
  input: IncidentTypeInput,
): Promise<IncidentType> {
  const response = await apiClient.post<ApiEnvelope<IncidentType>>(
    '/incident-types',
    input,
  )
  return response.data.data
}

export async function updateIncidentType(
  id: string,
  input: Partial<IncidentTypeInput>,
): Promise<IncidentType> {
  const response = await apiClient.patch<ApiEnvelope<IncidentType>>(
    `/incident-types/${id}`,
    input,
  )
  return response.data.data
}

export async function setIncidentTypeActive(
  id: string,
  active: boolean,
): Promise<IncidentType> {
  const response = await apiClient.patch<ApiEnvelope<IncidentType>>(
    `/incident-types/${id}/status`,
    { active },
  )
  return response.data.data
}
