import React, { useState } from 'react'
import { CButton, CCard, CCardBody, CForm, CFormInput, CInputGroup, CInputGroupText, CSpinner } from '@coreui/react'
import { ArrowRight, Eye, EyeOff, KeyRound, Lock } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { authApi, getErrorMessage, getHttpErrorMessage } from '../../../api/authApi'
import { authStorage } from '../../../services/authStorage'
import ToastAlert from 'src/components/ToastAlert'
import AuthBrandPanel from '../login/AuthBrandPanel'
import '../login/Login.scss'

const ChangePassword: React.FC = () => {
  const navigate = useNavigate()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('Vui lòng nhập đầy đủ thông tin.')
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
      const result = await authApi.changePassword({ currentPassword, newPassword })

      if (!result.isSuccess) {
        setError(getErrorMessage(result.errors, result.message || 'Đổi mật khẩu thất bại.'))
        return
      }

      authStorage.completePasswordChange()
      toast.success('Đổi mật khẩu thành công.')
      navigate('/dashboard', { replace: true })
    } catch (requestError) {
      setError(getHttpErrorMessage(requestError, 'Không thể đổi mật khẩu. Vui lòng thử lại.'))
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
              <h2 className="auth-form-title">Đổi mật khẩu</h2>
              <p className="auth-form-subtitle">
                Đây là lần đăng nhập đầu tiên. Vui lòng tạo mật khẩu mới để tiếp tục.
              </p>
            </div>

            <ToastAlert message={error} />

            <CForm onSubmit={handleSubmit} noValidate>
              <div className="mb-3">
                <label htmlFor="current-password" className="auth-label">
                  Mật khẩu hiện tại <span className="text-danger">*</span>
                </label>
                <CInputGroup className="auth-input-group">
                  <CInputGroupText>
                    <Lock size={18} />
                  </CInputGroupText>
                  <CFormInput
                    id="current-password"
                    type={showCurrentPassword ? 'text' : 'password'}
                    placeholder="Nhập mật khẩu hiện tại"
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    autoComplete="current-password"
                    disabled={loading}
                  />
                  <CButton
                    type="button"
                    className="auth-password-toggle"
                    onClick={() => setShowCurrentPassword((previous) => !previous)}
                    disabled={loading}
                    title={showCurrentPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                    aria-label={showCurrentPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                  >
                    {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </CButton>
                </CInputGroup>
              </div>

              <div className="mb-3">
                <label htmlFor="new-password" className="auth-label">
                  Mật khẩu mới <span className="text-danger">*</span>
                </label>
                <CInputGroup className="auth-input-group">
                  <CInputGroupText>
                    <Lock size={18} />
                  </CInputGroupText>
                  <CFormInput
                    id="new-password"
                    type={showNewPassword ? 'text' : 'password'}
                    placeholder="Tối thiểu 8 ký tự"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    autoComplete="new-password"
                    disabled={loading}
                  />
                  <CButton
                    type="button"
                    className="auth-password-toggle"
                    onClick={() => setShowNewPassword((previous) => !previous)}
                    disabled={loading}
                    title={showNewPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                    aria-label={showNewPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                  >
                    {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </CButton>
                </CInputGroup>
              </div>

              <div className="mb-4">
                <label htmlFor="confirm-password" className="auth-label">
                  Xác nhận mật khẩu mới <span className="text-danger">*</span>
                </label>
                <CInputGroup className="auth-input-group">
                  <CInputGroupText>
                    <Lock size={18} />
                  </CInputGroupText>
                  <CFormInput
                    id="confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Nhập lại mật khẩu mới"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    autoComplete="new-password"
                    disabled={loading}
                  />
                  <CButton
                    type="button"
                    className="auth-password-toggle"
                    onClick={() => setShowConfirmPassword((previous) => !previous)}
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
                    <span>Đang cập nhật...</span>
                  </>
                ) : (
                  <>
                    <span>Đổi mật khẩu và tiếp tục</span>
                    <ArrowRight size={17} />
                  </>
                )}
              </CButton>
            </CForm>
          </CCardBody>
        </CCard>
      </main>
    </div>
  )
}

export default ChangePassword