import React, { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'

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
  const [resendingVerification, setResendingVerification] = useState(false)
  const [allowSelfRegistration, setAllowSelfRegistration] = useState<boolean | null>(null)
  const [registrationConfigFailed, setRegistrationConfigFailed] = useState(false)
  const [resendCountdown, setResendCountdown] = useState(0)
  const [showResendPanel, setShowResendPanel] = useState(false)
  const [resendTargetInput, setResendTargetInput] = useState('')

  useEffect(() => {
    if (resendCountdown <= 0) return
    const timer = window.setTimeout(() => setResendCountdown((c) => c - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [resendCountdown])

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

  const handleResendVerification = async (overrideTarget?: string) => {
    const target = (overrideTarget ?? username).trim()
    if (!target) {
      toast.error('Vui lòng nhập tên đăng nhập hoặc email đã đăng ký trước.')
      return
    }
    try {
      setResendingVerification(true)
      const res = await authApi.resendVerification(target)
      if (!res.isSuccess) {
        toast.error(getErrorMessage(res.errors, res.message || 'Không thể gửi lại email xác thực.'))
        return
      }
      toast.success('Đã gửi lại liên kết kích hoạt tới email đã đăng ký (hiệu lực 5 phút). Vui lòng kiểm tra hộp thư.')
      setResendCountdown(60)
    } catch (err) {
      toast.error(getHttpErrorMessage(err, 'Không thể gửi lại email xác thực.'))
    } finally {
      setResendingVerification(false)
    }
  }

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
      const safePostLoginTarget =
        rawRedirect.startsWith('/') &&
        !rawRedirect.startsWith('//') &&
        !rawRedirect.startsWith('/login') &&
        !rawRedirect.startsWith('/register') &&
        !rawRedirect.startsWith('/change-password')
          ? rawRedirect
          : '/dashboard'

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
                  <span>Tài khoản của bạn chưa xác thực địa chỉ email. Liên kết kích hoạt có hiệu lực trong 5 phút.</span>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-warning text-dark fw-semibold align-self-start"
                    disabled={resendingVerification || resendCountdown > 0}
                    onClick={() => void handleResendVerification()}
                  >
                    {resendingVerification
                      ? 'Đang gửi lại liên kết...'
                      : resendCountdown > 0
                        ? `Gửi lại sau ${resendCountdown}s`
                        : 'Gửi lại liên kết kích hoạt'}
                  </button>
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
              <button
                type="button"
                className="btn btn-link btn-sm p-0 text-decoration-none auth-link"
                onClick={() => {
                  setShowResendPanel((prev) => !prev)
                  if (!resendTargetInput && username.trim()) {
                    setResendTargetInput(username.trim())
                  }
                }}
              >
                Chưa nhận được liên kết kích hoạt?
              </button>
            </div>

            {showResendPanel && (
              <div className="mt-3 p-3 rounded border bg-light-subtle text-start">
                <div className="small fw-semibold mb-1">Gửi lại liên kết kích hoạt (hiệu lực 5 phút)</div>
                <div className="d-flex gap-2">
                  <CFormInput
                    size="sm"
                    placeholder="Nhập email hoặc tên đăng nhập"
                    value={resendTargetInput}
                    disabled={resendingVerification}
                    onChange={(e) => setResendTargetInput(e.target.value)}
                  />
                  <CButton
                    type="button"
                    size="sm"
                    color="primary"
                    className="text-nowrap"
                    disabled={resendingVerification || resendCountdown > 0}
                    onClick={() => void handleResendVerification(resendTargetInput)}
                  >
                    {resendingVerification
                      ? 'Đang gửi...'
                      : resendCountdown > 0
                        ? `${resendCountdown}s`
                        : 'Gửi lại'}
                  </CButton>
                </div>
              </div>
            )}
          </CCardBody>
        </CCard>
      </main>
    </div>
  )
}

export default Login
