import axios, {
  AxiosError,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios'
import { authStorage } from '../services/authStorage'
import { API_BASE_URL } from '../config/env'
import { emitGlobalHttpErrorToast } from '../utils/toastDedupe'
import {
  extractApiErrorInfo,
  saveLastErrorContext,
} from '../utils/errorContext'

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 12000,
})

type RetryableConfig = InternalAxiosRequestConfig & {
  _retry?: boolean
  _networkRetry?: boolean
  skipAuthRedirect403?: boolean
  skipGlobalToast?: boolean
}

// Các endpoint này tự xử lý 401/403 của chính chúng:
// - login 401/403 = sai tài khoản/mật khẩu hoặc tài khoản bị khóa/ngưng hoạt động (không được redirect / refresh)
// - refresh 401 = hết đường sống (không được refresh lại -> tránh vòng lặp)
// - logout = kết thúc phiên idempotent (không được refresh lại)
// Các endpoint public không cần gắn Bearer token cũ và không tự động gọi /auth/refresh khi nhận 401/403
const PUBLIC_NO_BEARER_ENDPOINTS = [
  '/auth/login',
  '/auth/register',
  '/auth/check-availability',
  '/auth/public-config',
  '/auth/verify-email',
  '/auth/resend-verification',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/refresh',
]

const AUTH_ENDPOINTS = [
  ...PUBLIC_NO_BEARER_ENDPOINTS,
  '/auth/logout',
]

const isPublicNoBearerEndpoint = (url?: string): boolean =>
  !!url && PUBLIC_NO_BEARER_ENDPOINTS.some((path) => url.includes(path))

const isAuthEndpoint = (url?: string): boolean =>
  !!url && AUTH_ENDPOINTS.some((path) => url.includes(path))

/** Xóa toàn bộ dữ liệu đăng nhập và đưa người dùng về trang login. */
const forceLogout = () => {
  authStorage.clearAuth()

  if (window.location.pathname !== '/login') {
    window.location.replace('/login')
  }
}

let isRefreshing = false
let failedQueue: Array<{
  resolve: (token: string) => void
  reject: (reason?: unknown) => void
}> = []

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((promise) => {
    if (error || !token) promise.reject(error)
    else promise.resolve(token)
  })
  failedQueue = []
}

// ------------------------------------------------------------
// Request interceptor
// ------------------------------------------------------------
axiosClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const accessToken = authStorage.getAccessToken()

    if (accessToken && !isPublicNoBearerEndpoint(config.url)) {
      config.headers.Authorization = `Bearer ${accessToken}`
    }

    if (config.data instanceof FormData) {
      // Không ép JSON, để trình duyệt tự đặt multipart boundary.
      config.headers.delete('Content-Type')
    } else if (!config.headers.get('Content-Type')) {
      config.headers.set('Content-Type', 'application/json')
    }

    return config
  },
  (error) => Promise.reject(error),
)

