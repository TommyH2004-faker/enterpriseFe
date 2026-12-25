import React, { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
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
  Clock,
  Mail,
  MailCheck,
  RefreshCw,
  Send,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { authApi, getErrorMessage, getHttpErrorMessage } from '../../../api/authApi'
import AuthBrandPanel from '../login/AuthBrandPanel'
import '../login/Login.scss'

type Step = 1 | 2

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const ResendVerification: React.FC = () => {
  const [searchParams] = useSearchParams()
  const [step, setStep] = useState<Step>(1)
  const [email, setEmail] = useState(() => searchParams.get('email')?.trim() || '')
  const [emailError, setEmailError] = useState('')
  const [loading, setLoading] = useState(false)
  const [countdown, setCountdown] = useState(60)
  const [canResend, setCanResend] = useState(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const startCountdown = () => {
    if (timerRef.current) clearInterval(timerRef.current)
    setCountdown(60)
    setCanResend(false)
    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current)
          setCanResend(true)
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  const validateEmail = (value: string): string => {
    const trimmed = value.trim()
    if (!trimmed) {
      return 'Vui lòng nhập địa chỉ Gmail của tài khoản cần kích hoạt.'
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      return 'Địa chỉ email không đúng định dạng (ví dụ: ten@gmail.com).'
    }
    return ''
  }

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault()
    const validationError = validateEmail(email)
    setEmailError(validationError)
    if (validationError) return

    const normalizedEmail = email.trim().toLowerCase()
    try {
      setLoading(true)
      const result = await authApi.resendVerification(normalizedEmail)
      if (!result.isSuccess) {
        toast.error(
          getErrorMessage(result.errors, result.message || 'Không thể gửi lại liên kết kích hoạt.'),
        )
        return
      }
      setEmail(normalizedEmail)
      toast.success('Đã gửi liên kết kích hoạt mới tới hộp thư của bạn (hiệu lực 5 phút).')
      setStep(2)
      startCountdown()
    } catch (error) {
      toast.error(getHttpErrorMessage(error, 'Không thể kết nối tới máy chủ.'))
    } finally {
      setLoading(false)
    }
  }

  const handleResendAgain = async () => {
    if (!canResend || loading) return
    const normalizedEmail = email.trim().toLowerCase()
    try {
      setLoading(true)
      const result = await authApi.resendVerification(normalizedEmail)
      if (!result.isSuccess) {
        toast.error(
          getErrorMessage(result.errors, result.message || 'Không thể gửi lại liên kết kích hoạt.'),
        )
        return
      }
      toast.success('Đã gửi lại liên kết kích hoạt mới (liên kết cũ đã bị hủy, hiệu lực 5 phút).')
      startCountdown()
    } catch (error) {
      toast.error(getHttpErrorMessage(error, 'Không thể kết nối tới máy chủ.'))
    } finally {
      setLoading(false)
    }
  }

  const renderStepper = () => (
    <div className="auth-stepper" aria-label="Các bước gửi lại liên kết kích hoạt">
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
                {s === 1 ? 'Nhập Gmail' : 'Mở liên kết'}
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
                {step === 1 ? <Send size={20} /> : <MailCheck size={20} />}
              </div>

              <h2 className="auth-form-title">
                {step === 1 ? 'Gửi lại liên kết kích hoạt' : 'Kiểm tra hộp thư của bạn'}
              </h2>
              <p className="auth-form-subtitle">
                {step === 1
                  ? 'Nhập địa chỉ Gmail của tài khoản chưa kích hoạt để nhận liên kết mới.'
                  : `Liên kết kích hoạt mới đã được gửi tới ${email}.`}
              </p>
            </div>

            {renderStepper()}

            {step === 1 && (
              <CForm onSubmit={handleSend} noValidate>
                <div className="mb-3">
                  <label htmlFor="resend-activation-email" className="auth-label">
                    Địa chỉ Gmail đã đăng ký <span className="text-danger">*</span>
                  </label>

                  <CInputGroup className={`auth-input-group${emailError ? ' is-invalid' : ''}`}>
                    <CInputGroupText>
                      <Mail size={18} />
                    </CInputGroupText>
                    <CFormInput
                      id="resend-activation-email"
                      type="email"
                      placeholder="ten.cua.ban@gmail.com"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        if (emailError) setEmailError('')
                      }}
                      autoComplete="email"
                      autoFocus
                      disabled={loading}
                    />
                  </CInputGroup>

                  {emailError && (
                    <div className="text-danger small mt-1">{emailError}</div>
                  )}
                </div>

                <div className="d-flex align-items-center gap-2 text-body-secondary small mb-4 px-1">
                  <Clock size={14} className="flex-shrink-0 text-primary" />
                  <span>
                    Liên kết kích hoạt mới có hiệu lực trong <strong>5 phút</strong> và tự động
                    hủy liên kết cũ trước đó.
                  </span>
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
                      <span>Đang gửi liên kết...</span>
                    </>
                  ) : (
                    <>
                      <Send size={16} />
                      <span>Gửi liên kết kích hoạt</span>
                    </>
                  )}
                </CButton>
              </CForm>
            )}

            {step === 2 && (
              <div>
                <div className="auth-status-box mb-4">
                  <div className="auth-status-icon">
                    <MailCheck size={28} />
                  </div>
                  <div className="fw-bold mb-1" style={{ fontSize: '1.05rem' }}>
                    Đã gửi liên kết kích hoạt!
                  </div>
                  <p className="mb-0" style={{ fontSize: '0.88rem', lineHeight: 1.55 }}>
                    Vui lòng mở hộp thư đến (hoặc mục Spam / Quảng cáo) của{' '}
                    <strong>{email}</strong> và bấm vào nút{' '}
                    <strong>Kích hoạt tài khoản</strong> trong vòng <strong>5 phút</strong>.
                  </p>
                </div>

                <div className="d-grid gap-2 text-center mb-2">
                  {canResend ? (
                    <CButton
                      type="button"
                      className="auth-secondary-btn w-100 d-inline-flex align-items-center justify-content-center gap-2"
                      onClick={() => void handleResendAgain()}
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
                          <span>Gửi lại liên kết mới</span>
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
                    className="btn btn-link btn-sm text-decoration-none auth-link mt-1"
                    onClick={() => {
                      if (timerRef.current) clearInterval(timerRef.current)
                      setStep(1)
                    }}
                  >
                    Nhập địa chỉ Gmail khác
                  </button>
                </div>
              </div>
            )}

            <div className="auth-divider">hoặc</div>

            <div className="text-center">
              <Link
                to="/login"
                className="auth-link d-inline-flex align-items-center gap-1 text-decoration-none"
              >
                <ArrowLeft size={15} />
                <span>Quay lại đăng nhập</span>
              </Link>
            </div>
          </CCardBody>
        </CCard>
      </main>
    </div>
  )
}

export default ResendVerification
