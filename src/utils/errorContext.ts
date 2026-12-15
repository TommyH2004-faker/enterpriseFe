import type { AxiosError } from 'axios'

export interface ErrorContextPayload {
  status?: number
  code?: string
  title?: string
  message: string
  detail?: string
  path?: string
  method?: string
  traceId?: string
  timestamp?: number
}

const STORAGE_KEY = 'etm_last_error_context'
const CONTEXT_TTL_MS = 2 * 60 * 1000 // 2 phút

const DEFAULT_TITLES: Record<number, string> = {
  400: 'Yêu cầu không hợp lệ',
  401: 'Phiên đăng nhập đã hết hạn',
  403: 'Không có quyền truy cập',
  404: 'Không tìm thấy trang hoặc dữ liệu',
  405: 'Phương thức không được hỗ trợ',
  408: 'Hết thời gian chờ phản hồi',
  409: 'Xung đột dữ liệu',
  422: 'Dữ liệu không thể xử lý',
  429: 'Thao tác quá nhanh',
  500: 'Lỗi hệ thống máy chủ',
  502: 'Máy chủ trung gian gặp sự cố',
  503: 'Hệ thống tạm thời bảo trì',
  504: 'Máy chủ phản hồi quá lâu',
}

const DEFAULT_MESSAGES: Record<number, string> = {
  400: 'Dữ liệu gửi lên chưa đúng định dạng hoặc thiếu thông tin bắt buộc.',
  401: 'Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.',
  403: 'Tài khoản của bạn chưa được cấp quyền truy cập tài nguyên hoặc thực hiện thao tác này.',
  404: 'Nội dung, trang hoặc tài nguyên bạn yêu cầu không tồn tại hoặc bạn không có quyền xem.',
  405: 'Phương thức yêu cầu không được hệ thống hỗ trợ cho đường dẫn này.',
  408: 'Máy chủ không phản hồi kịp thời gian quy định. Vui lòng thử lại.',
  409: 'Dữ liệu đã bị thay đổi bởi thao tác khác hoặc bị trùng lặp. Vui lòng tải lại và kiểm tra.',
  422: 'Dữ liệu gửi lên không đáp ứng quy tắc nghiệp vụ của hệ thống.',
  429: 'Bạn gửi quá nhiều yêu cầu trong thời gian ngắn. Vui lòng đợi ít phút rồi thử lại.',
  500: 'Máy chủ gặp lỗi nội bộ khi xử lý yêu cầu. Vui lòng thử lại sau hoặc liên hệ quản trị viên.',
  502: 'Không thể kết nối ổn định tới máy chủ xử lý. Vui lòng thử lại sau ít phút.',
  503: 'Dịch vụ hiện đang tạm ngưng hoặc quá tải. Vui lòng thử lại sau.',
  504: 'Kết nối tới máy chủ bị quá thời gian chờ. Vui lòng thử lại.',
}

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0

const extractFirstValidationError = (errors: unknown): string | undefined => {
  if (!errors) return undefined

  if (Array.isArray(errors)) {
    for (const item of errors) {
      if (isNonEmptyString(item)) return item.trim()
      if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>
        const text = obj.description ?? obj.Description ?? obj.message ?? obj.Message ?? obj.errorMessage
        if (isNonEmptyString(text)) return text.trim()
      }
    }
    return undefined
  }

  if (typeof errors === 'object') {
    const entries = Object.entries(errors as Record<string, unknown>)
    const messages: string[] = []
    for (const [, val] of entries) {
      if (Array.isArray(val)) {
        for (const msg of val) {
          if (isNonEmptyString(msg)) messages.push(msg.trim())
        }
      } else if (isNonEmptyString(val)) {
        messages.push(val.trim())
      }
    }
    if (messages.length > 0) {
      return messages.slice(0, 3).join(' ')
    }
  }

  return undefined
}

const isGenericAxiosMessage = (msg?: string): boolean => {
  if (!msg) return true
  const trimmed = msg.trim()
  return (
    trimmed.length === 0 ||
    /^Request failed with status code \d+$/i.test(trimmed) ||
    /^Network Error$/i.test(trimmed) ||
    /^timeout of \d+ms exceeded$/i.test(trimmed) ||
    trimmed === 'Forbidden' ||
    trimmed === 'Unauthorized' ||
    trimmed === 'Not Found'
  )
}

export const getDefaultErrorTitle = (status?: number): string => {
  if (status && DEFAULT_TITLES[status]) return DEFAULT_TITLES[status]
  if (status && status >= 500) return DEFAULT_TITLES[500]
  return 'Đã xảy ra lỗi'
}

export const getDefaultErrorMessage = (status?: number): string => {
  if (status && DEFAULT_MESSAGES[status]) return DEFAULT_MESSAGES[status]
  if (status && status >= 500) return DEFAULT_MESSAGES[500]
  return 'Đã xảy ra lỗi không mong muốn trong quá trình xử lý. Vui lòng thử lại.'
}

/**
 * Trích xuất đầy đủ mã lỗi, thông báo chính xác và chi tiết từ bất kỳ lỗi Axios / API / JS nào.
 */
