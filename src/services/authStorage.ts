import axios from "axios"
import { API_BASE_URL } from 'src/config/env'

const ACCESS_TOKEN_KEY = 'accessToken'
const ACCESS_TOKEN_EXPIRES_AT_KEY = 'accessTokenExpiresAt'
const ANTI_CSRF_TOKEN_KEY = 'antiCsrfToken'
const ROLES_KEY = 'roles'
const PERMISSIONS_KEY = 'permissions'
const MUST_CHANGE_PASSWORD_KEY = 'mustChangePassword'
const STORAGE_TYPE_KEY = 'storageType'

type StorageType = 'local' | 'session'

const getStorage = (): Storage => {
  const storageType = localStorage.getItem(STORAGE_TYPE_KEY)

  return storageType === 'local'
    ? localStorage
    : sessionStorage
}

const getStorageByType = (
  storageType: StorageType,
): Storage => {
  return storageType === 'local'
    ? localStorage
    : sessionStorage
}

const clearStorage = (storage: Storage) => {
  storage.removeItem(ACCESS_TOKEN_KEY)
  storage.removeItem(ACCESS_TOKEN_EXPIRES_AT_KEY)
  storage.removeItem(ANTI_CSRF_TOKEN_KEY)
  storage.removeItem(ROLES_KEY)
  storage.removeItem(PERMISSIONS_KEY)
  storage.removeItem(MUST_CHANGE_PASSWORD_KEY)
}

