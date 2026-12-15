import type { FormEvent } from 'react'
import {
  CButton,
  CCol,
  CForm,
  CFormInput,
  CFormSelect,
  CRow,
  CSpinner,
} from '@coreui/react'
import { AlertCircle } from 'lucide-react'
import type { EmployeeProfile, UpdateMyProfileRequest, UserProfile } from 'src/types/profile'

export interface ProfileFormValues {
  username: string
  email: string
  fullName: string
  phoneNumber: string
  gender: string
  dateOfBirth: string
}

interface ProfileFormProps {
  values: ProfileFormValues
  initialValues: ProfileFormValues
  saving: boolean
  onChange: (values: ProfileFormValues) => void
  onSubmit: (data: UpdateMyProfileRequest) => Promise<void>
}

function toDateInput(value: string | null): string {
  return value ? value.slice(0, 10) : ''
}

const GENDER_BY_NAME: Record<string, number> = { Unknown: 0, Male: 1, Female: 2, Other: 3 }

const STRICT_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,}$/
const GMAIL_TYPO_DOMAINS = new Set([
  'gmai.com',
  'gmial.com',
  'gamil.com',
  'gnail.com',
  'gmail.con',
  'gmail.co',
  'gmail.cm',
  'gmail.vn',
])

const VALID_VN_PHONE_REGEX = /^(0[35789]\d{8}|02\d{8,9}|\+84[35789]\d{8}|\+842\d{8,9})$/

function validateFullName(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return 'Họ và tên không được để trống.'
  if (trimmed.length < 2) return 'Họ và tên phải có ít nhất 2 ký tự.'
  return null
}

function validateEmail(raw: string): string | null {
  const trimmed = raw.trim().toLowerCase()
  if (!trimmed) return 'Email không được để trống.'
  if (/\s/.test(raw.trim())) return 'Địa chỉ Email không được chứa khoảng trắng.'
  if (trimmed.includes('..') || !STRICT_EMAIL_REGEX.test(trimmed)) {
    return 'Địa chỉ Email / Gmail chưa đúng định dạng (ví dụ hợp lệ: ten@gmail.com).'
  }
  const [localPart, domainPart] = trimmed.split('@')
  if (!localPart || !domainPart || localPart.startsWith('.') || localPart.endsWith('.')) {
    return 'Địa chỉ Email / Gmail chưa đúng định dạng (ví dụ hợp lệ: ten@gmail.com).'
  }
  if (
    GMAIL_TYPO_DOMAINS.has(domainPart) ||
    (domainPart.startsWith('gmail.') && domainPart !== 'gmail.com')
  ) {
    return 'Tên miền Gmail chưa chính xác — vui lòng kiểm tra lại (đúng: @gmail.com).'
  }
  return null
}

function validatePhoneNumber(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return null // Cho phép để trống nếu chưa cập nhật SĐT

  if (/[^0-9+\s.-]/.test(trimmed)) {
    return 'Số điện thoại chỉ được chứa chữ số (hoặc mã vùng +84 ở đầu), không được chứa chữ cái hay ký tự đặc biệt.'
  }

  const compact = trimmed.replace(/[\s.-]/g, '')
  if (!VALID_VN_PHONE_REGEX.test(compact)) {
    return 'Số điện thoại không hợp lệ (gồm 10 số bắt đầu bằng 03, 05, 07, 08, 09 hoặc +84, ví dụ: 0912345678).'
  }

  return null
}

function validateDateOfBirth(raw: string, today: string): string | null {
  if (!raw) return null
  if (raw > today) return 'Ngày sinh không được lớn hơn ngày hiện tại.'
  return null
}

function toGenderValue(gender: number | string | null | undefined): string {
  if (typeof gender === 'number') return String(gender)
  if (!gender) return '0'
  if (/^\d+$/.test(gender)) return gender
  return String(GENDER_BY_NAME[gender] ?? 0)
}

export function toProfileFormValues(
  user: UserProfile,
  employee?: EmployeeProfile | null,
): ProfileFormValues {
  const resolvedFullName =
    (user.fullName ?? '').trim() ||
    [user.firstName, user.lastName].filter(Boolean).join(' ').trim() ||
    (employee?.fullName ?? '').trim()

  const resolvedEmail = (user.email ?? '').trim() || (employee?.email ?? '').trim()

  return {
    username: user.username ?? '',
    email: resolvedEmail,
    fullName: resolvedFullName,
    phoneNumber: user.phoneNumber ?? '',
    gender: toGenderValue(user.gender),
    dateOfBirth: toDateInput(user.dateOfBirth),
  }
}

const FieldWarning = ({ message }: { message: string | null }) => {
  if (!message) return null
  return (
    <div
      className="text-danger small fw-medium mt-1 d-flex align-items-start gap-1"
      role="alert"
    >
      <AlertCircle size={15} className="flex-shrink-0 mt-1" />
      <span>{message}</span>
    </div>
  )
}

