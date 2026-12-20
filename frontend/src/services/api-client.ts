import axios from 'axios'
import { authStorage } from '../lib/auth-storage'

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api/v1',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

apiClient.interceptors.request.use((config) => {
  const token = authStorage.getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  if (config.data instanceof FormData) {
    config.headers.delete('Content-Type')
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      !error.config?.url?.includes('/auth/login')
    ) {
      authStorage.clear()
      if (!window.location.pathname.startsWith('/login')) {
        window.location.assign('/login')
      }
    }
    return Promise.reject(error)
  },
)

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.code === 'ECONNABORTED') {
      return 'La solicitud tardó demasiado. Verifique su conexión e intente nuevamente.'
    }
    if (!error.response) {
      return 'No se pudo conectar con el servidor. Verifique que la API esté en ejecución.'
    }
    const message = (error.response.data as { message?: string | string[] })
      ?.message
    if (Array.isArray(message)) return message.join('. ')
    if (typeof message === 'string') return message
    return `Error ${error.response.status} del servidor.`
  }
  return 'Ocurrió un error inesperado.'
}
