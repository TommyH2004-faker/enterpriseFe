import { useEffect } from 'react'
import { authStorage } from 'src/services/authStorage'
import { webPushService } from 'src/services/webPushService'

/**
 * Tự động gọi hộp hỏi quyền thông báo mặc định của trình duyệt sau khi đăng nhập
 * khi Notification.permission === 'default'.
 * - Đã 'granted' hoặc 'denied' thì không hỏi nữa.
 * - Nếu trình duyệt từ chối tự hỏi (cần thao tác người dùng như Safari/Firefox),
 *   sẽ gọi lại ở lần người dùng bấm chuột / nhấn phím đầu tiên.
 * - Sau khi người dùng bấm Cho phép, tự chạy tiếp đăng ký nhận thông báo (registerAndSubscribe).
 */
export function useBrowserNotificationPrompt() {
  useEffect(() => {
    if (!authStorage.isAuthenticated()) return
    if (typeof window === 'undefined' || typeof Notification === 'undefined') return
    if (Notification.permission !== 'default') return

    let disposed = false
    let requesting = false
    let completed = false

    const removeGestureListeners = () => {
      window.removeEventListener('pointerdown', handleFirstInteraction)
      window.removeEventListener('keydown', handleFirstInteraction)
    }

    const triggerPermissionAndSubscribe = async (fromUserGesture: boolean) => {
      if (disposed || completed || requesting) return
      if (typeof Notification === 'undefined' || Notification.permission !== 'default') {
        completed = true
        removeGestureListeners()
        return
      }

      requesting = true
      try {
        const permission = await Notification.requestPermission()
        completed = true
        removeGestureListeners()

        if (!disposed && permission === 'granted') {
          try {
            await webPushService.registerAndSubscribe()
            window.dispatchEvent(new Event('webpush:status-changed'))
          } catch {
            // Backend chưa bật/cấu hình Web Push hoặc lỗi mạng tạm thời — không làm phiền người dùng
          }
        }
      } catch {
        // Một số trình duyệt chặn requestPermission() ngoài user gesture -> chờ lần bấm đầu tiên
        if (!fromUserGesture && !disposed && Notification.permission === 'default') {
          window.addEventListener('pointerdown', handleFirstInteraction, { once: true })
          window.addEventListener('keydown', handleFirstInteraction, { once: true })
        }
      } finally {
        requesting = false
      }
    }

    function handleFirstInteraction() {
      removeGestureListeners()
      void triggerPermissionAndSubscribe(true)
    }

    // Thử gọi hộp hỏi quyền mặc định của trình duyệt ngay sau khi vào app
    void triggerPermissionAndSubscribe(false)

    // Dự phòng nếu trình duyệt bỏ qua âm thầm khi chưa có thao tác người dùng
    const fallbackTimer = window.setTimeout(() => {
      if (!disposed && !completed && !requesting && Notification.permission === 'default') {
        window.addEventListener('pointerdown', handleFirstInteraction, { once: true })
        window.addEventListener('keydown', handleFirstInteraction, { once: true })
      }
    }, 1000)

    return () => {
      disposed = true
      window.clearTimeout(fallbackTimer)
      removeGestureListeners()
    }
  }, [])
}
