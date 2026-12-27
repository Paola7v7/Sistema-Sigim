import { apiClient } from './api-client'
import type { ApiEnvelope, President, PresidentAssignment } from '../types'

export interface PresidentInput {
  fullName: string
  documentId?: string
  email?: string
  phone?: string
}

export interface PresidentAssignmentInput {
  presidentId: string
  barrioId: string
  startedAt: string
  endedAt?: string
  observations?: string
}

export async function fetchPresidents(
  params: { active?: boolean } = {},
  signal?: AbortSignal,
): Promise<President[]> {
  const query = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && String(value) !== ''),
  )
  const response = await apiClient.get<ApiEnvelope<President[]>>('/presidents', {
    params: query,
    signal,
  })
  return response.data.data
}

export async function fetchPresident(
  id: string,
  signal?: AbortSignal,
): Promise<President> {
  const response = await apiClient.get<ApiEnvelope<President>>(`/presidents/${id}`, {
    signal,
  })
  return response.data.data
}

export async function createPresident(
  input: PresidentInput,
): Promise<President> {
  const response = await apiClient.post<ApiEnvelope<President>>('/presidents', input)
  return response.data.data
}

export async function updatePresident(
  id: string,
  input: Partial<PresidentInput> & { active?: boolean },
): Promise<President> {
  const response = await apiClient.patch<ApiEnvelope<President>>(
    `/presidents/${id}`,
    input,
  )
  return response.data.data
}

export async function createPresidentAssignment(
  input: PresidentAssignmentInput,
): Promise<PresidentAssignment> {
  const response = await apiClient.post<ApiEnvelope<PresidentAssignment>>(
    '/presidents/assignments',
    input,
  )
  return response.data.data
}

export async function endPresidentAssignment(
  assignmentId: string,
): Promise<PresidentAssignment> {
  const response = await apiClient.patch<ApiEnvelope<PresidentAssignment>>(
    `/presidents/assignments/${assignmentId}/end`,
    {},
  )
  return response.data.data
}

export async function fetchActivePresidentForBarrio(
  barrioId: string,
  signal?: AbortSignal,
): Promise<President | null> {
  const response = await apiClient.get<ApiEnvelope<President | null>>(
    `/presidents/barrio/${barrioId}/active`,
    { signal },
  )
  return response.data.data
}

export async function fetchPresidentAssignmentsForBarrio(
  barrioId: string,
  signal?: AbortSignal,
): Promise<PresidentAssignment[]> {
  const response = await apiClient.get<ApiEnvelope<PresidentAssignment[]>>(
    `/presidents/barrio/${barrioId}/assignments`,
    { signal },
  )
  return response.data.data
}
