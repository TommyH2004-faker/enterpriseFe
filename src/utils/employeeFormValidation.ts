export type EmployeeFormField =
  | 'employeeCode'
  | 'fullName'
  | 'email'
  | 'departmentId'
  | 'positionId'

export type EmployeeFieldErrors = Partial<Record<EmployeeFormField, string[]>>

export interface EmployeeFormValues {
  employeeCode: string
  fullName: string
  email: string
  departmentId: string
  positionId: string
  joinedDate?: string | null
  pendingUserId?: string | null
}

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,}$/

const COMMON_GMAIL_TYPOS = new Set([
  'gmai.com',
  'gmial.com',
  'gamil.com',
  'gnail.com',
  'gmail.con',
  'gmail.co',
  'gmail.cm',
  'gmail.vn',
])

export const isGmailTypo = (email: string): boolean => {
  const trimmed = (email || '').trim()
  if (!trimmed) return false
  const atIndex = trimmed.indexOf('@')
  if (atIndex === -1) return false
  const domain = trimmed.slice(atIndex + 1).toLowerCase()
  if (COMMON_GMAIL_TYPOS.has(domain)) return true
  return domain.startsWith('gmail.') && domain !== 'gmail.com'
}

export const validateEmail = (email: string): string[] => {
  const trimmed = (email || '').trim()
  if (!trimmed) return ['Vui lòng nhập email.']
  if (!EMAIL_REGEX.test(trimmed)) {
    return ['Địa chỉ Email không đúng định dạng (ví dụ: ten@gmail.com).']
  }
  if (isGmailTypo(trimmed)) {
    return ['Tên miền Gmail chưa chính xác (vui lòng dùng @gmail.com).']
  }
  return []
}

export const validateEmployeeForm = (
  values: EmployeeFormValues,
  isOnboardingPending: boolean,
): EmployeeFieldErrors => {
  const errors: EmployeeFieldErrors = {}

  // Mã nhân viên: bắt buộc khi không phải duyệt tài khoản đã đăng ký
  if (!isOnboardingPending) {
    const code = (values.employeeCode || '').trim()
    if (!code) {
      errors.employeeCode = ['Vui lòng nhập mã nhân viên.']
    } else if (code.length < 4 || code.length > 50) {
      errors.employeeCode = ['Mã nhân viên phải từ 4 đến 50 ký tự.']
    }
  }

  // Họ và tên
  const fullName = (values.fullName || '').trim()
  if (!fullName) {
    errors.fullName = ['Vui lòng nhập họ và tên nhân viên.']
  } else if (fullName.length > 200) {
    errors.fullName = ['Họ và tên không được quá 200 ký tự.']
  }

  // Email
  const emailErrors = validateEmail(values.email)
  if (emailErrors.length) {
    errors.email = emailErrors
  }

  // Phòng ban
  if (!values.departmentId) {
    errors.departmentId = ['Vui lòng chọn phòng ban.']
  }

  // Chức vụ
  if (!values.positionId) {
    errors.positionId = ['Vui lòng chọn chức vụ.']
  }

  return errors
}
