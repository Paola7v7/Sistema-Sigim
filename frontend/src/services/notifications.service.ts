import { apiClient } from './api-client'
import type {
  ApiEnvelope,
  AppNotification,
  NotificationListResponse,
} from '../types'

export interface NotificationListParams {
  page?: number
  pageSize?: number
  onlyUnread?: boolean
}

export async function fetchNotifications(
  params: NotificationListParams = {},
  signal?: AbortSignal,
): Promise<NotificationListResponse> {
  const response = await apiClient.get<NotificationListResponse>(
    '/notifications',
    {
      params: {
        page: params.page,
        pageSize: params.pageSize,
        onlyUnread: params.onlyUnread ? 'true' : undefined,
      },
      signal,
    },
  )
  return response.data
}

export async function markNotificationRead(
  id: string,
): Promise<AppNotification> {
  const response = await apiClient.patch<ApiEnvelope<AppNotification>>(
    `/notifications/${id}/read`,
  )
  return response.data.data
}

export async function markAllNotificationsRead(): Promise<{ updated: number }> {
  const response = await apiClient.patch<ApiEnvelope<{ updated: number }>>(
    '/notifications/read-all',
  )
  return response.data.data
}
