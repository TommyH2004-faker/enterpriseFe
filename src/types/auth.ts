export interface LoginRequest {
  username: string
  password: string
}

export interface LoginData {
  accessToken: string
  accessTokenExpiresAt: string
  roles: string[]
  permissions: string[]
  mustChangePassword?: boolean
}

export interface LoginApiResponse {
  isSuccess: boolean
  statusCode: number
  message: string
  data: LoginData | null
  errors: string[]
}

export interface RefreshTokenResponse {
  accessToken: string
  accessTokenExpiresAt: string
  roles: string[]
  permissions: string[]
  mustChangePassword: boolean
}

export interface LogoutRequest {
  reason?: string
}
