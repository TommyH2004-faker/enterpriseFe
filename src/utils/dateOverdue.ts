const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000

/**
 * Lấy ngày hiện tại dạng 'YYYY-MM-DD' theo múi giờ Việt Nam (UTC+7),
 * độc lập với múi giờ hệ điều hành của trình duyệt.
 */
export function getTodayVietnamYmd(now: Date = new Date()): string {
  return new Date(now.getTime() + VIETNAM_OFFSET_MS).toISOString().slice(0, 10)
}

/**
 * Chuẩn hóa chuỗi ngày (ISO hoặc YYYY-MM-DD) sang 'YYYY-MM-DD'.
 */
export function extractYmd(value?: string | null): string | null {
  if (!value) return null
  const trimmed = value.trim()
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed)
  if (match) return match[1]
  const parsed = new Date(trimmed)
  if (Number.isNaN(parsed.getTime())) return null
  return new Date(parsed.getTime() + VIETNAM_OFFSET_MS).toISOString().slice(0, 10)
}

/**
 * Quy tắc quá hạn thống nhất (giờ Việt Nam UTC+7, date-only):
 * - Chỉ quá hạn từ NGÀY HÔM SAU của hạn (dueDateYmd < todayVietnamYmd).
 * - Đúng ngày hạn vẫn chưa quá hạn.
 * - Công việc đã Done (isDone = true) không bao giờ quá hạn.
 */
export function isDueDateOverdue(
  dueDate?: string | null,
  isDone = false,
  now: Date = new Date(),
): boolean {
  if (isDone) return false
  const dueYmd = extractYmd(dueDate)
  if (!dueYmd) return false
  return dueYmd < getTodayVietnamYmd(now)
}
