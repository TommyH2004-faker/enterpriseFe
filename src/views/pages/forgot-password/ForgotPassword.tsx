import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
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
  ArrowLeft,
  Check,
  KeyRound,
  Mail,
  MailCheck,
  RefreshCw,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { authApi, getErrorMessage, getHttpErrorMessage } from '../../../api/authApi'
import AuthBrandPanel from '../login/AuthBrandPanel'
import '../login/Login.scss'

type Step = 1 | 2

const ForgotPassword: React.FC = () => {
  const [step, setStep] = useState<Step>(1)
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [countdown, setCountdown] = useState(60)
  const [canResend, setCanResend] = useState(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (step === 2) {
      setCountdown(60)
      setCanResend(false)
      timerRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!)
            setCanResend(true)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [step])

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('Vui lòng nhập email hợp lệ')
      return
    }
    try {
      setLoading(true)
      const result = await authApi.forgotPassword(email.trim())
      if (!result.isSuccess) {
        toast.error(getErrorMessage(result.errors, result.message || 'Không thể gửi yêu cầu'))
        return
      }
      toast.success('Nếu email tồn tại, liên kết đặt lại mật khẩu sẽ được gửi đến hộp thư của bạn.')
      setStep(2)
    } catch (error: any) {
      toast.error(getHttpErrorMessage(error, 'Không thể kết nối đến máy chủ'))
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    if (!canResend) return
    try {
      setLoading(true)
      const result = await authApi.forgotPassword(email.trim())
      if (!result.isSuccess) {
        toast.error(getErrorMessage(result.errors, result.message || 'Không thể gửi lại email'))
        return
      }
      toast.success('Đã gửi lại liên kết đặt lại mật khẩu đến email của bạn.')
      setCountdown(60)
      setCanResend(false)
      timerRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!)
            setCanResend(true)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } catch (error: any) {
      toast.error(getHttpErrorMessage(error, 'Không thể kết nối đến máy chủ'))
    } finally {
      setLoading(false)
    }
  }

  const renderStepper = () => (
    <div className="auth-stepper" aria-label="Các bước khôi phục mật khẩu">
      {([1, 2] as Step[]).map((s) => {
        const isDone = step > s
        const isActive = step === s
        const stateClass = isDone ? ' is-done' : isActive ? ' is-active' : ''

        return (
          <React.Fragment key={s}>
            <div className="auth-step-item">
              <div className={`auth-step-circle${stateClass}`}>
                {isDone ? <Check size={15} strokeWidth={2.8} /> : s}
              </div>
              <span className={`auth-step-label${stateClass}`}>
                {s === 1 ? 'Nhập email' : 'Nhận liên kết'}
              </span>
            </div>
            {s < 2 && <div className={`auth-step-line${isDone ? ' is-done' : ''}`} />}
          </React.Fragment>
        )
      })}
    </div>
  )

  return (
    <div className="auth-page">
      <AuthBrandPanel />

      <main className="auth-form-panel">
        <CCard className="auth-card">
          <CCardBody className="auth-card-body">
            <div className="mb-4 text-center text-sm-start">
              <div className="auth-icon-badge mb-3" aria-hidden="true">
                <KeyRound size={20} />
              </div>

              <h2 className="auth-form-title">
                {step === 1 ? 'Quên mật khẩu?' : 'Kiểm tra hộp thư của bạn'}
              </h2>
              <p className="auth-form-subtitle">
                {step === 1
                  ? 'Nhập địa chỉ email đã đăng ký để nhận liên kết đặt lại mật khẩu.'
                  : `Liên kết đặt lại mật khẩu đã được gửi tới ${email}.`}
              </p>
            </div>

            {renderStepper()}

            {/* Step 1: Request Reset */}
            {step === 1 && (
              <CForm onSubmit={handleSend} noValidate>
                <div className="mb-4">
                  <label htmlFor="forgot-email" className="auth-label">
                    Địa chỉ Email <span className="text-danger">*</span>
                  </label>

                  <CInputGroup className="auth-input-group">
                    <CInputGroupText>
                      <Mail size={18} />
                    </CInputGroupText>
                    <CFormInput
                      id="forgot-email"
                      type="email"
                      placeholder="email@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      disabled={loading}
                    />
                  </CInputGroup>
                </div>

                <CButton
                  type="submit"
                  color="primary"
                  className="auth-primary-btn w-100 d-inline-flex align-items-center justify-content-center gap-2"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <CSpinner size="sm" />
                      <span>Đang gửi yêu cầu...</span>
                    </>
                  ) : (
                    <span>Gửi liên kết đặt lại mật khẩu</span>
                  )}
                </CButton>
              </CForm>
            )}

            {/* Step 2: Check Email */}
            {step === 2 && (
              <div>
                <div className="auth-status-box mb-4">
                  <div className="auth-status-icon">
                    <MailCheck size={28} />
                  </div>
                  <div className="fw-bold mb-1" style={{ fontSize: '1.05rem' }}>
                    Đã gửi email khôi phục!
                  </div>
                  <p className="mb-0" style={{ fontSize: '0.88rem', lineHeight: 1.5 }}>
                    Vui lòng kiểm tra hộp thư đến hoặc thư mục Quảng cáo / Spam và nhấn vào liên kết
                    đặt lại mật khẩu (hiệu lực 30 phút).
                  </p>
                </div>

                <div className="d-grid gap-2 text-center mb-2">
                  {canResend ? (
                    <CButton
                      type="button"
                      className="auth-secondary-btn w-100"
                      onClick={handleResend}
                      disabled={loading}
                    >
                      {loading ? (
                        <>
                          <CSpinner size="sm" />
                          <span>Đang gửi lại...</span>
                        </>
                      ) : (
                        <>
                          <RefreshCw size={16} />
                          <span>Gửi lại liên kết</span>
                        </>
                      )}
                    </CButton>
                  ) : (
                    <p className="auth-muted-text mb-0">
                      Chưa nhận được thư? Có thể gửi lại sau{' '}
                      <strong style={{ color: 'inherit' }}>{countdown}s</strong>
                    </p>
                  )}

                  <button
                    type="button"
                    className="btn btn-link btn-sm auth-link p-0 mt-1"
                    onClick={() => {
                      if (timerRef.current) clearInterval(timerRef.current)
                      setStep(1)
                    }}
                  >
                    Nhập lại địa chỉ email khác
                  </button>
                </div>
              </div>
            )}

            <div className="auth-divider">điều hướng</div>

            <div className="text-center">
              <Link
                to="/login"
                className="auth-link d-inline-flex align-items-center justify-content-center gap-1"
                style={{ fontSize: '0.92rem' }}
              >
                <ArrowLeft size={16} />
                <span>Quay lại trang Đăng nhập</span>
              </Link>
            </div>
          </CCardBody>
        </CCard>
      </main>
    </div>
  )
}

export default ForgotPassword
