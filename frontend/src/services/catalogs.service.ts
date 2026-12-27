import { apiClient } from './api-client'
import type {
  ApiEnvelope,
  Category,
  Department,
  IncidentType,
} from '../types'

// ── Categorías ──────────────────────────────────────────────────────────

export interface CategoryInput {
  name: string
  description?: string
  color: string
  icon?: string
}

export async function fetchCategories(
  signal?: AbortSignal,
): Promise<Category[]> {
  const response = await apiClient.get<ApiEnvelope<Category[]>>('/categories', {
    signal,
  })
  return response.data.data
}

export async function createCategory(input: CategoryInput): Promise<Category> {
  const response = await apiClient.post<ApiEnvelope<Category>>(
    '/categories',
    input,
  )
  return response.data.data
}

export async function updateCategory(
  id: string,
  input: Partial<CategoryInput>,
): Promise<Category> {
  const response = await apiClient.patch<ApiEnvelope<Category>>(
    `/categories/${id}`,
    input,
  )
  return response.data.data
}

export async function setCategoryActive(
  id: string,
  active: boolean,
): Promise<Category> {
  const response = await apiClient.patch<ApiEnvelope<Category>>(
    `/categories/${id}/status`,
    { active },
  )
  return response.data.data
}

// ── Dependencias ────────────────────────────────────────────────────────

export interface DepartmentRow extends Department {
  contactName: string | null
  email: string | null
  phone: string | null
  _count: { users: number }
}

export interface DepartmentInput {
  name: string
  description?: string
  contactName?: string
  email?: string
  phone?: string
}

export async function fetchDepartments(
  signal?: AbortSignal,
): Promise<DepartmentRow[]> {
  const response = await apiClient.get<ApiEnvelope<DepartmentRow[]>>(
    '/departments',
    { signal },
  )
  return response.data.data
}

export async function createDepartment(
  input: DepartmentInput,
): Promise<DepartmentRow> {
  const response = await apiClient.post<ApiEnvelope<DepartmentRow>>(
    '/departments',
    input,
  )
  return response.data.data
}

export async function updateDepartment(
  id: string,
  input: Partial<DepartmentInput>,
): Promise<DepartmentRow> {
  const response = await apiClient.patch<ApiEnvelope<DepartmentRow>>(
    `/departments/${id}`,
    input,
  )
  return response.data.data
}

export async function setDepartmentActive(
  id: string,
  active: boolean,
): Promise<DepartmentRow> {
  const response = await apiClient.patch<ApiEnvelope<DepartmentRow>>(
    `/departments/${id}/status`,
    { active },
  )
  return response.data.data
}

export interface Official {
  id: string
  fullName: string
  email: string
}

export async function fetchOfficials(
  departmentId: string,
  signal?: AbortSignal,
): Promise<Official[]> {
  const response = await apiClient.get<ApiEnvelope<Official[]>>(
    `/departments/${departmentId}/officials`,
    { signal },
  )
  return response.data.data
}

// ── Tipos de incidencia ──────────────────────────────────────────────────

export async function fetchIncidentTypes(
  params: { categoryId?: string; active?: boolean } = {},
  signal?: AbortSignal,
): Promise<IncidentType[]> {
  const query = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== ''),
  )
  const response = await apiClient.get<ApiEnvelope<IncidentType[]>>(
    '/incident-types',
    { params: query, signal },
  )
  return response.data.data
}
