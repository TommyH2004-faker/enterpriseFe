import React, { useEffect, useState } from 'react'
import { CButton, CSpinner } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilBell, cilX } from '@coreui/icons'
import toast from 'react-hot-toast'
import { authStorage } from 'src/services/authStorage'
import { webPushService } from 'src/services/webPushService'

const getDismissKey = (userId: string) => `etm_push_prompt_dismissed_${userId || 'anon'}`

const WebPushPromptBanner: React.FC = () => {
  const [visible, setVisible] = useState(false)
  const [enabling, setEnabling] = useState(false)

  useEffect(() => {
    let cancelled = false

    const checkEligibility = async () => {
      if (!authStorage.isAuthenticated()) return
      if (webPushService.getEnvironmentState() !== 'ready') return
      if (typeof Notification === 'undefined' || Notification.permission === 'denied') return

      const userId = authStorage.getCurrentUserId()
      try {
        if (sessionStorage.getItem(getDismissKey(userId)) === '1') return
      } catch {
        // Bỏ qua nếu trình duyệt chặn storage
      }

      try {
        const settings = await webPushService.getNotificationSettings()
        const isEnabled = Boolean(
          settings.pushNotificationEnabled && settings.hasActivePushSubscription,
        )
        if (!cancelled && settings.webPushConfigured && !isEnabled) {
          setVisible(true)
        } else if (!cancelled) {
          setVisible(false)
        }
      } catch {
        // Không hiện banner nếu không kiểm tra được trạng thái
      }
    }

    const timer = window.setTimeout(() => {
      void checkEligibility()
    }, 800)

    const handleStatusChanged = () => {
      void checkEligibility()
    }
    window.addEventListener('webpush:status-changed', handleStatusChanged)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
      window.removeEventListener('webpush:status-changed', handleStatusChanged)
    }
  }, [])

  const markDismissed = () => {
    const userId = authStorage.getCurrentUserId()
    try {
      sessionStorage.setItem(getDismissKey(userId), '1')
    } catch {
      // Bỏ qua
    }
    setVisible(false)
  }

  const handleEnable = async () => {
    setEnabling(true)
    try {
      await webPushService.registerAndSubscribe()
      window.dispatchEvent(new Event('webpush:status-changed'))
      toast.success('Đã bật thông báo trên trình duyệt!')
      setVisible(false)
    } catch (err: any) {
      // Nếu người dùng bấm Chặn/Từ chối thì ẩn banner và giữ nguyên trạng thái chưa bật trong Cài đặt
      markDismissed()
      if (typeof Notification !== 'undefined' && Notification.permission === 'denied') {
        toast('Bạn đã tắt quyền thông báo. Bạn vẫn có thể bật lại bất kỳ lúc nào trong phần Cài đặt.')
      } else if (err?.message) {
        toast(err.message)
      }
    } finally {
      setEnabling(false)
    }
  }

  if (!visible) return null

  return (
    <div
      className="mx-2 mx-sm-3 mx-xl-4 mb-3 px-3 py-2 rounded-3 border border-primary border-opacity-25 bg-primary bg-opacity-10 d-flex flex-wrap align-items-center justify-content-between gap-2"
      role="region"
      aria-label="Gợi ý bật thông báo trên trình duyệt"
    >
      <div className="d-flex align-items-center gap-2 small text-body">
        <span
          className="rounded-circle bg-primary text-white d-inline-flex align-items-center justify-content-center flex-shrink-0"
          style={{ width: 28, height: 28 }}
        >
          <CIcon icon={cilBell} size="sm" />
        </span>
        <span>
          <strong>Bật thông báo trên trình duyệt</strong> để nhận ngay nhắc việc, phản hồi và tin nhắn mới kể cả khi bạn không mở trang.
        </span>
      </div>

      <div className="d-flex align-items-center gap-2 ms-auto">
        <CButton
          color="primary"
          size="sm"
          className="fw-medium px-3"
          disabled={enabling}
          onClick={() => void handleEnable()}
        >
          {enabling ? (
            <>
              <CSpinner size="sm" className="me-1" />
              Đang bật...
            </>
          ) : (
            'Cho phép thông báo'
          )}
        </CButton>
        <CButton
          color="secondary"
          variant="ghost"
          size="sm"
          disabled={enabling}
          onClick={markDismissed}
          aria-label="Để sau"
        >
          <CIcon icon={cilX} size="sm" />
        </CButton>
      </div>
    </div>
  )
}

export default WebPushPromptBanner
