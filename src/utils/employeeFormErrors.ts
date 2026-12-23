import axios from 'axios'
import { CreateEmployeeRequest } from '../types/Employee'

export type FieldErrors = Partial<Record<keyof CreateEmployeeRequest, string>>

const FORM_FIELDS = [
    'employeeCode',
    'fullName',
    'email',
    'departmentId',
    'positionId',
    'joinedDate',
]

const toCamel = (key: string) => {
    const last = key.split('.').pop() ?? key // "request.Email" -> "Email"
    return last.charAt(0).toLowerCase() + last.slice(1)
}

/** Đọc lỗi từ response backend (FluentValidation và lỗi domain có `field`) */
export function parseApiFieldErrors(error: unknown): {
    fieldErrors: FieldErrors
    generalMessage: string
} {
    const fieldErrors: FieldErrors = {}
    let generalMessage = ''

    if (!axios.isAxiosError(error)) {
        return { fieldErrors, generalMessage: 'Có lỗi không xác định, vui lòng thử lại.' }
    }

    const data: any = error.response?.data
    if (!data) {
        return { fieldErrors, generalMessage: error.message || 'Không kết nối được máy chủ.' }
    }

    const add = (field: string | undefined, message: string | undefined) => {
        if (!message) return
        const key = field ? toCamel(field) : ''
        if (key && FORM_FIELDS.includes(key)) {
            const k = key as keyof CreateEmployeeRequest
            if (!fieldErrors[k]) fieldErrors[k] = message
        } else if (!generalMessage) {
            generalMessage = message
        }
    }

    // FluentValidation: errors: { Email: ["..."] }
    if (data.errors && !Array.isArray(data.errors) && typeof data.errors === 'object') {
        Object.entries<any>(data.errors).forEach(([field, msgs]) =>
            add(field, Array.isArray(msgs) ? msgs[0] : String(msgs)),
        )
    }

    // Lỗi domain: errors: [{ code, description, field }] hoặc [{ code, message, field }]
    if (Array.isArray(data.errors)) {
        data.errors.forEach((e: any) => add(e.field, e.message ?? e.description))
    }

    // Lỗi đơn: { code, message, field }
    if (data.field || !Object.keys(fieldErrors).length) {
        add(data.field, data.message)
    }

    if (!Object.keys(fieldErrors).length && !generalMessage) {
        generalMessage = data.message || data.title || 'Thao tác thất bại.'
    }

    return { fieldErrors, generalMessage }
}

const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/
const GMAIL_TYPOS = new Set([
    'gmai.com',
    'gmial.com',
    'gamil.com',
    'gnail.com',
    'gmal.com',
    'gmail.con',
    'gmail.co',
    'gmail.cm',
    'gmail.vn',
])

const isGmailTypo = (email: string): boolean => {
    const parts = email.split('@')
    if (parts.length !== 2) return false
    const domain = parts[1].toLowerCase()
    if (GMAIL_TYPOS.has(domain)) return true
    return domain.startsWith('gmail.') && domain !== 'gmail.com'
}

/** Validate phía client, chạy khi blur và khi bấm Lưu */
export function validateEmployeeForm(
    form: CreateEmployeeRequest,
    opts: { isEditing: boolean; isOnboardingPending: boolean },
): FieldErrors {
    const errors: FieldErrors = {}

    const code = form.employeeCode?.trim() ?? ''
    if (!opts.isOnboardingPending && !code) {
        errors.employeeCode = 'Vui lòng nhập mã nhân viên.'
    } else if (code && (code.length < 4 || code.length > 50)) {
        errors.employeeCode = 'Mã nhân viên phải từ 4 đến 50 ký tự.'
    }

    const fullName = form.fullName?.trim() ?? ''
    if (!opts.isEditing) {
        if (!fullName) {
            errors.fullName = 'Vui lòng nhập họ và tên nhân viên.'
        } else if (fullName.length > 200) {
            errors.fullName = 'Họ và tên không được vượt quá 200 ký tự.'
        }
    }

    const email = form.email?.trim() ?? ''
    if (!opts.isOnboardingPending) {
        if (!email) {
            errors.email = 'Vui lòng nhập email.'
        } else if (email.length > 255) {
            errors.email = 'Email không được vượt quá 255 ký tự.'
        } else if (!EMAIL_REGEX.test(email)) {
            errors.email = 'Địa chỉ Email không đúng định dạng (ví dụ: ten@gmail.com).'
        } else if (isGmailTypo(email)) {
            errors.email = 'Tên miền Gmail chưa chính xác (vui lòng dùng @gmail.com).'
        }
    }

    if (!form.departmentId) errors.departmentId = 'Vui lòng chọn phòng ban.'
    if (!form.positionId) errors.positionId = 'Vui lòng chọn chức vụ.'

    return errors
}