export const extractApiErrorInfo = (error: unknown): ErrorContextPayload => {
  if (!error || typeof error !== 'object') {
    return {
      title: 'Đã xảy ra lỗi',
      message: isNonEmptyString(error) ? error : getDefaultErrorMessage(),
      timestamp: Date.now(),
    }
  }

  const axiosErr = error as AxiosError<Record<string, unknown>> & { apiError?: ErrorContextPayload }

  // Nếu axiosClient đã chuẩn hóa sẵn
  if (axiosErr.apiError && isNonEmptyString(axiosErr.apiError.message)) {
    return axiosErr.apiError
  }

  const response = axiosErr.response
  const status = response?.status
  const rawData = response?.data
  const data = rawData && typeof rawData === 'object' ? (rawData as Record<string, unknown>) : undefined
  const nestedError =
    data?.error && typeof data.error === 'object'
      ? (data.error as Record<string, unknown>)
      : undefined

  const path =
    (isNonEmptyString(data?.path) ? data?.path : undefined) ||
    axiosErr.config?.url ||
    (typeof window !== 'undefined' ? window.location.pathname : undefined)

  const method = axiosErr.config?.method?.toUpperCase()

  const code =
    (isNonEmptyString(data?.code) ? data.code : undefined) ||
    (isNonEmptyString(data?.errorCode) ? data.errorCode : undefined) ||
    (isNonEmptyString(nestedError?.code) ? nestedError.code : undefined) ||
    (isNonEmptyString(nestedError?.Code) ? nestedError.Code : undefined) ||
    (isNonEmptyString(axiosErr.code) ? axiosErr.code : undefined)

  const traceId = isNonEmptyString(data?.traceId) ? data.traceId : undefined

  // Lỗi mạng / timeout (không nhận được response từ máy chủ)
  if (!response) {
    if (axiosErr.code === 'ECONNABORTED') {
      return {
        status: 408,
        code: 'NETWORK.TIMEOUT',
        title: DEFAULT_TITLES[408],
        message: 'Kết nối tới máy chủ bị quá thời gian chờ. Vui lòng kiểm tra mạng và thử lại.',
        detail: path ? `Yêu cầu ${method || 'HTTP'} ${path} không nhận được phản hồi kịp thời.` : undefined,
        path,
        method,
        timestamp: Date.now(),
      }
    }

    if (axiosErr.code === 'ERR_NETWORK' || axiosErr.message === 'Network Error') {
      return {
        status: 503,
        code: 'NETWORK.UNAVAILABLE',
        title: 'Không thể kết nối tới máy chủ',
        message: 'Không thể kết nối tới máy chủ hệ thống. Vui lòng kiểm tra kết nối mạng hoặc trạng thái hệ thống.',
        detail: path ? ' Không thể gửi yêu cầu ': undefined ,
        path,
        method,
        timestamp: Date.now(),
      }
    }

    const fallbackMsg = !isGenericAxiosMessage(axiosErr.message)
      ? axiosErr.message
      : getDefaultErrorMessage()

    return {
      code,
      title: 'Đã xảy ra lỗi',
      message: fallbackMsg,
      path,
      method,
      timestamp: Date.now(),
    }
  }

  const validationMsg = extractFirstValidationError(data?.errors)

  const rawStr = typeof rawData === 'string' ? (rawData as string) : ''
  const rawStringBody =
    rawStr.trim().length > 0 && rawStr.trim().length < 500
      ? rawStr.trim()
      : undefined

  const candidates = [
    data?.message,
    data?.Message,
    nestedError?.description,
    nestedError?.Description,
    nestedError?.message,
    data?.description,
    data?.Description,
    validationMsg,
    data?.detail,
    data?.title,
    rawStringBody,
  ]

  let primaryMessage = candidates.find(
    (c): c is string => isNonEmptyString(c) && !isGenericAxiosMessage(c),
  )

  // Nếu BE trả message chung chung như "Dữ liệu không hợp lệ." kèm chi tiết validation errors -> ưu tiên hiển thị cụ thể hơn
  let detail: string | undefined = isNonEmptyString(data?.detail) ? data.detail.trim() : undefined

  if (primaryMessage && validationMsg && validationMsg !== primaryMessage) {
    detail = detail ? `${detail} — ${validationMsg}` : validationMsg
  }

  if (!primaryMessage) {
    primaryMessage = getDefaultErrorMessage(status)
  }

  // Với lỗi 403, ẩn chi tiết mã quyền / mã vai trò nội bộ (vd: USER.VIEW, SUPER_ADMIN...) khỏi giao diện người dùng
  if (status === 403) {
    primaryMessage = primaryMessage
      .replace(/\s*\((?:thiếu quyền|yêu cầu quyền|yêu cầu vai trò)\s*:[^)]*\)/gi, '')
      .trim()

    if (!primaryMessage) {
      primaryMessage = DEFAULT_MESSAGES[403]
    }

    if (
      detail &&
      /(?:chưa được cấp quyền|dành cho các vai trò|yêu cầu một trong các|thiếu quyền|yêu cầu quyền|yêu cầu vai trò)/i.test(
        detail,
      )
    ) {
      detail = 'Vui lòng liên hệ quản trị viên nếu bạn cần được hỗ trợ.'
    }
  }

  if (detail && detail === primaryMessage) {
    detail = undefined
  }

  return {
    status,
    code,
    title: getDefaultErrorTitle(status),
    message: primaryMessage,
    detail,
    path,
    method,
    traceId,
    timestamp: Date.now(),
  }
}

export const saveLastErrorContext = (payload: ErrorContextPayload): void => {
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...payload,
        timestamp: payload.timestamp ?? Date.now(),
      }),
    )
  } catch {
    // Ignore storage quota/private mode errors
  }
}

export const getLastErrorContext = (expectedStatus?: number): ErrorContextPayload | null => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as ErrorContextPayload
    if (parsed.timestamp && Date.now() - parsed.timestamp > CONTEXT_TTL_MS) {
      sessionStorage.removeItem(STORAGE_KEY)
      return null
    }
    if (expectedStatus && parsed.status && parsed.status !== expectedStatus) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export const clearLastErrorContext = (): void => {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore
  }
}
