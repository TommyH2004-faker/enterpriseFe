import React, { useEffect, useState } from 'react'
import { CButton, CCard, CCardBody, CFormInput, CSpinner } from '@coreui/react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { MailCheck, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import { authApi, getErrorMessage, getHttpErrorMessage } from '../../../api/authApi'
import ToastAlert from 'src/components/ToastAlert'
import AuthBrandPanel from '../login/AuthBrandPanel'
import '../login/Login.scss'

type VerificationState = 'loading' | 'error'

const VerifyEmail: React.FC = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [state, setState] = useState<VerificationState>('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [emailInput, setEmailInput] = useState(() => searchParams.get('email')?.trim() || '')
  const [resending, setResending] = useState(false)
  const [countdown, setCountdown] = useState(0)

  useEffect(() => {
    if (countdown <= 0) return
    const timer = window.setTimeout(() => setCountdown((c) => c - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [countdown])

  useEffect(() => {
    const email = searchParams.get('email')
    const code = searchParams.get('code')

    if (!email || !code) {
      navigate('/login?activated=error', { replace: true })
      return
    }

    let cancelled = false

    const verify = async () => {
      try {
        const result = await authApi.verifyEmail({ email, code })

        if (cancelled) return

        if (result.isSuccess) {
          navigate('/login?activated=success', { replace: true })
          return
        }

        setErrorMessage(getErrorMessage(result.errors, 'Kích hoạt thất bại.'))
        setState('error')
      } catch (error) {
        if (cancelled) return

        setErrorMessage(getHttpErrorMessage(error, 'Kích hoạt thất bại.'))
        setState('error')
      }
    }

    void verify()

    return () => {
      cancelled = true
    }
  }, [navigate, searchParams])

  const handleResend = async () => {
    const target = emailInput.trim()
    if (!target) {
      toast.error('Vui lòng nhập email đã đăng ký để gửi lại liên kết kích hoạt.')
      return
    }
    try {
      setResending(true)
      const res = await authApi.resendVerification(target)
      if (!res.isSuccess) {
        toast.error(getErrorMessage(res.errors, res.message || 'Không thể gửi lại email xác thực.'))
        return
      }
      toast.success(`Đã gửi lại liên kết kích hoạt tới ${target} (hiệu lực 5 phút). Vui lòng kiểm tra hộp thư.`)
      setCountdown(60)
    } catch (error) {
      toast.error(getHttpErrorMessage(error, 'Không thể gửi lại email xác thực.'))
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="auth-page">
      <AuthBrandPanel />

      <main className="auth-form-panel">
        <CCard className="auth-card">
          <CCardBody className="auth-card-body text-center">
            <div className="auth-icon-badge mb-3" aria-hidden="true">
              <MailCheck size={22} />
            </div>
            {state === 'loading' ? (
              <>
                <div className="mb-3">
                  <CSpinner color="primary" />
                </div>
                <h2 className="auth-form-title">Đang kích hoạt tài khoản</h2>
                <p className="auth-form-subtitle">Vui lòng chờ trong giây lát.</p>
              </>
            ) : (
              <>
                <ToastAlert message={`Kích hoạt thất bại: ${errorMessage}`} />
                <div className="mt-3 text-start">
                  <label htmlFor="resend-verify-email" className="auth-label">
                    Email nhận lại liên kết kích hoạt
                  </label>
                  <CFormInput
                    id="resend-verify-email"
                    type="email"
                    value={emailInput}
                    placeholder="email@company.com"
                    disabled={resending}
                    onChange={(e) => setEmailInput(e.target.value)}
                  />
                </div>
                <div className="d-grid gap-2 mt-3">
                  <CButton
                    type="button"
                    color="light"
                    className="auth-secondary-btn w-100 d-inline-flex align-items-center justify-content-center gap-2"
                    disabled={resending || countdown > 0}
                    onClick={() => void handleResend()}
                  >
                    {resending ? (
                      <>
                        <CSpinner size="sm" />
                        <span>Đang gửi lại...</span>
                      </>
                    ) : countdown > 0 ? (
                      <span>Gửi lại sau {countdown}s</span>
                    ) : (
                      <>
                        <RefreshCw size={15} />
                        <span>Gửi lại liên kết kích hoạt (5 phút)</span>
                      </>
                    )}
                  </CButton>

                  <Link to="/login" className="text-decoration-none">
                    <CButton color="primary" className="auth-primary-btn w-100">
                      Quay lại đăng nhập
                    </CButton>
                  </Link>
                </div>
              </>
            )}
          </CCardBody>
        </CCard>
      </main>
    </div>
  )
}

export default VerifyEmail
