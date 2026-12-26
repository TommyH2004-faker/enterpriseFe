import React, { useEffect, useRef, useState } from 'react'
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
  Circle,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  User,
} from 'lucide-react'
import toast from 'react-hot-toast'
import {
  authApi,
  getErrorMessage,
  getHttpErrorMessage,
  type PublicDepartmentOption,
} from '../../../api/authApi'
import AuthBrandPanel from '../login/AuthBrandPanel'
import '../login/Login.scss'

type Step = 1 | 2 | 3

interface FormData {
  username: string
  email: string
  firstName: string
  lastName: string
  gender: string
  requestedDepartmentId: string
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
  const [publicDepartments, setPublicDepartments] = useState<PublicDepartmentOption[]>([])
  const [departmentsLoading, setDepartmentsLoading] = useState(false)
  const [checkingStep1, setCheckingStep1] = useState(false)
  const [checkingField, setCheckingField] = useState<{ username: boolean; email: boolean }>({
    username: false,
    email: false,
  })
  const [verifiedField, setVerifiedField] = useState<{ username: string; email: string }>({
    username: '',
    email: '',
  })
  const usernameCheckSeq = useRef(0)
  const emailCheckSeq = useRef(0)

  useEffect(() => {
    let active = true

    authApi
      .getPublicConfig()
      .then(({ allowSelfRegistration: isAllowed }) => {
        if (!active) return
        setAllowSelfRegistration(isAllowed)
        if (isAllowed) {
          setDepartmentsLoading(true)
          authApi
            .getPublicDepartments()
            .then((depts) => {
              if (!active) return
              setPublicDepartments(depts)
              if (depts.length === 1) {
                setFormData((prev) =>
                  prev.requestedDepartmentId ? prev : { ...prev, requestedDepartmentId: depts[0].id },
                )
              }
            })
            .catch(() => {
              if (active) setPublicDepartments([])
            })
            .finally(() => {
              if (active) setDepartmentsLoading(false)
            })
        }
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
    requestedDepartmentId: '',
    password: '',
    confirmPassword: '',
    agreed: false,
  })

  const update = (field: keyof FormData, value: string | boolean) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: '' }))
    if (field === 'username') {
      setVerifiedField((prev) => ({ ...prev, username: '' }))
    } else if (field === 'email') {
      setVerifiedField((prev) => ({ ...prev, email: '' }))
    }
  }

  const validateUsernameLocal = (raw: string): string => {
    const trimmed = raw.trim()
    if (!trimmed) return 'Tên đăng nhập không được để trống.'
    if (trimmed.length < 3 || trimmed.length > 30) {
      return 'Tên đăng nhập phải có độ dài từ 3 đến 30 ký tự.'
    }
    if (/\s/.test(trimmed)) {
      return 'Tên đăng nhập không được chứa khoảng trắng.'
    }
    return ''
  }

  const validateEmailLocal = (raw: string): string => {
    const trimmed = raw.trim().toLowerCase()
    if (!trimmed) return 'Email không được để trống.'
    const strictRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,}$/
    if (trimmed.includes('..') || !strictRegex.test(trimmed)) {
      return 'Địa chỉ email không đúng định dạng (ví dụ: ten@gmail.com).'
    }
    const [localPart, domain = ''] = trimmed.split('@')
    if (!localPart || localPart.startsWith('.') || localPart.endsWith('.')) {
      return 'Địa chỉ email không đúng định dạng (ví dụ: ten@gmail.com).'
    }
    const gmailTypos = new Set([
      'gmai.com',
      'gmial.com',
      'gamil.com',
      'gnail.com',
      'gmail.con',
      'gmail.co',
      'gmail.cm',
      'gmail.vn',
    ])
    if (gmailTypos.has(domain) || (domain.startsWith('gmail.') && domain !== 'gmail.com')) {
      return 'Tên miền Gmail chưa chính xác (vui lòng dùng @gmail.com).'
    }
    return ''
  }

  const checkSingleFieldAvailability = async (field: 'username' | 'email', rawValue: string) => {
    const normalized = rawValue.trim().toLowerCase()
    const localErr =
      field === 'username' ? validateUsernameLocal(rawValue) : validateEmailLocal(rawValue)
    if (localErr) {
      setErrors((prev) => ({ ...prev, [field]: localErr }))
      setVerifiedField((prev) => ({ ...prev, [field]: '' }))
      return false
    }

    if (verifiedField[field] === normalized) {
      return true
    }

    const seq =
      field === 'username' ? ++usernameCheckSeq.current : ++emailCheckSeq.current
    setCheckingField((prev) => ({ ...prev, [field]: true }))

    try {
      const res = await authApi.checkAvailability(
        field === 'username' ? { username: rawValue.trim() } : { email: rawValue.trim() },
      )
      const currentSeq =
        field === 'username' ? usernameCheckSeq.current : emailCheckSeq.current
      if (seq !== currentSeq) return true

      const data = res.data
      if (!res.isSuccess || !data) return true

      const available = field === 'username' ? data.usernameAvailable : data.emailAvailable
      const message =
        field === 'username'
          ? data.usernameMessage || 'Tên đăng nhập này đã được sử dụng.'
          : data.emailMessage || 'Địa chỉ email này đã được đăng ký trong hệ thống.'

      if (!available) {
        setErrors((prev) => ({ ...prev, [field]: message }))
        setVerifiedField((prev) => ({ ...prev, [field]: '' }))
        return false
      }

      setErrors((prev) => ({ ...prev, [field]: '' }))
      setVerifiedField((prev) => ({ ...prev, [field]: normalized }))
      return true
    } catch {
      // Nếu mất mạng tạm thời lúc gõ, sẽ kiểm tra lại khi bấm Tiếp tục / Tạo tài khoản
      return true
    } finally {
      const currentSeq =
        field === 'username' ? usernameCheckSeq.current : emailCheckSeq.current
      if (seq === currentSeq) {
        setCheckingField((prev) => ({ ...prev, [field]: false }))
      }
    }
  }

  useEffect(() => {
    if (step !== 1 || allowSelfRegistration !== true) return
    const trimmed = formData.username.trim()
    if (!trimmed || validateUsernameLocal(trimmed)) return
    const timer = window.setTimeout(() => {
      void checkSingleFieldAvailability('username', trimmed)
    }, 450)
    return () => window.clearTimeout(timer)
  }, [formData.username, step, allowSelfRegistration])

  useEffect(() => {
    if (step !== 1 || allowSelfRegistration !== true) return
    const trimmed = formData.email.trim()
    if (!trimmed || validateEmailLocal(trimmed)) return
    const timer = window.setTimeout(() => {
      void checkSingleFieldAvailability('email', trimmed)
    }, 450)
    return () => window.clearTimeout(timer)
  }, [formData.email, step, allowSelfRegistration])

  const validateStep1 = () => {
    const errs: FormErrors = {}
    const usernameErr = validateUsernameLocal(formData.username)
    if (usernameErr) errs.username = usernameErr
    const emailErr = validateEmailLocal(formData.email)
    if (emailErr) errs.email = emailErr
    if (!formData.firstName.trim()) errs.firstName = 'Tên không được để trống.'
    if (!formData.lastName.trim()) errs.lastName = 'Họ không được để trống.'
    if (!formData.gender) errs.gender = 'Vui lòng chọn giới tính.'
    if (publicDepartments.length > 0 && !formData.requestedDepartmentId) {
      errs.requestedDepartmentId = 'Vui lòng chọn phòng ban bạn muốn tham gia.'
    }
    setErrors((prev) => ({
      ...errs,
      username: errs.username || prev.username,
      email: errs.email || prev.email,
    }))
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

  const handleNext = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (step !== 1) return
    if (!validateStep1()) return

    setCheckingStep1(true)
    try {
      const res = await authApi.checkAvailability({
        username: formData.username.trim(),
        email: formData.email.trim(),
      })
      const data = res.data
      if (res.isSuccess && data) {
        const nextErrors: FormErrors = {}
        if (!data.usernameAvailable) {
          nextErrors.username =
            data.usernameMessage || 'Tên đăng nhập này đã được sử dụng. Vui lòng chọn tên khác.'
        }
        if (!data.emailAvailable) {
          nextErrors.email =
            data.emailMessage ||
            'Địa chỉ email này đã được đăng ký trong hệ thống. Vui lòng dùng email khác hoặc đăng nhập.'
        }
        if (nextErrors.username || nextErrors.email) {
          setErrors((prev) => ({ ...prev, ...nextErrors }))
          return
        }
        setVerifiedField({
          username: formData.username.trim().toLowerCase(),
          email: formData.email.trim().toLowerCase(),
        })
      }
      setStep(2)
    } catch (error: any) {
      if (error?.response?.data?.code === 'Auth.SelfRegistrationDisabled') {
        setAllowSelfRegistration(false)
        return
      }
      toast.error(getHttpErrorMessage(error, 'Không thể kiểm tra thông tin đăng ký. Vui lòng thử lại.'))
    } finally {
      setCheckingStep1(false)
    }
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
        requestedDepartmentId: formData.requestedDepartmentId || null,
      })
      if (!result.isSuccess) {
        toast.error(getErrorMessage(result.errors, result.message || 'Đăng ký thất bại'))
        return
      }
      toast.success('Đăng ký thành công. Vui lòng kiểm tra email để xác thực tài khoản.')
      setStep(3)
    } catch (error: any) {
      const errCode = error?.apiError?.code || error?.response?.data?.code
      const errMessage = getHttpErrorMessage(error, 'Không thể kết nối đến máy chủ')

      if (errCode === 'Auth.SelfRegistrationDisabled') {
        setAllowSelfRegistration(false)
        return
      }

      if (errCode === 'User.EmailExists' || errCode?.startsWith('Email.')) {
        setStep(1)
        setVerifiedField((prev) => ({ ...prev, email: '' }))
        setErrors((prev) => ({ ...prev, email: errMessage }))
        if (!error?._toastShown) toast.error(errMessage)
        return
      }

      if (errCode === 'User.UsernameExists' || errCode?.startsWith('Username.')) {
        setStep(1)
        setVerifiedField((prev) => ({ ...prev, username: '' }))
        setErrors((prev) => ({ ...prev, username: errMessage }))
        if (!error?._toastShown) toast.error(errMessage)
        return
      }

      if (!error?._toastShown) {
        toast.error(errMessage)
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
                Điền thông tin cá nhân để bắt đầu làm việc trên MH Work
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
                        onBlur={() => {
                          if (formData.username.trim()) {
                            void checkSingleFieldAvailability('username', formData.username)
                          }
                        }}
                        invalid={!!errors.username}
                        autoComplete="username"
                      />
                    </CInputGroup>
                    {errors.username ? (
                      <div className="text-danger small mt-1">{errors.username}</div>
                    ) : checkingField.username ? (
                      <div className="text-body-secondary small mt-1 d-flex align-items-center gap-1">
                        <CSpinner size="sm" style={{ width: '0.75rem', height: '0.75rem' }} />
                        <span>Đang kiểm tra tên đăng nhập...</span>
                      </div>
                    ) : (
                      verifiedField.username &&
                      verifiedField.username === formData.username.trim().toLowerCase() && (
                        <div className="text-success small mt-1">Tên đăng nhập hợp lệ, có thể sử dụng.</div>
                      )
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
                        placeholder="email@gmail.com"
                        value={formData.email}
                        onChange={(e) => update('email', e.target.value)}
                        onBlur={() => {
                          if (formData.email.trim()) {
                            void checkSingleFieldAvailability('email', formData.email)
                          }
                        }}
                        invalid={!!errors.email}
                        autoComplete="email"
                      />
                    </CInputGroup>
                    {errors.email ? (
                      <div className="text-danger small mt-1">{errors.email}</div>
                    ) : checkingField.email ? (
                      <div className="text-body-secondary small mt-1 d-flex align-items-center gap-1">
                        <CSpinner size="sm" style={{ width: '0.75rem', height: '0.75rem' }} />
                        <span>Đang kiểm tra email...</span>
                      </div>
                    ) : (
                      verifiedField.email &&
                      verifiedField.email === formData.email.trim().toLowerCase() && (
                        <div className="text-success small mt-1">Email hợp lệ, chưa được đăng ký.</div>
                      )
                    )}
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

                  {publicDepartments.length > 0 && (
                    <CCol xs={12}>
                      <label htmlFor="reg-department" className="auth-label">
                        Phòng ban xin gia nhập <span className="text-danger">*</span>
                      </label>
                      <CFormSelect
                        id="reg-department"
                        className="auth-plain-input"
                        value={formData.requestedDepartmentId}
                        disabled={departmentsLoading}
                        onChange={(e) => update('requestedDepartmentId', e.target.value)}
                        invalid={!!errors.requestedDepartmentId}
                      >
                        <option value="">
                          {departmentsLoading ? 'Đang tải phòng ban...' : 'Chọn phòng ban'}
                        </option>
                        {publicDepartments.map((dept) => (
                          <option key={dept.id} value={dept.id}>
                            {dept.name} ({dept.code})
                          </option>
                        ))}
                      </CFormSelect>
                      {errors.requestedDepartmentId ? (
                        <div className="text-danger small mt-1">{errors.requestedDepartmentId}</div>
                      ) : (
                        <div className="text-body-secondary small mt-1">
                          Quản trị viên hoặc Trưởng phòng của phòng ban này sẽ duyệt và cấp hồ sơ cho bạn.
                        </div>
                      )}
                    </CCol>
                  )}
                </CRow>

                <div className="d-flex gap-2 mt-4">
                  <Link to="/login" className="auth-secondary-btn flex-grow-1">
                    Hủy
                  </Link>
                  <CButton
                    type="submit"
                    color="primary"
                    disabled={checkingStep1}
                    className="auth-primary-btn flex-grow-1 d-inline-flex align-items-center justify-content-center gap-2"
                  >
                    {checkingStep1 ? (
                      <>
                        <CSpinner size="sm" />
                        <span>Đang kiểm tra...</span>
                      </>
                    ) : (
                      <>
                        <span>Tiếp tục</span>
                        <ArrowRight size={17} />
                      </>
                    )}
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
                            className={`d-inline-flex align-items-center gap-1 ${
                              rule.ok ? 'text-success fw-semibold' : 'text-body-secondary'
                            }`}
                          >
                            {rule.ok ? <Check size={13} /> : <Circle size={11} />}
                            {rule.label}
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
                    MH Work. Vui lòng kiểm tra hộp thư <strong>{formData.email}</strong> và bấm
                    vào liên kết kích hoạt tài khoản (có hiệu lực trong <strong>5 phút</strong>).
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
