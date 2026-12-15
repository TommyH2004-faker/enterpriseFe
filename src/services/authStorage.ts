import axios from 'axios'
import { clearAIChatStorage } from 'src/api/Aichat.config'
import { API_BASE_URL } from 'src/config/env'
import { clearLastErrorContext } from 'src/utils/errorContext'

// Danh sách key cũ từng lưu trên Web Storage ở các phiên trước — chỉ dùng để dọn sạch
const LEGACY_AUTH_STORAGE_KEYS = [
  'accessToken',
  'accessTokenExpiresAt',
  'antiCsrfToken',
  'roles',
  'permissions',
  'mustChangePassword',
  'storageType',
] as const

export const AUTH_TOKEN_UPDATED_EVENT = 'auth:token-updated'
export const AUTH_LOGOUT_EVENT = 'auth:logout'

type AuthSyncMessage =
  | {
      type: 'TOKEN_REFRESHED'
      accessToken: string
      accessTokenExpiresAt: string
      roles?: string[]
      permissions?: string[]
      mustChangePassword?: boolean
    }
  | {
      type: 'PASSWORD_CHANGED'
    }
  | {
      type: 'LOGOUT'
    }

// ============================================================
// IN-MEMORY AUTH STATE (Không lưu token/roles/permissions vào Web Storage)
// ============================================================
let memoryAccessToken: string | null = null
let memoryAccessTokenExpiresAt: string | null = null
let memoryRoles: string[] = []
let memoryPermissions: string[] = []
let memoryMustChangePassword = false

const purgeLegacyAuthStorage = (): void => {
  if (typeof window === 'undefined') return
  try {
    for (const key of LEGACY_AUTH_STORAGE_KEYS) {
      localStorage.removeItem(key)
      sessionStorage.removeItem(key)
    }
  } catch {
    // Bỏ qua nếu trình duyệt chặn Web Storage
  }
}

// Dọn sạch các key xác thực cũ ngay khi nạp module (giữ nguyên theme, language, notification:sound, aiChat:*, etm_*)
purgeLegacyAuthStorage()

const resetMemoryState = (): void => {
  memoryAccessToken = null
  memoryAccessTokenExpiresAt = null
  memoryRoles = []
  memoryPermissions = []
  memoryMustChangePassword = false
}

const isTokenStillFresh = (
  token: string | null,
  expiresAtRaw: string | null,
  minRemainingMs = 30_000,
): token is string => {
  if (!token) return false

  if (expiresAtRaw) {
    const expMs = new Date(expiresAtRaw).getTime()
    if (!Number.isNaN(expMs)) {
      return expMs - Date.now() > minRemainingMs
    }
  }

  try {
    const payloadPart = token.split('.')[1]
    if (!payloadPart) return false
    const decoded = JSON.parse(
      atob(payloadPart.replace(/-/g, '+').replace(/_/g, '/')),
    ) as { exp?: number }
    if (typeof decoded.exp === 'number') {
      return decoded.exp * 1000 - Date.now() > minRemainingMs
    }
  } catch {
    return false
  }

  return false
}

let inFlightRefreshPromise: Promise<string> | null = null
let inFlightBootstrapPromise: Promise<boolean> | null = null

const authChannel: BroadcastChannel | null =
  typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined'
    ? new BroadcastChannel('etm_auth_sync')
    : null

if (authChannel) {
  authChannel.onmessage = (event: MessageEvent<AuthSyncMessage>) => {
    const data = event.data
    if (!data) return

    if (data.type === 'TOKEN_REFRESHED') {
      memoryAccessToken = data.accessToken
      memoryAccessTokenExpiresAt = data.accessTokenExpiresAt
      if (Array.isArray(data.roles)) {
        memoryRoles = [...data.roles]
      }
      if (Array.isArray(data.permissions)) {
        memoryPermissions = [...data.permissions]
      }
      if (typeof data.mustChangePassword === 'boolean') {
        memoryMustChangePassword = data.mustChangePassword
      }
      window.dispatchEvent(new Event(AUTH_TOKEN_UPDATED_EVENT))
      return
    }

    if (data.type === 'PASSWORD_CHANGED') {
      memoryMustChangePassword = false
      return
    }

    if (data.type === 'LOGOUT') {
      authStorage.clearAuth(false)
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.replace('/login')
      }
    }
  }
}

