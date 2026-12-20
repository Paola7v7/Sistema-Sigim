import { apiClient } from './api-client'
import type { ApiEnvelope, IncidentStatus, Priority } from '../types'

export interface CitizenReportResult {
  trackingCode: string
  incidentCode: string
  createdAt: string
  status: string
  preliminaryPriority?: Priority
  emergencyWarning?: string | null
}

export interface MyBarrioReport {
  id: string
  trackingCode: string
  title: string
  address: string | null
  status: string
  preliminaryPriority: Priority | null
  createdAt: string
  category: { name: string; color: string }
  incident: {
    code: string
    status: IncidentStatus
    validatedPriority: Priority | null
    department: { name: string } | null
    resolvedAt: string | null
  } | null
}

export interface MyBarrioReports {
  barrio: { id: string; name: string }
  reports: MyBarrioReport[]
}

export async function submitPresidentialReport(
  formData: FormData,
): Promise<CitizenReportResult> {
  const response = await apiClient.post<ApiEnvelope<CitizenReportResult>>(
    '/citizen-reports',
    formData,
  )
  return response.data.data
}

export async function fetchMyBarrioReports(
  signal?: AbortSignal,
): Promise<MyBarrioReports> {
  const response = await apiClient.get<ApiEnvelope<MyBarrioReports>>(
    '/citizen-reports/mine',
    { signal },
  )
  return response.data.data
}

export async function reverseGeocode(
  latitude: number,
  longitude: number,
): Promise<string | null> {
  const response = await apiClient.get<ApiEnvelope<{ address: string | null }>>(
    '/geocoding/reverse',
    { params: { lat: latitude, lng: longitude } },
  )
  return response.data.data.address
}
