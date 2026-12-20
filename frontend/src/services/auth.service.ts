import { apiClient } from './api-client'
import type { ApiEnvelope } from '../types'
import type { StoredUser } from '../lib/auth-storage'

export interface LoginResponse {
  accessToken: string
  user: StoredUser
}

export async function login(
  email: string,
  password: string,
): Promise<LoginResponse> {
  const response = await apiClient.post<ApiEnvelope<LoginResponse>>(
    '/auth/login',
    { email, password },
  )
  return response.data.data
}

export interface Profile {
  id: string
  email: string
  fullName: string
  role: string
  department: string | null
  permissions: string[]
}

export async function fetchProfile(): Promise<Profile> {
  const response = await apiClient.get<ApiEnvelope<Profile>>('/auth/profile')
  return response.data.data
}
