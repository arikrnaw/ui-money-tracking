import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { useAuthStore } from '@/stores/auth.store'
import { useUIStore } from '@/stores/ui.store'

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:9081/api/v1').replace(/\/+$/, '')
const BASE_URL = API_BASE_URL

export function resolveMediaUrl(url?: string | null): string {
  if (!url || typeof url !== 'string') return ''
  const trimmed = url.trim()
  if (!trimmed) return ''
  if (trimmed.startsWith('/media/')) {
    return `${API_BASE_URL}${trimmed}`
  }
  return trimmed
}

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const { accessToken, activeHouseholdId } = useAuthStore.getState()
  const locale = useUIStore.getState().locale
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  if (activeHouseholdId) {
    config.headers['X-Household-Id'] = activeHouseholdId
  }
  config.headers['Accept-Language'] = locale || 'id'
  return config
})

let refreshPromise: Promise<string | null> | null = null

const refreshAccessToken = async (): Promise<string | null> => {
  const { refreshToken, setAccessToken, clearSession } = useAuthStore.getState()
  if (!refreshToken) {
    clearSession()
    return null
  }
  try {
    const res = await axios.post(`${BASE_URL}/auth/refresh`, { refresh_token: refreshToken })
    const data = res.data?.data
    if (data?.access_token) {
      setAccessToken(data.access_token, data.refresh_token)
      return data.access_token
    }
    clearSession()
    return null
  } catch {
    clearSession()
    return null
  }
}

apiClient.interceptors.response.use(
  (res) => res,
  async (err: AxiosError<{ error?: { code?: string; message?: string } }>) => {
    const original = err.config as InternalAxiosRequestConfig & { _retry?: boolean }
    const status = err.response?.status
    const isAuthRoute =
      original?.url?.includes('/auth/login') ||
      original?.url?.includes('/auth/register') ||
      original?.url?.includes('/auth/refresh') ||
      original?.url?.includes('/auth/oauth/exchange')

    if (status === 401 && original && !original._retry && !isAuthRoute) {
      original._retry = true
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null
        })
      }
      const newToken = await refreshPromise
      if (newToken) {
        original.headers.Authorization = `Bearer ${newToken}`
        return apiClient(original)
      }
    }
    return Promise.reject(err)
  },
)

export function getErrorMessage(err: unknown, fallback = 'Terjadi kesalahan.') {
  if (axios.isAxiosError(err)) {
    const details = err.response?.data?.error?.details
    if (Array.isArray(details) && details.length > 0 && details[0]?.message) {
      return `${err.response?.data?.error?.message || ''} (${details[0].message})`.trim()
    }
    const msg = err.response?.data?.error?.message
    if (msg) return msg
    if (err.code === 'ERR_NETWORK') {
      return `Tidak bisa terhubung ke api-money-tracking (${BASE_URL}). Pastikan backend berjalan.`
    }
  }
  if (err instanceof Error) return err.message
  return fallback
}
