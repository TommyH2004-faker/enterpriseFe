import React, { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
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
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock } from 'lucide-react'
import toast from 'react-hot-toast'
import { authApi, getErrorMessage, getHttpErrorMessage } from '../../../api/authApi'
import ToastAlert from 'src/components/ToastAlert'
import AuthBrandPanel from '../login/AuthBrandPanel'
import '../login/Login.scss'

const ResetPassword: React.FC = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const email = useMemo(() => searchParams.get('email')?.trim() || '', [searchParams])
  const token = useMemo(() => searchParams.get('token')?.trim() || '', [searchParams])
  const hasValidParams = Boolean(email && token)

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (!hasValidParams) {
      setError('Liên kết đặt lại mật khẩu không đầy đủ hoặc không hợp lệ.')
      return
    }

    if (!newPassword || !confirmPassword) {
      setError('Vui lòng nhập đầy đủ mật khẩu mới và xác nhận mật khẩu.')
      return
    }

    if (newPassword.length < 8) {
      setError('Mật khẩu mới phải có ít nhất 8 ký tự.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.')
      return
    }

    try {
      setLoading(true)
      const result = await authApi.resetPassword({
        email,
        token,
        newPassword,
      })

      if (!result.isSuccess) {
        setError(getErrorMessage(result.errors, result.message || 'Không thể đặt lại mật khẩu.'))
        return
      }

      toast.success('Đặt lại mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới.')
      navigate('/login', { replace: true })
    } catch (requestError) {
      setError(
        getHttpErrorMessage(
          requestError,
          'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.',
        ),
      )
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
            <div className="mb-4 text-center text-sm-start">
              <div className="auth-icon-badge mb-3" aria-hidden="true">
                <KeyRound size={20} />
              </div>
              <h2 className="auth-form-title">Đặt lại mật khẩu</h2>
              <p className="auth-form-subtitle">
                {hasValidParams
                  ? `Tạo mật khẩu mới cho tài khoản ${email}.`
                  : 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.'}
              </p>
            </div>

            <ToastAlert message={error} />

            {!hasValidParams ? (
              <div className="d-grid gap-2">
                <Link to="/forgot-password" className="btn btn-primary auth-primary-btn">
                  Yêu cầu liên kết mới
                </Link>
              </div>
            ) : (
              <CForm onSubmit={handleSubmit} noValidate>
                <div className="mb-3">
                  <label htmlFor="reset-new-password" className="auth-label">
                    Mật khẩu mới <span className="text-danger">*</span>
                  </label>
                  <CInputGroup className="auth-input-group">
                    <CInputGroupText>
                      <Lock size={18} />
                    </CInputGroupText>
                    <CFormInput
                      id="reset-new-password"
                      type={showNewPassword ? 'text' : 'password'}
                      placeholder="Tối thiểu 8 ký tự"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      autoComplete="new-password"
                      disabled={loading}
                    />
                    <CButton
                      type="button"
                      className="auth-password-toggle"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      disabled={loading}
                      title={showNewPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                      aria-label={showNewPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                    >
                      {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </CButton>
                  </CInputGroup>
                </div>

                <div className="mb-4">
                  <label htmlFor="reset-confirm-password" className="auth-label">
                    Xác nhận mật khẩu mới <span className="text-danger">*</span>
                  </label>
                  <CInputGroup className="auth-input-group">
                    <CInputGroupText>
                      <Lock size={18} />
                    </CInputGroupText>
                    <CFormInput
                      id="reset-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="Nhập lại mật khẩu mới"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      autoComplete="new-password"
                      disabled={loading}
                    />
                    <CButton
                      type="button"
                      className="auth-password-toggle"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      disabled={loading}
                      title={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                      aria-label={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                    >
                      {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </CButton>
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
                      <span>Đang cập nhật mật khẩu...</span>
                    </>
                  ) : (
                    <span>Xác nhận đặt lại mật khẩu</span>
                  )}
                </CButton>
              </CForm>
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

export default ResetPassword