// ------------------------------------------------------------
// Response interceptor
// ------------------------------------------------------------
axiosClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableConfig | undefined

    if (!originalRequest) return Promise.reject(error)

    // Bỏ qua request đã chủ động hủy (AbortController / unmount)
    if (axios.isCancel(error) || error.code === 'ERR_CANCELED') {
      return Promise.reject(error)
    }

    // Chuẩn hóa thông tin lỗi chính xác từ Backend / HTTP cho mọi caller
    const apiErrorInfo = extractApiErrorInfo(error)
    ;(error as any).apiError = apiErrorInfo
    if (apiErrorInfo.message) {
      error.message = apiErrorInfo.message
      if (
        error.response?.data &&
        typeof error.response.data === 'object'
      ) {
        ;(error.response.data as any).message = apiErrorInfo.message
      }
    }

    const status = error.response?.status
    const method = (originalRequest.method || 'GET').toUpperCase()

    // 409 Conflict: Xung đột cập nhật đồng thời hoặc trùng dữ liệu đăng ký
    if (status === 409) {
    if (isAuthEndpoint(originalRequest.url)) {
      return Promise.reject(error)
    }
    if (!originalRequest.skipGlobalToast) {
      emitGlobalHttpErrorToast(apiErrorInfo.message, 'concurrency-conflict')
      ;(error as any)._toastShown = true
    }
    window.dispatchEvent(new CustomEvent('app:concurrency-conflict'))
    return Promise.reject(error)
  }

    // 429 Too Many Requests: Vượt giới hạn Rate Limiting
    if (status === 429) {
      emitGlobalHttpErrorToast(apiErrorInfo.message, 'rate-limit-exceeded')
      ;(error as any)._toastShown = true
      return Promise.reject(error)
    }

    // 403 Forbidden: đã đăng nhập nhưng không đủ quyền.
    // - Với GET (tải trang không đủ quyền): lưu lý do chính xác rồi chuyển sang /403 để hiển thị rõ nguyên nhân + nút về Dashboard.
    // - Với POST/PUT/PATCH/DELETE (thao tác không đủ quyền): giữ người dùng tại trang hiện tại và báo rõ lý do từ Backend.
    if (status === 403) {
      if (originalRequest.skipAuthRedirect403 || isAuthEndpoint(originalRequest.url)) {
        return Promise.reject(error)
      }
      saveLastErrorContext(apiErrorInfo)
      if (method === 'GET') {
        if (window.location.pathname !== '/403') {
          window.location.href = '/403'
        }
      } else {
        emitGlobalHttpErrorToast(
          apiErrorInfo.message,
          `http-403-${apiErrorInfo.code || 'forbidden'}`,
        )
        ;(error as any)._toastShown = true
      }
      return Promise.reject(error)
    }

    // 404 Not Found: lưu ngữ cảnh lỗi để trang chi tiết hoặc trang /404 hiển thị nguyên nhân chính xác
    if (status === 404) {
      saveLastErrorContext(apiErrorInfo)
      return Promise.reject(error)
    }

    // Tự động thử lại 1 lần cho request GET khi bị timeout hoặc đứt kết nối mạng tạm thời (vd: CG-NAT đổi IP)
    if (
      !error.response &&
      method === 'GET' &&
      !originalRequest._networkRetry &&
      !isAuthEndpoint(originalRequest.url)
    ) {
      originalRequest._networkRetry = true
      await new Promise((resolve) => setTimeout(resolve, 600))
      return axiosClient(originalRequest)
    }

    // 500+ hoặc lỗi mạng / timeout: lưu ngữ cảnh và thông báo rõ ràng
    if (!error.response || (status && status >= 500)) {
      saveLastErrorContext(apiErrorInfo)
      emitGlobalHttpErrorToast(apiErrorInfo.message, 'http-server-error')
      ;(error as any)._toastShown = true
      return Promise.reject(error)
    }

    if (status !== 401) return Promise.reject(error)

    // 401 từ login/refresh: để nơi gọi tự xử lý.
    // Riêng refresh thất bại nghĩa là phiên đã chết hẳn -> đăng xuất.
    if (isAuthEndpoint(originalRequest.url)) {
      if (originalRequest.url?.includes('/auth/refresh')) forceLogout()
      return Promise.reject(error)
    }

    // Đã thử refresh + retry mà vẫn 401 (ví dụ session bị revoke): đăng xuất.
    if (originalRequest._retry) {
      forceLogout()
      return Promise.reject(error)
    }

    originalRequest._retry = true

    // Đang có một lần refresh chạy: xếp hàng chờ token mới.
    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject })
      }).then((token) => {
        originalRequest.headers.Authorization = `Bearer ${token}`
        return axiosClient(originalRequest)
      })
    }

    isRefreshing = true

    try {
      const newToken = await authStorage.refreshAccessToken()
      processQueue(null, newToken)

      originalRequest.headers.Authorization = `Bearer ${newToken}`
      return await axiosClient(originalRequest)
    } catch (refreshError) {
      processQueue(refreshError)
      forceLogout()
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    } 
  },
)

export default axiosClient