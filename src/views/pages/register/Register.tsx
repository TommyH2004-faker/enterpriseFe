import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  CButton,
  CCard,
  CCardBody,
  CCol,
  CForm,
  CFormCheck,
  CFormInput,
  CFormSelect,
  CInputGroup,
  CInputGroupText,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CProgress,
  CRow,
  CSpinner,
} from '@coreui/react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  User,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { authApi, getErrorMessage, getHttpErrorMessage } from '../../../api/authApi'
import AuthBrandPanel from '../login/AuthBrandPanel'
import '../login/Login.scss'

type Step = 1 | 2 | 3

interface FormData {
  username: string
  email: string
  firstName: string
  lastName: string
  gender: string
  password: string
  confirmPassword: string
  agreed: boolean
}

type FormErrors = Partial<Record<keyof FormData, string>>

const getPasswordStrength = (pw: string): { label: string; score: number; color: string } => {
  let score = 0
  if (pw.length >= 8) score++
  if (/[A-Z]/.test(pw)) score++
  if (/[a-z]/.test(pw)) score++
  if (/[0-9]/.test(pw)) score++
  if (/[^A-Za-z0-9]/.test(pw)) score++
  if (score <= 1) return { label: 'Yếu', score: 20, color: 'danger' }
  if (score === 2) return { label: 'Trung bình', score: 40, color: 'warning' }
  if (score === 3) return { label: 'Khá', score: 60, color: 'info' }
  if (score === 4) return { label: 'Tốt', score: 80, color: 'primary' }
  return { label: 'Mạnh', score: 100, color: 'success' }
}

