/**
 * Cấu hình tập trung duy nhất cho toàn bộ API & SignalR Realtime Hub của Frontend.
 * Mặc định trỏ tới Backend production trên VPS: https://api.minhhiep2534.id.vn
 * Có thể ghi đè qua biến môi trường VITE_API_BASE_URL (vd: http://localhost:5000 trong .env.local khi dev local).
 */

const rawApiBaseUrl = (
  import.meta.env.VITE_API_BASE_URL || 'https://api.minhhiep2534.id.vn'
).trim()

/** Base URL cho Axios / REST API (đã chuẩn hóa bỏ dấu '/' dư ở cuối) */
export const API_BASE_URL = rawApiBaseUrl.replace(/\/+$/, '')

/** Origin gốc của Backend (bỏ hậu tố /api hoặc /api/v1 nếu có) để kết nối SignalR Hub */
export const API_ORIGIN = (() => {
  const withoutApiSuffix = API_BASE_URL.replace(/\/api(\/v\d+)?$/i, '')
  try {
    return new URL(withoutApiSuffix, window.location.origin).origin
  } catch {
    return withoutApiSuffix
  }
})()

/** Đường dẫn kết nối SignalR Hub dùng chung cho Chat, Notification và Project/Kanban Realtime */
export const CHAT_HUB_URL = `${API_ORIGIN}/hubs/chat`