export default function ProfileForm({
  values,
  initialValues,
  saving,
  onChange,
  onSubmit,
}: ProfileFormProps) {
  const today = new Date().toISOString().slice(0, 10)

  const setField = (field: keyof ProfileFormValues, value: string) => {
    onChange({ ...values, [field]: value })
  }

  const dirty = (Object.keys(values) as (keyof ProfileFormValues)[]).some(
    (k) => values[k] !== initialValues[k],
  )

  // Kiểm tra trực tiếp theo thời gian thực ngay khi gõ (trước cả khi nhấn Lưu thay đổi)
  const fullNameError = validateFullName(values.fullName)
  const emailError = validateEmail(values.email)
  const phoneError = validatePhoneNumber(values.phoneNumber)
  const dobError = validateDateOfBirth(values.dateOfBirth, today)

  const hasValidationError = Boolean(fullNameError || emailError || phoneError || dobError)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (hasValidationError) return

    const trimmedName = values.fullName.trim()
    const parts = trimmedName.split(/\s+/).filter(Boolean)
    const firstName = parts[0] ?? ''
    const lastName = parts.length > 1 ? parts.slice(1).join(' ') : ''
    const compactPhone = values.phoneNumber.trim().replace(/[\s.-]/g, '')

    await onSubmit({
      username: initialValues.username,
      email: values.email.trim().toLowerCase(),
      fullName: trimmedName,
      firstName,
      lastName,
      phoneNumber: compactPhone || null,
      clearPhoneNumber: !compactPhone,
      gender: Number(values.gender) || 0,
      dateOfBirth: values.dateOfBirth || null,
      clearDateOfBirth: !values.dateOfBirth,
    })
  }

  return (
    <section>
      <div className="profile-section-title">
        <h6>Thông tin tài khoản & cá nhân</h6>
        <p className="text-body-secondary mb-0">
          Bạn có thể cập nhật bất kỳ thông tin cá nhân nào bên dưới (dù chỉ thay đổi 1 trường). Tên đăng nhập được giữ cố định và Email sẽ tự động đồng bộ trên toàn bộ hồ sơ của bạn.
        </p>
      </div>

      <CForm onSubmit={handleSubmit} noValidate>
        <CRow className="g-3">
          <CCol md={6}>
            <CFormInput
              label="Tên đăng nhập (Username)"
              value={values.username}
              disabled
              readOnly
              text="Dùng để đăng nhập, không thể thay đổi."
              autoComplete="username"
            />
          </CCol>

          <CCol md={6}>
            <CFormInput
              label="Họ và tên"
              value={values.fullName}
              onChange={(e) => setField('fullName', e.target.value)}
              invalid={Boolean(fullNameError)}
              placeholder="Nhập họ và tên hiển thị..."
              maxLength={200}
            />
            <FieldWarning message={fullNameError} />
          </CCol>

          <CCol md={6}>
            <CFormInput
              label="Email"
              type="email"
              value={values.email}
              onChange={(e) => setField('email', e.target.value)}
              invalid={Boolean(emailError)}
              text={
                !emailError
                  ? 'Thay đổi Email sẽ đồng bộ đồng thời cho cả tài khoản và hồ sơ nhân viên.'
                  : undefined
              }
              placeholder="Ví dụ: ten.nhanvien@gmail.com"
              maxLength={254}
              autoComplete="email"
            />
            <FieldWarning message={emailError} />
          </CCol>

          <CCol md={6}>
            <CFormInput
              label="Số điện thoại"
              type="tel"
              value={values.phoneNumber}
              onChange={(e) => setField('phoneNumber', e.target.value)}
              invalid={Boolean(phoneError)}
              text={!phoneError ? 'Nhập 10 chữ số di động Việt Nam (VD: 0912345678).' : undefined}
              placeholder="VD: 0912345678"
              maxLength={30}
              autoComplete="tel"
            />
            <FieldWarning message={phoneError} />
          </CCol>

          <CCol md={6}>
            <CFormSelect
              label="Giới tính"
              value={values.gender}
              onChange={(e) => setField('gender', e.target.value)}
              options={[
                { label: 'Chưa chọn', value: '0' },
                { label: 'Nam', value: '1' },
                { label: 'Nữ', value: '2' },
                { label: 'Khác', value: '3' },
              ]}
            />
          </CCol>

          <CCol md={6}>
            <CFormInput
              label="Ngày sinh"
              type="date"
              value={values.dateOfBirth}
              max={today}
              invalid={Boolean(dobError)}
              onChange={(e) => setField('dateOfBirth', e.target.value)}
            />
            <FieldWarning message={dobError} />
          </CCol>
        </CRow>

        <div className="d-flex justify-content-end align-items-center gap-2 mt-4 pt-3 border-top">
          {dirty && (
            <CButton
              color="light"
              type="button"
              className="border px-3"
              disabled={saving}
              onClick={() => onChange(initialValues)}
            >
              Hoàn tác
            </CButton>
          )}

          <CButton
            color="primary"
            type="submit"
            className="px-4 fw-semibold"
            disabled={saving || !dirty || hasValidationError}
          >
            {saving ? (
              <>
                <CSpinner size="sm" className="me-2" />
                Đang lưu...
              </>
            ) : (
              'Lưu thay đổi'
            )}
          </CButton>
        </div>
      </CForm>
    </section>
  )
}