const Register: React.FC = () => {
  const [step, setStep] = useState<Step>(1)
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
  const navigate = useNavigate()
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | null>(null)
  const [resendCountdown, setResendCountdown] = useState(0)
  const [resending, setResending] = useState(false)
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

  useEffect(() => {
    if (resendCountdown <= 0) return
    const timer = window.setTimeout(() => setResendCountdown((c) => c - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [resendCountdown])

  const handleResendVerification = async () => {
    if (!formData.email.trim() || resendCountdown > 0) return
    try {
      setResending(true)
      const res = await authApi.resendVerification(formData.email.trim())
      if (!res.isSuccess) {
        toast.error(getErrorMessage(res.errors, res.message || 'Không thể gửi lại email xác thực.'))
        return
      }
      toast.success(`Đã gửi lại email kích hoạt tới ${formData.email.trim()}.`)
      setResendCountdown(60)
    } catch (err) {
      toast.error(getHttpErrorMessage(err, 'Không thể gửi lại email xác thực.'))
    } finally {
      setResending(false)
    }
  }

  const [formData, setFormData] = useState<FormData>({
    username: '',
    email: '',
    firstName: '',
    lastName: '',
    gender: '',
    password: '',
    confirmPassword: '',
    agreed: false,
  })

  const update = (field: keyof FormData, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: '' }))
  }

  const validateStep1 = () => {
    const errs: FormErrors = {}
    if (!formData.username.trim()) errs.username = 'Tên đăng nhập không được để trống'
    if (!formData.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errs.email = 'Email không hợp lệ'
    }
    if (!formData.firstName.trim()) errs.firstName = 'Tên không được để trống'
    if (!formData.lastName.trim()) errs.lastName = 'Họ không được để trống'
    if (!formData.gender) errs.gender = 'Vui lòng chọn giới tính'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const validateStep2 = () => {
    const errs: FormErrors = {}
    if (formData.password.length < 8) errs.password = 'Mật khẩu phải có ít nhất 8 ký tự'
    if (formData.password !== formData.confirmPassword) {
      errs.confirmPassword = 'Mật khẩu xác nhận không khớp'
    }
    if (!formData.agreed) errs.agreed = 'Vui lòng đồng ý với điều khoản'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleNext = (e?: React.FormEvent) => {
    e?.preventDefault()
    if (step === 1 && validateStep1()) setStep(2)
  }

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!validateStep2()) return
    setLoading(true)
    try {
      const result = await authApi.register({
        username: formData.username.trim(),
        email: formData.email.trim(),
        password: formData.password,
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        gender: Number(formData.gender),
      })
      if (!result.isSuccess) {
        toast.error(getErrorMessage(result.errors, result.message || 'Đăng ký thất bại'))
        return
      }
      toast.success('Đăng ký thành công. Vui lòng kiểm tra email để xác thực tài khoản.')
      setStep(3)
    } catch (error: any) {
      if (error?.response?.data?.code === 'Auth.SelfRegistrationDisabled') {
        setAllowSelfRegistration(false)
      }
      if (!error?._toastShown) {
        toast.error(getHttpErrorMessage(error, 'Không thể kết nối đến máy chủ'))
      }
    } finally {
      setLoading(false)
    }
  }

  const strength = getPasswordStrength(formData.password)

  const renderStepper = () => (
    <div className="auth-stepper" aria-label="Các bước đăng ký">
      {([1, 2, 3] as Step[]).map((s) => {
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
                {s === 1 ? 'Thông tin' : s === 2 ? 'Mật khẩu' : 'Hoàn tất'}
              </span>
            </div>
            {s < 3 && <div className={`auth-step-line${isDone ? ' is-done' : ''}`} />}
          </React.Fragment>
        )
      })}
    </div>
  )

  return (
    <div className="auth-page">
      <AuthBrandPanel />

      <main className="auth-form-panel">
        <CCard className="auth-card auth-card--wide">
          <CCardBody className="auth-card-body">
            {allowSelfRegistration === false ? (
              <div className="text-center py-4">
                <div className="alert alert-warning text-start" role="alert">
                  {registrationConfigFailed
                    ? 'Không thể kiểm tra trạng thái đăng ký. Vui lòng liên hệ quản trị viên để được cấp tài khoản.'
                    : 'Tính năng tự đăng ký hiện đang tắt. Vui lòng liên hệ quản trị viên để được cấp tài khoản.'}
                </div>
                <Link to="/login" className="auth-link fw-semibold">
                  Quay lại trang đăng nhập
                </Link>
              </div>
            ) : allowSelfRegistration === null ? (
              <div className="d-flex align-items-center justify-content-center gap-2 py-5">
                <CSpinner size="sm" />
                <span className="auth-muted-text">Đang kiểm tra trạng thái đăng ký...</span>
              </div>
            ) : (
              <>
            <div className="mb-4 text-center text-sm-start">
              <h2 className="auth-form-title">Tạo tài khoản mới</h2>
              <p className="auth-form-subtitle">
                Điền thông tin cá nhân để bắt đầu làm việc trên TaskFlow
              </p>
            </div>

            {renderStepper()}

            {/* Step 1: Information */}
            {step === 1 && (
              <CForm onSubmit={handleNext} noValidate>
                <CRow className="g-3">
                  <CCol xs={12}>
                    <label htmlFor="reg-username" className="auth-label">
                      Tên đăng nhập <span className="text-danger">*</span>
                    </label>
                    <CInputGroup
                      className={`auth-input-group${errors.username ? ' is-invalid-group' : ''}`}
                    >
                      <CInputGroupText>
                        <User size={18} />
                      </CInputGroupText>
                      <CFormInput
                        id="reg-username"
                        placeholder="Ví dụ: nguyen.van.a"
                        value={formData.username}
                        onChange={(e) => update('username', e.target.value)}
                        invalid={!!errors.username}
                        autoComplete="username"
                      />
                    </CInputGroup>
                    {errors.username && (
                      <div className="text-danger small mt-1">{errors.username}</div>
                    )}
                  </CCol>

                  <CCol xs={12}>
                    <label htmlFor="reg-email" className="auth-label">
                      Email công việc <span className="text-danger">*</span>
                    </label>
                    <CInputGroup
                      className={`auth-input-group${errors.email ? ' is-invalid-group' : ''}`}
                    >
                      <CInputGroupText>
                        <Mail size={18} />
                      </CInputGroupText>
                      <CFormInput
                        id="reg-email"
                        type="email"
                        placeholder="email@company.com"
                        value={formData.email}
                        onChange={(e) => update('email', e.target.value)}
                        invalid={!!errors.email}
                        autoComplete="email"
                      />
                    </CInputGroup>
                    {errors.email && <div className="text-danger small mt-1">{errors.email}</div>}
                  </CCol>

                  <CCol xs={12} sm={6}>
                    <label htmlFor="reg-lastname" className="auth-label">
                      Họ <span className="text-danger">*</span>
                    </label>
                    <CFormInput
                      id="reg-lastname"
                      className="auth-plain-input"
                      placeholder="Nguyễn"
                      value={formData.lastName}
                      onChange={(e) => update('lastName', e.target.value)}
                      invalid={!!errors.lastName}
                      autoComplete="family-name"
                    />
                    {errors.lastName && (
                      <div className="text-danger small mt-1">{errors.lastName}</div>
                    )}
                  </CCol>

                  <CCol xs={12} sm={6}>
                    <label htmlFor="reg-firstname" className="auth-label">
                      Tên <span className="text-danger">*</span>
                    </label>
                    <CFormInput
                      id="reg-firstname"
                      className="auth-plain-input"
                      placeholder="Văn A"
                      value={formData.firstName}
                      onChange={(e) => update('firstName', e.target.value)}
                      invalid={!!errors.firstName}
                      autoComplete="given-name"
                    />
                    {errors.firstName && (
                      <div className="text-danger small mt-1">{errors.firstName}</div>
                    )}
                  </CCol>

                  <CCol xs={12}>
                    <label htmlFor="reg-gender" className="auth-label">
                      Giới tính <span className="text-danger">*</span>
                    </label>
                    <CFormSelect
                      id="reg-gender"
                      className="auth-plain-input"
                      value={formData.gender}
                      onChange={(e) => update('gender', e.target.value)}
                      invalid={!!errors.gender}
                    >
                      <option value="">Chọn giới tính</option>
                      <option value="0">Nam</option>
                      <option value="1">Nữ</option>
                      <option value="2">Khác</option>
                    </CFormSelect>
                    {errors.gender && <div className="text-danger small mt-1">{errors.gender}</div>}
                  </CCol>
                </CRow>

                <div className="d-flex gap-2 mt-4">
                  <Link to="/login" className="auth-secondary-btn flex-grow-1">
                    Hủy
                  </Link>
                  <CButton
                    type="submit"
                    color="primary"
                    className="auth-primary-btn flex-grow-1 d-inline-flex align-items-center justify-content-center gap-2"
                  >
                    <span>Tiếp tục</span>
                    <ArrowRight size={17} />
                  </CButton>
                </div>
              </CForm>
            )}

            {/* Step 2: Password */}
            {step === 2 && (
              <CForm onSubmit={handleSubmit} noValidate>
                <div className="mb-3">
                  <label htmlFor="reg-password" className="auth-label">
                    Mật khẩu <span className="text-danger">*</span>
                  </label>
                  <CInputGroup
                    className={`auth-input-group${errors.password ? ' is-invalid-group' : ''}`}
                  >
                    <CInputGroupText>
                      <Lock size={18} />
                    </CInputGroupText>
                    <CFormInput
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Tối thiểu 8 ký tự"
                      value={formData.password}
                      onChange={(e) => update('password', e.target.value)}
                      invalid={!!errors.password}
                      autoComplete="new-password"
                    />
                    <CButton
                      type="button"
                      className="auth-password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                      title={showPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </CButton>
                  </CInputGroup>
                  {errors.password && (
                    <div className="text-danger small mt-1">{errors.password}</div>
                  )}

                  {formData.password && (
                    <div className="mt-2">
                      <div className="d-flex justify-content-between mb-1">
                        <span className="auth-muted-text" style={{ fontSize: '0.8rem' }}>
                          Độ mạnh mật khẩu:
                        </span>
                        <span
                          className={`text-${strength.color} fw-semibold`}
                          style={{ fontSize: '0.8rem' }}
                        >
                          {strength.label}
                        </span>
                      </div>
                      <CProgress
                        value={strength.score}
                        color={strength.color}
                        style={{ height: '6px', borderRadius: '999px' }}
                      />
                      <div className="auth-password-hints d-flex flex-wrap gap-2">
                        {[
                          { label: 'Tối thiểu 8 ký tự', ok: formData.password.length >= 8 },
                          {
                            label: 'Chữ hoa & thường',
                            ok: /[a-z]/.test(formData.password) && /[A-Z]/.test(formData.password),
                          },
                          { label: 'Chữ số', ok: /\d/.test(formData.password) },
                          {
                            label: 'Ký tự đặc biệt',
                            ok: /[^A-Za-z0-9]/.test(formData.password),
                          },
                        ].map((rule) => (
                          <span
                            key={rule.label}
                            className={rule.ok ? 'text-success fw-semibold' : 'text-body-secondary'}
                          >
                            {rule.ok ? '✓' : '○'} {rule.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mb-3">
                  <label htmlFor="reg-confirm-password" className="auth-label">
                    Xác nhận mật khẩu <span className="text-danger">*</span>
                  </label>
                  <CInputGroup
                    className={`auth-input-group${
                      errors.confirmPassword ? ' is-invalid-group' : ''
                    }`}
                  >
                    <CInputGroupText>
                      <Lock size={18} />
                    </CInputGroupText>
                    <CFormInput
                      id="reg-confirm-password"
                      type={showConfirm ? 'text' : 'password'}
                      placeholder="Nhập lại mật khẩu"
                      value={formData.confirmPassword}
                      onChange={(e) => update('confirmPassword', e.target.value)}
                      invalid={!!errors.confirmPassword}
                      autoComplete="new-password"
                    />
                    <CButton
                      type="button"
                      className="auth-password-toggle"
                      onClick={() => setShowConfirm(!showConfirm)}
                      title={showConfirm ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                      aria-label={showConfirm ? 'Ẩn mật khẩu' : 'Hiển thị mật khẩu'}
                    >
                      {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                    </CButton>
                  </CInputGroup>
                  {errors.confirmPassword && (
                    <div className="text-danger small mt-1">{errors.confirmPassword}</div>
                  )}
                </div>

                <div className="mb-4">
                  <CFormCheck
                    id="agreed"
                    checked={formData.agreed}
                    onChange={(e) => update('agreed', e.target.checked)}
                    label={
                      <span className="auth-muted-text" style={{ fontSize: '0.875rem' }}>
                        Tôi đồng ý với{' '}
                        <button
                          type="button"
                          className="btn btn-link btn-sm p-0 align-baseline auth-link"
                          onClick={(e) => {
                            e.preventDefault()
                            setLegalModal('terms')
                          }}
                        >
                          Điều khoản dịch vụ
                        </button>{' '}
                        và{' '}
                        <button
                          type="button"
                          className="btn btn-link btn-sm p-0 align-baseline auth-link"
                          onClick={(e) => {
                            e.preventDefault()
                            setLegalModal('privacy')
                          }}
                        >
                          Chính sách bảo mật
                        </button>
                      </span>
                    }
                  />
                  {errors.agreed && <div className="text-danger small mt-1">{errors.agreed}</div>}
                </div>

                <div className="d-flex gap-2">
                  <CButton
                    type="button"
                    className="auth-secondary-btn flex-grow-1"
                    onClick={() => setStep(1)}
                    disabled={loading}
                  >
                    <ArrowLeft size={16} />
                    <span>Quay lại</span>
                  </CButton>
                  <CButton
                    type="submit"
                    color="primary"
                    className="auth-primary-btn flex-grow-1 d-inline-flex align-items-center justify-content-center gap-2"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <CSpinner size="sm" />
                        <span>Đang tạo...</span>
                      </>
                    ) : (
                      <span>Tạo tài khoản</span>
                    )}
                  </CButton>
                </div>
              </CForm>
            )}

            {/* Step 3: Success */}
            {step === 3 && (
              <div className="py-2">
                <div className="auth-status-box mb-4">
                  <div className="auth-status-icon">
                    <CheckCircle2 size={30} />
                  </div>
                  <h4 className="fw-bold mb-2" style={{ fontSize: '1.2rem' }}>
                    Tài khoản đã được tạo thành công!
                  </h4>
                  <p className="mb-0" style={{ fontSize: '0.92rem', lineHeight: 1.55 }}>
                    Chào mừng <strong>{formData.lastName} {formData.firstName}</strong> đến với
                    TaskFlow. Vui lòng kiểm tra hộp thư <strong>{formData.email}</strong> để xác
                    thực tài khoản.
                  </p>
                </div>

                <div className="d-grid gap-2">
                  <CButton
                    type="button"
                    color="primary"
                    className="auth-primary-btn w-100 d-inline-flex align-items-center justify-content-center gap-2"
                    onClick={() => navigate('/login')}
                  >
                    <span>Đến trang Đăng nhập</span>
                    <ArrowRight size={17} />
                  </CButton>

                  <CButton
                    type="button"
                    className="auth-secondary-btn w-100 d-inline-flex align-items-center justify-content-center gap-2"
                    disabled={resending || resendCountdown > 0}
                    onClick={() => void handleResendVerification()}
                  >
                    {resending ? (
                      <>
                        <CSpinner size="sm" />
                        <span>Đang gửi lại email...</span>
                      </>
                    ) : resendCountdown > 0 ? (
                      <span>Gửi lại email xác thực sau {resendCountdown}s</span>
                    ) : (
                      <>
                        <RefreshCw size={15} />
                        <span>Chưa nhận được thư? Gửi lại email xác thực</span>
                      </>
                    )}
                  </CButton>
                </div>
              </div>
            )}

            {step !== 3 && (
              <>
                <div className="auth-divider">hoặc</div>
                <div className="text-center auth-muted-text">
                  Đã có tài khoản?{' '}
                  <Link to="/login" className="auth-link">
                    Đăng nhập ngay
                  </Link>
                </div>
              </>
            )}
              </>
            )}
          </CCardBody>
        </CCard>
      </main>

      <CModal
        visible={legalModal !== null}
        onClose={() => setLegalModal(null)}
        alignment="center"
      >
        <CModalHeader>
          <CModalTitle>
            {legalModal === 'terms' ? 'Điều khoản sử dụng nội bộ' : 'Chính sách bảo mật thông tin'}
          </CModalTitle>
        </CModalHeader>
        <CModalBody className="small text-body-secondary" style={{ lineHeight: 1.65 }}>
          {legalModal === 'terms' ? (
            <ul className="mb-0 ps-3 d-flex flex-column gap-2">
              <li>Tài khoản được cấp chỉ phục vụ cho công việc và dự án trong doanh nghiệp.</li>
              <li>Người dùng chịu trách nhiệm bảo mật mật khẩu cá nhân và không chia sẻ phiên đăng nhập.</li>
              <li>Mọi thao tác tạo, sửa, xóa dữ liệu dự án và công việc đều được ghi nhận vào nhật ký hệ thống.</li>
            </ul>
          ) : (
            <ul className="mb-0 ps-3 d-flex flex-column gap-2">
              <li>Thông tin tài khoản, email và tài liệu đính kèm chỉ hiển thị trong phạm vi dự án và phòng ban được phân quyền.</li>
              <li>Mật khẩu được băm an toàn và phiên đăng nhập có thể thu hồi bất kỳ lúc nào.</li>
              <li>Hệ thống không chia sẻ dữ liệu công việc ra bên ngoài doanh nghiệp.</li>
            </ul>
          )}
        </CModalBody>
        <CModalFooter>
          <CButton color="primary" onClick={() => setLegalModal(null)}>
            Đã hiểu
          </CButton>
        </CModalFooter>
      </CModal>
    </div>
  )
}

export default Register
