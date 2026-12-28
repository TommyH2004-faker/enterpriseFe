import toast from 'react-hot-toast'

type ToastKind = 'error' | 'success' | 'loading'

const CONTENT_DEDUPE_WINDOW_MS = 1500
const GLOBAL_HTTP_BURST_SUPPRESS_MS = 450

let installed = false
let rawError: typeof toast.error = toast.error.bind(toast)
let rawSuccess: typeof toast.success = toast.success.bind(toast)
let rawLoading: typeof toast.loading = toast.loading.bind(toast)

const recentToasts = new Map<string, { at: number; id: string }>()
let lastGlobalHttpErrorAt = 0
let lastGlobalHttpErrorToastId = ''

function normalizeMessage(message: unknown): string | null {
  if (typeof message !== 'string') return null
  const normalized = message.trim().replace(/\s+/g, ' ').toLowerCase()
  return normalized.length > 0 ? normalized : null
}

function stableHash(input: string): string {
  let hash = 5381
  for (let i = 0; i < input.length; i += 1) {
    hash = ((hash << 5) + hash) ^ input.charCodeAt(i)
  }
  return (hash >>> 0).toString(36)
}

function pruneOldEntries(now: number) {
  if (recentToasts.size < 40) return
  recentToasts.forEach((entry, key) => {
    if (now - entry.at > CONTENT_DEDUPE_WINDOW_MS * 2) {
      recentToasts.delete(key)
    }
  })
}

function emitWithDedupe<T extends typeof toast.error>(
  kind: ToastKind,
  rawFn: T,
  message: Parameters<T>[0],
  options?: Parameters<T>[1],
  isGlobalHttpError = false,
): string {
  const now = Date.now()
  pruneOldEntries(now)

  // Nếu axiosClient vừa hiển thị lỗi HTTP toàn cục cho cú click này,
  // chặn các toast.error dự phòng từ khối catch/ToastAlert ngay sau đó.
  if (
    kind === 'error' &&
    !isGlobalHttpError &&
    lastGlobalHttpErrorAt > 0 &&
    now - lastGlobalHttpErrorAt <= GLOBAL_HTTP_BURST_SUPPRESS_MS
  ) {
    return lastGlobalHttpErrorToastId
  }

  const normalized = normalizeMessage(message)
  if (normalized) {
    const key = `${kind}:${normalized}`
    const prev = recentToasts.get(key)
    if (prev && now - prev.at <= CONTENT_DEDUPE_WINDOW_MS) {
      if (isGlobalHttpError) {
        lastGlobalHttpErrorAt = now
        lastGlobalHttpErrorToastId = prev.id
      }
      return prev.id
    }

    const effectiveOptions = options?.id
      ? options
      : { ...(options || {}), id: `dedupe-${kind}-${stableHash(normalized)}` }

    const toastId = rawFn(message, effectiveOptions)
    recentToasts.set(key, { at: now, id: toastId })
    if (isGlobalHttpError) {
      lastGlobalHttpErrorAt = now
      lastGlobalHttpErrorToastId = toastId
    }
    return toastId
  }

  const toastId = rawFn(message, options)
  if (isGlobalHttpError) {
    lastGlobalHttpErrorAt = now
    lastGlobalHttpErrorToastId = toastId
  }
  return toastId
}

/**
 * Hiển thị thông báo lỗi HTTP toàn cục từ axiosClient và kích hoạt khóa chống trùng
 * trong 450ms để các khối catch/ToastAlert phía caller không bắn thêm toast thứ 2.
 */
export function emitGlobalHttpErrorToast(message: string, id?: string): string {
  installToastDedupe()
  return emitWithDedupe('error', rawError, message, id ? { id } : undefined, true)
}

/**
 * Cài đặt lớp chống trùng thông báo toàn cục cho react-hot-toast (idempotent).
 * Đảm bảo mỗi thao tác/click chỉ hiện duy nhất 1 thông báo giống nhau.
 */
export function installToastDedupe(): void {
  if (installed) return
  installed = true

  rawError = toast.error.bind(toast)
  rawSuccess = toast.success.bind(toast)
  rawLoading = toast.loading.bind(toast)

  toast.error = ((message, options) =>
    emitWithDedupe('error', rawError, message, options, false)) as typeof toast.error

  toast.success = ((message, options) =>
    emitWithDedupe('success', rawSuccess, message, options, false)) as typeof toast.success

  toast.loading = ((message, options) =>
    emitWithDedupe('loading', rawLoading, message, options, false)) as typeof toast.loading
}