export const authStorage = {
  /**
   * Lưu thông tin authentication.
   *
   * Refresh Token KHÔNG được lưu ở đây.
   * Refresh Token được Backend lưu trong HttpOnly Cookie.
   */
  saveAuth: (
    accessToken: string,
    accessTokenExpiresAt: string,
    antiCsrfToken: string,
    roles: string[],
    permissions: string[],
    mustChangePassword: boolean,
    remember: boolean,
  ) => {
    const storageType: StorageType = remember
      ? 'local'
      : 'session'

    const storage = getStorageByType(storageType)

    // Xóa authentication cũ ở cả hai storage
    clearStorage(localStorage)
    clearStorage(sessionStorage)

    localStorage.removeItem(STORAGE_TYPE_KEY)
    sessionStorage.removeItem(STORAGE_TYPE_KEY)

    // Ghi nhớ nơi lưu auth
    localStorage.setItem(
      STORAGE_TYPE_KEY,
      storageType,
    )

    storage.setItem(
      ACCESS_TOKEN_KEY,
      accessToken,
    )

    storage.setItem(
      ACCESS_TOKEN_EXPIRES_AT_KEY,
      accessTokenExpiresAt,
    )

    storage.setItem(
      ANTI_CSRF_TOKEN_KEY,
      antiCsrfToken,
    )

    storage.setItem(
      ROLES_KEY,
      JSON.stringify(roles),
    )

    storage.setItem(
      PERMISSIONS_KEY,
      JSON.stringify(permissions),
    )

    storage.setItem(
      MUST_CHANGE_PASSWORD_KEY,
      String(mustChangePassword),
    )
  },

  /**
   * Cập nhật Access Token sau khi refresh.
   *
   * Không thay đổi Refresh Token vì Refresh Token
   * được quản lý hoàn toàn bởi HttpOnly Cookie.
   */
  updateAccessToken: (
    accessToken: string,
    accessTokenExpiresAt: string,
  ) => {
    const storage = getStorage()

    storage.setItem(
      ACCESS_TOKEN_KEY,
      accessToken,
    )

    storage.setItem(
      ACCESS_TOKEN_EXPIRES_AT_KEY,
      accessTokenExpiresAt,
    )
  },

  getAccessToken: (): string | null => {
    return getStorage().getItem(
      ACCESS_TOKEN_KEY,
    )
  },

  getAccessTokenExpiresAt: (): string | null => {
    return getStorage().getItem(
      ACCESS_TOKEN_EXPIRES_AT_KEY,
    )
  },

  getAntiCsrfToken: (): string | null => {
    return getStorage().getItem(
      ANTI_CSRF_TOKEN_KEY,
    )
  },

  getRoles: (): string[] => {
    const roles = getStorage().getItem(
      ROLES_KEY,
    )

    if (!roles) {
      return []
    }

    try {
      const parsed = JSON.parse(roles)

      return Array.isArray(parsed)
        ? parsed
        : []
    } catch {
      return []
    }
  },

  getPermissions: (): string[] => {
    const permissions =
      getStorage().getItem(
        PERMISSIONS_KEY,
      )

    if (!permissions) {
      return []
    }

    try {
      const parsed = JSON.parse(permissions)

      return Array.isArray(parsed)
        ? parsed
        : []
    } catch {
      return []
    }
  },

  mustChangePassword: (): boolean => {
    return getStorage().getItem(MUST_CHANGE_PASSWORD_KEY) === 'true'
  },

  completePasswordChange: () => {
    localStorage.setItem(MUST_CHANGE_PASSWORD_KEY, 'false')
    sessionStorage.setItem(MUST_CHANGE_PASSWORD_KEY, 'false')
  },

  clearAuth: () => {
    clearStorage(localStorage)
    clearStorage(sessionStorage)

    localStorage.removeItem(
      STORAGE_TYPE_KEY,
    )

    sessionStorage.removeItem(
      STORAGE_TYPE_KEY,
    )
  },

  isAuthenticated: (): boolean => {
    return !!authStorage.getAccessToken()
  },

  isSuperAdmin: (): boolean => {
    return authStorage.getRoles().includes('SUPER_ADMIN')
  },

  isAdmin: (): boolean => {
    const roles = authStorage.getRoles()
    return roles.some((r) => {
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
    const token = authStorage.getAccessToken()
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
    return authStorage.getRoles().some(
      (r) => r.replace(/[_\-\s]/g, '').toLowerCase() === target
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
    return authStorage.getPermissions().includes(permission)
  },

  hasAnyPermission: (permissions: string[]): boolean => {
    if (authStorage.isSuperAdmin()) {
      return true
    }
    const userPermissions = authStorage.getPermissions()
    return permissions.some((p) => userPermissions.includes(p))
  },
  
   refreshAccessToken: async (): Promise<string> => {
    try {
      // Call API endpoint refresh token
      // Backend sẽ set cookie mới + return access token mới
      const response = await axios.post(
        `${API_BASE_URL}/auth/refresh`,
        {}, // body có thể trống, Backend lấy refresh token từ cookie
        {
          withCredentials: true,
          timeout: 10000,
        }
      )

      const {
        accessToken,
        accessTokenExpiresAt,
        antiCsrfToken,
        roles,
        permissions,
      } = response.data

      // Update vào storage
      authStorage.updateAccessToken(
        accessToken,
        accessTokenExpiresAt,
      )

      // Update CSRF token nếu có
      if (antiCsrfToken) {
        const storage = getStorage()
        storage.setItem(ANTI_CSRF_TOKEN_KEY, antiCsrfToken)
      }

      // Update roles/permissions nếu có thay đổi
      if (roles || permissions) {
        const storage = getStorage()
        if (roles) {
          storage.setItem(ROLES_KEY, JSON.stringify(roles))
        }
        if (permissions) {
          storage.setItem(PERMISSIONS_KEY, JSON.stringify(permissions))
        }
      }

      return accessToken
    } catch (error) {
      // Refresh thất bại = Refresh Token hết hạn
      authStorage.clearAuth()
      throw error
    }
  } , 
  // logout
  logout: async (reason?: string): Promise<void> => {
    try {
      // Hủy kích hoạt Web Push trên BE trước khi xóa token (không chặn logout nếu lỗi mạng)
      if (authStorage.getAccessToken()) {
        const { webPushService } = await import('./webPushService')
        await webPushService.unsubscribeOnLogout()
      }
    } catch {
      // Không bao giờ chặn quá trình đăng xuất
    }

    try {
      await axios.post(
        `${API_BASE_URL}/auth/logout`,
        { reason },
        {
          withCredentials: true,
          timeout: 10000,
        },
      )
    } catch (error) {
      console.error('Logout failed:', error)
    } finally {
      authStorage.clearAuth()
    }
  },
}