export const authStorage = {
  /**
   * Lưu thông tin authentication hoàn toàn trong bộ nhớ (In-Memory).
   * Refresh Token được Backend quản lý trong HttpOnly Cookie.
   */
  saveAuth: (
    accessToken: string,
    accessTokenExpiresAt: string,
    roles: string[],
    permissions: string[],
    mustChangePassword: boolean,
  ) => {
    purgeLegacyAuthStorage()
    clearLastErrorContext()

    memoryAccessToken = accessToken
    memoryAccessTokenExpiresAt = accessTokenExpiresAt
    memoryRoles = Array.isArray(roles) ? [...roles] : []
    memoryPermissions = Array.isArray(permissions) ? [...permissions] : []
    memoryMustChangePassword = Boolean(mustChangePassword)

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(AUTH_TOKEN_UPDATED_EVENT))
    }

    if (authChannel) {
      try {
        authChannel.postMessage({
          type: 'TOKEN_REFRESHED',
          accessToken: memoryAccessToken,
          accessTokenExpiresAt: memoryAccessTokenExpiresAt,
          roles: memoryRoles,
          permissions: memoryPermissions,
          mustChangePassword: memoryMustChangePassword,
        } satisfies AuthSyncMessage)
      } catch {
        // Ignore BroadcastChannel errors
      }
    }
  },

  /**
   * Cập nhật Access Token trong bộ nhớ sau khi refresh.
   */
  updateAccessToken: (
    accessToken: string,
    accessTokenExpiresAt: string,
  ) => {
    memoryAccessToken = accessToken
    memoryAccessTokenExpiresAt = accessTokenExpiresAt

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(AUTH_TOKEN_UPDATED_EVENT))
    }
  },

  getAccessToken: (): string | null => {
    return memoryAccessToken
  },

  getAccessTokenExpiresAt: (): string | null => {
    return memoryAccessTokenExpiresAt
  },

  getRoles: (): string[] => {
    return [...memoryRoles]
  },

  getPermissions: (): string[] => {
    return [...memoryPermissions]
  },

  mustChangePassword: (): boolean => {
    return memoryMustChangePassword
  },

  completePasswordChange: () => {
    memoryMustChangePassword = false
    purgeLegacyAuthStorage()
    if (authChannel) {
      try {
        authChannel.postMessage({ type: 'PASSWORD_CHANGED' } satisfies AuthSyncMessage)
      } catch {
        // Ignore
      }
    }
  },

  /**
   * Reset biến bộ nhớ và xóa các key xác thực cũ khỏi cả localStorage lẫn sessionStorage.
   * Giữ nguyên các key không phải auth (theme, app_language, notification:sound, etm_*, aiChat:* khi F5).
   */
  clearAuth: (broadcast = true) => {
    resetMemoryState()
    purgeLegacyAuthStorage()
    clearLastErrorContext()

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(AUTH_LOGOUT_EVENT))
    }

    if (broadcast && authChannel) {
      try {
        authChannel.postMessage({ type: 'LOGOUT' } satisfies AuthSyncMessage)
      } catch {
        // Ignore BroadcastChannel errors
      }
    }
  },

  /**
   * Khôi phục phiên đăng nhập khi F5 / mở trang bảo vệ bằng HttpOnly Cookie `refresh_token`.
   * Dùng chung một promise cho mọi lời gọi đồng thời.
   */
  bootstrap: (): Promise<boolean> => {
    if (memoryAccessToken) {
      return Promise.resolve(true)
    }

    if (inFlightBootstrapPromise) {
      return inFlightBootstrapPromise
    }

    inFlightBootstrapPromise = authStorage
      .refreshAccessToken()
      .then(() => true)
      .catch(() => {
        resetMemoryState()
        purgeLegacyAuthStorage()
        return false
      })
      .finally(() => {
        inFlightBootstrapPromise = null
      })

    return inFlightBootstrapPromise
  },

  isAuthenticated: (): boolean => {
    return !!memoryAccessToken
  },

  isSuperAdmin: (): boolean => {
    return memoryRoles.includes('SUPER_ADMIN')
  },

  isAdmin: (): boolean => {
    return memoryRoles.some((r) => {
      const normalized = r.replace(/[_\-\s]/g, '').toLowerCase()
      return (
        normalized === 'admin' ||
        normalized === 'admins' ||
        normalized === 'superadmin' ||
        normalized === 'super_admin' ||
        normalized === 'administrator' ||
        normalized === 'system'
      )
    })
  },

  getCurrentUserId: (): string => {
    const token = memoryAccessToken
    if (!token) return ''
    try {
      const payload = JSON.parse(
        atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')),
      )
      return (
        payload.sub ||
        payload.nameid ||
        payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ||
        ''
      )
    } catch {
      return ''
    }
  },

  hasRole: (role: string): boolean => {
    const target = role.replace(/[_\-\s]/g, '').toLowerCase()
    return memoryRoles.some(
      (r) => r.replace(/[_\-\s]/g, '').toLowerCase() === target,
    )
  },

  hasAnyRole: (roles: string[]): boolean => {
    return roles.some((r) => authStorage.hasRole(r))
  },

  isHigherRole: (): boolean => {
    if (authStorage.isSuperAdmin() || authStorage.isAdmin()) return true
    const higherRoles = [
      'SUPER_ADMIN',
      'ADMINS',
      'ADMIN',
      'ADMINISTRATOR',
      'DIRECTOR',
      'DEPARTMENT_MANAGER',
      'TEAM_LEADER',
      'MANAGER',
    ]
    return authStorage.hasAnyRole(higherRoles)
  },

  hasPermission: (permission: string): boolean => {
    if (authStorage.isSuperAdmin()) {
      return true
    }
    return memoryPermissions.includes(permission)
  },

  hasAnyPermission: (permissions: string[]): boolean => {
    if (authStorage.isSuperAdmin()) {
      return true
    }
    return permissions.some((p) => memoryPermissions.includes(p))
  },

  /**
   * Làm mới Access Token qua POST /auth/refresh (response JSON phẳng).
   */
  refreshAccessToken: async (): Promise<string> => {
    if (inFlightRefreshPromise) {
      return inFlightRefreshPromise
    }

    const previousToken = memoryAccessToken

    const executeRefresh = async (): Promise<string> => {
      if (
        memoryAccessToken &&
        memoryAccessToken !== previousToken &&
        isTokenStillFresh(memoryAccessToken, memoryAccessTokenExpiresAt)
      ) {
        return memoryAccessToken
      }

      try {
        const response = await axios.post(
          `${API_BASE_URL}/auth/refresh`,
          {},
          {
            withCredentials: true,
            timeout: 10000,
          },
        )

        const {
          accessToken,
          accessTokenExpiresAt,
          roles,
          permissions,
          mustChangePassword,
        } = response.data ?? {}

        if (!accessToken || typeof accessToken !== 'string') {
          throw new Error('Invalid refresh response')
        }

        if (Array.isArray(roles)) {
          memoryRoles = [...roles]
        }

        if (Array.isArray(permissions)) {
          memoryPermissions = [...permissions]
        }

        if (typeof mustChangePassword === 'boolean') {
          memoryMustChangePassword = mustChangePassword
        }

        authStorage.updateAccessToken(
          accessToken,
          accessTokenExpiresAt,
        )

        if (authChannel) {
          try {
            authChannel.postMessage({
              type: 'TOKEN_REFRESHED',
              accessToken,
              accessTokenExpiresAt,
              roles: Array.isArray(roles) ? roles : undefined,
              permissions: Array.isArray(permissions) ? permissions : undefined,
              mustChangePassword:
                typeof mustChangePassword === 'boolean' ? mustChangePassword : undefined,
            } satisfies AuthSyncMessage)
          } catch {
            // Ignore BroadcastChannel errors
          }
        }

        return accessToken
      } catch (error) {
        const hadTokenBefore = Boolean(previousToken)
        resetMemoryState()
        purgeLegacyAuthStorage()
        if (hadTokenBefore) {
          authStorage.clearAuth()
        }
        throw error
      }
    }

    const runWithCrossTabLock = async (): Promise<string> => {
      if (typeof navigator !== 'undefined' && navigator.locks?.request) {
        return navigator.locks.request('etm_auth_refresh_lock', () => executeRefresh())
      }
      return executeRefresh()
    }

    inFlightRefreshPromise = runWithCrossTabLock().finally(() => {
      inFlightRefreshPromise = null
    })

    return inFlightRefreshPromise
  },

  /**
   * Đăng xuất chủ động: gọi POST /auth/logout, dọn sạch bộ nhớ + legacy auth keys + AI Chat cá nhân.
   */
  logout: async (reason?: string): Promise<void> => {
    const currentAccessToken = memoryAccessToken
    try {
      await axios.post(
        `${API_BASE_URL}/auth/logout`,
        { reason },
        {
          withCredentials: true,
          timeout: 10000,
          headers: currentAccessToken
            ? { Authorization: `Bearer ${currentAccessToken}` }
            : undefined,
        },
      )
    } catch (error) {
      console.error('Logout failed:', error)
    } finally {
      clearAIChatStorage()
      authStorage.clearAuth()
    }
  },
}
