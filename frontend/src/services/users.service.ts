import { apiClient } from './api-client'
import type { ApiEnvelope, Role, UserRow } from '../types'

export interface UserInput {
  email: string
  password?: string
  fullName: string
  phone?: string
  roleId: string
  departmentId?: string
  barrioId?: string
  presidentId?: string
}

export async function fetchUsers(
  params: { search?: string; roleId?: string; departmentId?: string; active?: boolean } = {},
  signal?: AbortSignal,
): Promise<UserRow[]> {
  const query = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== ''),
  )
  const response = await apiClient.get<ApiEnvelope<UserRow[]>>('/users', {
    params: query,
    signal,
  })
  return response.data.data
}

export async function createUser(input: UserInput): Promise<UserRow> {
  const response = await apiClient.post<ApiEnvelope<UserRow>>('/users', input)
  return response.data.data
}

export async function updateUser(
  id: string,
  input: Partial<UserInput>,
): Promise<UserRow> {
  const response = await apiClient.patch<ApiEnvelope<UserRow>>(
    `/users/${id}`,
    input,
  )
  return response.data.data
}

export async function setUserActive(
  id: string,
  active: boolean,
): Promise<UserRow> {
  const response = await apiClient.patch<ApiEnvelope<UserRow>>(
    `/users/${id}/status`,
    { active },
  )
  return response.data.data
}

export async function fetchRoles(signal?: AbortSignal): Promise<Role[]> {
  const response = await apiClient.get<ApiEnvelope<Role[]>>('/roles', {
    signal,
  })
  return response.data.data
}
