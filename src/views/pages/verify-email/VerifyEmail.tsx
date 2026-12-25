import React, { useEffect, useState } from 'react'
import { CButton, CCard, CCardBody, CSpinner } from '@coreui/react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertCircle, ArrowRight, CheckCircle2, MailCheck, Send } from 'lucide-react'
import { authApi, getErrorMessage, getHttpErrorMessage } from '../../../api/authApi'
import AuthBrandPanel from '../login/AuthBrandPanel'
import '../login/Login.scss'

type VerificationState = 'loading' | 'already_verified' | 'error'

const isAlreadyVerifiedMessage = (msg: string): boolean => {
  const lower = msg.toLowerCase()
  return (
    lower.includes('already verified') ||
    lower.includes('đã được xác thực') ||
    lower.includes('đã xác thực') ||
    lower.includes('đã kích hoạt')
  )
}

const VerifyEmail: React.FC = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [state, setState] = useState<VerificationState>('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const emailParam = searchParams.get('email')?.trim() || ''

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

        const msg = getErrorMessage(result.errors, 'Liên kết kích hoạt không hợp lệ hoặc đã hết hạn.')
        setErrorMessage(msg)
        setState(isAlreadyVerifiedMessage(msg) ? 'already_verified' : 'error')
      } catch (error) {
        if (cancelled) return

        const msg = getHttpErrorMessage(error, 'Liên kết kích hoạt không hợp lệ hoặc đã hết hạn.')
        setErrorMessage(msg)
        setState(isAlreadyVerifiedMessage(msg) ? 'already_verified' : 'error')
      }
    }

    void verify()

    return () => {
      cancelled = true
    }
  }, [navigate, searchParams])

  const resendPath = emailParam
    ? `/resend-verification?email=${encodeURIComponent(emailParam)}`
    : '/resend-verification'

  return (
    <div className="auth-page">
      <AuthBrandPanel />

      <main className="auth-form-panel">
        <CCard className="auth-card">
          <CCardBody className="auth-card-body text-center">
            {state === 'loading' && (
              <>
                <div className="auth-icon-badge mb-3 mx-auto" aria-hidden="true">
                  <MailCheck size={22} />
                </div>
                <div className="mb-3">
                  <CSpinner color="primary" />
                </div>
                <h2 className="auth-form-title">Đang kích hoạt tài khoản</h2>
                <p className="auth-form-subtitle">Vui lòng chờ trong giây lát.</p>
              </>
            )}

            {state === 'already_verified' && (
              <>
                <div className="auth-status-box mb-4">
                  <div className="auth-status-icon">
                    <CheckCircle2 size={28} />
                  </div>
                  <div className="fw-bold mb-1" style={{ fontSize: '1.08rem' }}>
                    Email đã được kích hoạt trước đó
                  </div>
                  <p className="mb-0" style={{ fontSize: '0.9rem', lineHeight: 1.55 }}>
                    Tài khoản của bạn đã xác thực email thành công. Bạn có thể quay lại trang đăng
                    nhập để sử dụng hệ thống.
                  </p>
                </div>

                <Link to="/login" className="text-decoration-none">
                  <CButton
                    color="primary"
                    className="auth-primary-btn w-100 d-inline-flex align-items-center justify-content-center gap-2"
                  >
                    <span>Đăng nhập ngay</span>
                    <ArrowRight size={17} />
                  </CButton>
                </Link>
              </>
            )}

            {state === 'error' && (
              <>
                <div
                  className="auth-icon-badge mb-3 mx-auto text-danger"
                  style={{ background: 'rgba(220, 53, 69, 0.1)' }}
                  aria-hidden="true"
                >
                  <AlertCircle size={22} />
                </div>
                <h2 className="auth-form-title mb-2">Liên kết kích hoạt không khả dụng</h2>
                <p className="auth-form-subtitle mb-4">
                  {errorMessage}
                  <br />
                  <span className="small">
                    Mỗi liên kết kích hoạt chỉ có hiệu lực trong <strong>5 phút</strong>.
                  </span>
                </p>

                <div className="d-grid gap-2">
                  <Link to={resendPath} className="text-decoration-none">
                    <CButton
                      color="primary"
                      className="auth-primary-btn w-100 d-inline-flex align-items-center justify-content-center gap-2"
                    >
                      <Send size={16} />
                      <span>Gửi lại liên kết kích hoạt</span>
                    </CButton>
                  </Link>

                  <Link to="/login" className="text-decoration-none">
                    <CButton className="auth-secondary-btn w-100">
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
