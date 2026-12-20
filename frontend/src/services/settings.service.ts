import { apiClient } from './api-client'
import type { ApiEnvelope } from '../types'

export interface SystemSetting {
  id: string
  key: string
  value: unknown
  description: string | null
  updatedAt: string
}

export interface PermissionInfo {
  code: string
  description: string | null
}

export interface RolePermissionsResult {
  id: string
  name: string
  permissions: string[]
}

export async function fetchSettings(
  signal?: AbortSignal,
): Promise<SystemSetting[]> {
  const response = await apiClient.get<ApiEnvelope<SystemSetting[]>>(
    '/settings',
    { signal },
  )
  return response.data.data
}

export async function updateSetting(
  key: string,
  value: unknown,
): Promise<SystemSetting> {
  const response = await apiClient.patch<ApiEnvelope<SystemSetting>>(
    `/settings/${encodeURIComponent(key)}`,
    { value },
  )
  return response.data.data
}

export async function fetchPermissions(
  signal?: AbortSignal,
): Promise<PermissionInfo[]> {
  const response = await apiClient.get<ApiEnvelope<PermissionInfo[]>>(
    '/permissions',
    { signal },
  )
  return response.data.data
}

export async function updateRolePermissions(
  roleId: string,
  permissions: string[],
): Promise<RolePermissionsResult> {
  const response = await apiClient.patch<ApiEnvelope<RolePermissionsResult>>(
    `/roles/${roleId}/permissions`,
    { permissions },
  )
  return response.data.data
}
