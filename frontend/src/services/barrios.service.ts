import { apiClient } from './api-client'
import type { ApiEnvelope, Barrio } from '../types'

export interface BarrioInput {
  name: string
}

export async function fetchBarrios(
  signal?: AbortSignal,
  active?: boolean,
): Promise<Barrio[]> {
  const response = await apiClient.get<ApiEnvelope<Barrio[]>>('/barrios', {
    params: active === undefined ? {} : { active },
    signal,
  })
  return response.data.data
}

export async function createBarrio(input: BarrioInput): Promise<Barrio> {
  const response = await apiClient.post<ApiEnvelope<Barrio>>('/barrios', input)
  return response.data.data
}

export async function updateBarrio(
  id: string,
  input: Partial<BarrioInput>,
): Promise<Barrio> {
  const response = await apiClient.patch<ApiEnvelope<Barrio>>(
    `/barrios/${id}`,
    input,
  )
  return response.data.data
}

export async function setBarrioActive(
  id: string,
  active: boolean,
): Promise<Barrio> {
  const response = await apiClient.patch<ApiEnvelope<Barrio>>(
    `/barrios/${id}/status`,
    { active },
  )
  return response.data.data
}
