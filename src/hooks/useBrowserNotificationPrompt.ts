import { useEffect } from 'react'
import { authStorage } from 'src/services/authStorage'
import { webPushService } from 'src/services/webPushService'

/**
 * Quản lý hộp hỏi quyền thông báo mặc định của trình duyệt sau khi đăng nhập:
 * - Nếu Notification.permission === 'default': chờ lần bấm chuột / nhấn phím đầu tiên
 *   (user gesture thật để Chrome/Edge/Firefox/Safari bung hộp thoại Cho phép / Chặn rõ ràng),
 *   sau khi người dùng bấm Cho phép sẽ tự chạy đăng ký nhận thông báo (registerAndSubscribe).
 * - Nếu Notification.permission === 'granted': đồng bộ ngầm lại subscription nếu tài khoản đang bật.
 * - Nếu Notification.permission === 'denied': không hỏi lại.
 */
export function useBrowserNotificationPrompt() {
  useEffect(() => {
    if (!authStorage.isAuthenticated()) return
    if (typeof window === 'undefined' || typeof Notification === 'undefined') return

    if (Notification.permission === 'granted') {
      void webPushService.resubscribeIfEligible()
      return
    }

    if (Notification.permission !== 'default') return

    let disposed = false
    let requesting = false

    const removeGestureListeners = () => {
      window.removeEventListener('pointerdown', handleFirstInteraction)
      window.removeEventListener('keydown', handleFirstInteraction)
    }

    function handleFirstInteraction() {
      removeGestureListeners()
      if (disposed || requesting) return
      if (typeof Notification === 'undefined' || Notification.permission !== 'default') return

      requesting = true
      void Notification.requestPermission()
        .then(async (permission) => {
          if (!disposed && permission === 'granted') {
            try {
              await webPushService.registerAndSubscribe()
              window.dispatchEvent(new Event('webpush:status-changed'))
            } catch {
              // Bỏ qua nếu máy chủ chưa bật thông báo đẩy hoặc lỗi mạng tạm thời
            }
          }
        })
        .catch(() => {
          // Bỏ qua nếu trình duyệt từ chối lời gọi
        })
        .finally(() => {
          requesting = false
        })
    }

    window.addEventListener('pointerdown', handleFirstInteraction, { once: true })
    window.addEventListener('keydown', handleFirstInteraction, { once: true })

    return () => {
      disposed = true
      removeGestureListeners()
    }
  }, [])
}
