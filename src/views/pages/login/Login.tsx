import React, { useEffect, useState } from 'react'
import { Link, matchPath, useLocation, useNavigate, useSearchParams } from 'react-router-dom'

import {
  CButton,
  CCard,
  CCardBody,
  CForm,
  CFormInput,
  CInputGroup,
  CInputGroupText,
  CSpinner,
} from '@coreui/react'

import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  User,
} from 'lucide-react'

import { authApi, getErrorMessage, getHttpErrorMessage } from 'src/api/authApi'
import { authStorage } from 'src/services/authStorage'
import { routes } from 'src/routes'
import toast from 'react-hot-toast'
import ToastAlert from 'src/components/ToastAlert'
import AuthBrandPanel from './AuthBrandPanel'
import './Login.scss'

const Login: React.FC = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const activationStatus = searchParams.get('activated')

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const [loading, setLoading] = useState(false)
  const [usernameError, setUsernameError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [needsEmailVerification, setNeedsEmailVerification] = useState(false)
  const [allowSelfRegistration, setAllowSelfRegistration] = useState<boolean | null>(null)
  const [registrationConfigFailed, setRegistrationConfigFailed] = useState(false)

  useEffect(() => {
    let active = true

    authApi
      .getPublicConfig()
      .then(({ allowSelfRegistration: isAllowed }) => {
        if (active) setAllowSelfRegistration(isAllowed)
      })
      .catch(() => {
        if (!active) return
        setAllowSelfRegistration(false)
        setRegistrationConfigFailed(true)
      })

    return () => {
      active = false
    }
  }, [])

  const resendVerificationPath = username.trim().includes('@')
    ? `/resend-verification?email=${encodeURIComponent(username.trim())}`
    : '/resend-verification'

  const validateUsername = (value: string): string => {
    if (!value.trim()) {
      return 'Tên đăng nhập không được để trống'
    }
    return ''
  }

  const validatePassword = (value: string): string => {
    if (!value) {
      return 'Mật khẩu không được để trống'
    }
    return ''
  }

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    const usernameValidation = validateUsername(username)
    const passwordValidation = validatePassword(password)

    setUsernameError(usernameValidation)
    setPasswordError(passwordValidation)

    if (usernameValidation || passwordValidation) {
      return
    }

    try {
      setLoading(true)

      const result = await authApi.login({
        username: username.trim(),
        password,
      })

      setNeedsEmailVerification(false)
      if (!result.isSuccess || !result.data) {
        toast.error(getErrorMessage(result.errors, result.message || 'Đăng nhập thất bại.'))
        return
      }

      authStorage.saveAuth(
        result.data.accessToken,
        result.data.accessTokenExpiresAt,
        result.data.roles,
        result.data.permissions,
        result.data.mustChangePassword,
      )

      const stateFrom = (location.state as { from?: string } | null)?.from
      const queryRedirect = searchParams.get('redirect')
      const rawRedirect = (stateFrom || queryRedirect || '').trim()
      const blockedRedirectPrefixes = [
        '/login',
        '/register',
        '/change-password',
        '/forgot-password',
        '/reset-password',
        '/verify-email',
        '/resend-verification',
        '/auth/',
        '/403',
        '/404',
        '/500',
      ]
      const isStructurallySafe =
        rawRedirect.startsWith('/') &&
        !rawRedirect.startsWith('//') &&
        !blockedRedirectPrefixes.some((prefix) => rawRedirect.toLowerCase().startsWith(prefix))

      let safePostLoginTarget = '/dashboard'
      if (isStructurallySafe) {
        const targetPathname = rawRedirect.split('?')[0].split('#')[0]
        const matchedRoute = routes.find(
          (r: any) => r.path && r.path !== '/' && matchPath({ path: r.path, end: true }, targetPathname),
        ) as
          | { roles?: string[]; permission?: string; permissions?: string[] }
          | undefined

        const canAccessTarget =
          !matchedRoute ||
          ((!matchedRoute.roles?.length || authStorage.hasAnyRole(matchedRoute.roles)) &&
            (!matchedRoute.permission || authStorage.hasPermission(matchedRoute.permission)) &&
            (!matchedRoute.permissions?.length ||
              authStorage.hasAnyPermission(matchedRoute.permissions)))

        if (canAccessTarget) {
          safePostLoginTarget = rawRedirect
        }
      }

      navigate(
        result.data.mustChangePassword ? '/change-password' : safePostLoginTarget,
        {
          replace: true,
        },
      )
    } catch (err: any) {
      console.error('Login error:', err)

      const errorCode =
        err?.apiError?.code ||
        err?.response?.data?.code ||
        err?.response?.data?.error?.code

      let friendlyMessage: string | undefined
      if (errorCode === 'User.InvalidCredentials') {
        friendlyMessage = 'Tên đăng nhập hoặc mật khẩu không chính xác.'
      } else if (errorCode === 'User.AccountLocked') {
        friendlyMessage =
          'Tài khoản đang bị khóa hoặc tạm khóa đăng nhập. Vui lòng thử lại sau hoặc liên hệ quản trị viên.'
      } else if (errorCode === 'User.Inactive') {
        friendlyMessage = 'Tài khoản chưa kích hoạt hoặc đã bị vô hiệu hóa.'
      } else if (errorCode === 'User.Email.NotConfirmed' || errorCode === 'User.Email.Unverified') {
        setNeedsEmailVerification(true)
        friendlyMessage = 'Tài khoản chưa xác thực email. Vui lòng kiểm tra hộp thư hoặc gửi lại email xác thực bên dưới.'
      }

      const fallbackMessage =
        err?.apiError?.message ||
        err?.response?.data?.message ||
        err?.response?.data?.errors?.[0] ||
        'Không thể kết nối đến máy chủ. Vui lòng thử lại sau.'

      if (!err?._toastShown) {
        toast.error(friendlyMessage || getHttpErrorMessage(err, fallbackMessage))
      } else if (
        errorCode === 'User.Email.NotConfirmed' ||
        errorCode === 'User.Email.Unverified'
      ) {
        setNeedsEmailVerification(true)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <AuthBrandPanel />

      <main className="auth-form-panel">
        <CCard className="auth-card">
          <CCardBody className="auth-card-body">
            <div className="mb-4">
              <h2 className="auth-form-title">Đăng nhập</h2>
              <p className="auth-form-subtitle">
                Nhập tên đăng nhập và mật khẩu của bạn để tiếp tục
              </p>
            </div>

            {activationStatus === 'success' && (
              <ToastAlert
                message="Kích hoạt tài khoản thành công. Vui lòng đăng nhập để tiếp tục."
                type="success"
              />
            )}
            {activationStatus === 'error' && (
              <ToastAlert message="Kích hoạt thất bại. Vui lòng kiểm tra lại liên kết hoặc thử lại sau." />
            )}

            <CForm onSubmit={handleSubmit} noValidate>
              {/* USERNAME */}
              <div className="mb-3">
                <label htmlFor="username" className="auth-label">
                  Tên đăng nhập <span className="text-danger">*</span>
                </label>

                <CInputGroup
                  className={`auth-input-group${usernameError ? ' is-invalid-group' : ''}`}
                >
                  <CInputGroupText>
                    <User size={18} />
                  </CInputGroupText>

                  <CFormInput
                    id="username"
                    type="text"
                    placeholder="Nhập tên đăng nhập"
                    value={username}
                    onChange={(event) => {
                      setUsername(event.target.value)
                      setUsernameError('')
                    }}
                    onBlur={() => setUsernameError(validateUsername(username))}
                    invalid={!!usernameError}
                    autoComplete="username"
                    disabled={loading}
                  />
                </CInputGroup>

                {usernameError && (
                  <div className="text-danger small mt-1">{usernameError}</div>
                )}
              </div>

              {/* PASSWORD */}
              <div className="mb-4">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <label htmlFor="password" className="auth-label mb-0">
                    Mật khẩu <span className="text-danger">*</span>
                  </label>

                  <Link
                    to="/forgot-password"
                    className="auth-link"
                    style={{ fontSize: '0.85rem' }}
                  >
                    Quên mật khẩu?
                  </Link>
                </div>

                <CInputGroup
                  className={`auth-input-group${passwordError ? ' is-invalid-group' : ''}`}
                >
                  <CInputGroupText>
                    <Lock size={18} />
                  </CInputGroupText>

                  <CFormInput
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Nhập mật khẩu"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value)
                      setPasswordError('')
                    }}
                    onBlur={() => setPasswordError(validatePassword(password))}
                    invalid={!!passwordError}
                    autoComplete="current-password"
                    disabled={loading}
                  />

                  <CButton
                    type="button"
                    className="auth-password-toggle"
                    onClick={() => setShowPassword((previous) => !previous)}
                    disabled={loading}
                    title={showPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </CButton>
                </CInputGroup>

                {passwordError && (
                  <div className="text-danger small mt-1">{passwordError}</div>
                )}
              </div>

              {needsEmailVerification && (
                <div className="alert alert-warning py-2 px-3 small mb-3 d-flex flex-column gap-2">
                  <span>
                    Tài khoản của bạn chưa xác thực địa chỉ email. Liên kết kích hoạt có hiệu lực
                    trong 5 phút.
                  </span>
                  <Link
                    to={resendVerificationPath}
                    className="btn btn-sm btn-outline-warning text-dark fw-semibold align-self-start text-decoration-none"
                  >
                    Gửi lại liên kết kích hoạt
                  </Link>
                </div>
              )}

              {/* SUBMIT */}
              <CButton
                type="submit"
                color="primary"
                className="auth-primary-btn w-100 d-inline-flex align-items-center justify-content-center gap-2"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <CSpinner size="sm" />
                    <span>Đang đăng nhập...</span>
                  </>
                ) : (
                  <>
                    <span>Đăng nhập</span>
                    <ArrowRight size={17} />
                  </>
                )}
              </CButton>
            </CForm>

            <div className="auth-divider">hoặc</div>

            <div className="text-center auth-muted-text">
              {allowSelfRegistration ? (
                <>
                  Chưa có tài khoản?{' '}
                  <Link to="/register" className="auth-link">
                    Đăng ký ngay
                  </Link>
                </>
              ) : (
                registrationConfigFailed
                  ? 'Không thể kiểm tra trạng thái đăng ký. Vui lòng liên hệ quản trị viên để được cấp tài khoản.'
                  : allowSelfRegistration === false
                    ? 'Tự đăng ký hiện đang tắt. Vui lòng liên hệ quản trị viên để được cấp tài khoản.'
                    : 'Đang kiểm tra trạng thái đăng ký...'
              )}
            </div>

            <div className="text-center mt-2">
              <Link
                to={resendVerificationPath}
                className="auth-link small text-decoration-none"
              >
                Chưa nhận được liên kết kích hoạt? Gửi lại ngay
              </Link>
            </div>
          </CCardBody>
        </CCard>
      </main>
    </div>
  )
}

export default Login
