import axiosClient from '../api/axiosClient'

export interface NotificationSettingsResponse {
  pushNotificationEnabled: boolean
  hasActivePushSubscription: boolean
  activePushSubscriptions: number
  webPushConfigured: boolean
  taskReminderEnabled: boolean
  projectNotificationEnabled: boolean
  mentionNotificationEnabled: boolean
  message?: string
}

export interface UpdateNotificationSettingsPayload {
  pushNotificationEnabled: boolean
  taskReminderEnabled: boolean
  projectNotificationEnabled: boolean
  mentionNotificationEnabled: boolean
}

export type PushEnvironmentState =
  | 'ready'
  | 'unsupported'
  | 'denied'
  | 'ios_needs_homescreen'

function urlB64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
}

function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)
  )
}

export const webPushService = {
  isPushSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window
    )
  },

  getEnvironmentState(): PushEnvironmentState {
    if (isIosDevice() && !isStandalonePwa()) {
      return 'ios_needs_homescreen'
    }
    if (!this.isPushSupported()) {
      return 'unsupported'
    }
    if (Notification.permission === 'denied') {
      return 'denied'
    }
    return 'ready'
  },

  async getPublicKey(): Promise<{ publicKey: string; configured: boolean }> {
    const res = await axiosClient.get<{ publicKey: string; configured: boolean }>(
      '/api/push/public-key',
    )
    return res.data
  },

  async getStatus(): Promise<{
    configured: boolean
    activeSubscriptions: number
    hasActiveSubscription: boolean
  }> {
    const res = await axiosClient.get<{
      configured: boolean
      activeSubscriptions: number
      hasActiveSubscription: boolean
    }>('/api/push/status')
    return res.data
  },

  async getNotificationSettings(): Promise<NotificationSettingsResponse> {
    const res = await axiosClient.get<NotificationSettingsResponse>('/api/notifications/settings')
    return res.data
  },

  async updateNotificationSettings(
    payload: UpdateNotificationSettingsPayload,
  ): Promise<NotificationSettingsResponse> {
    const res = await axiosClient.put<NotificationSettingsResponse>(
      '/api/notifications/settings',
      payload,
    )
    return res.data
  },

  async registerAndSubscribe(): Promise<boolean> {
    const env = this.getEnvironmentState()
    if (env === 'ios_needs_homescreen') {
      throw new Error(
        'Trên iOS Safari, hãy nhấn nút Chia sẻ → "Thêm vào Màn hình chính" rồi mở ứng dụng từ biểu tượng ngoài màn hình để bật thông báo đẩy.',
      )
    }
    if (env === 'unsupported') {
      throw new Error('Trình duyệt hiện tại không hỗ trợ Web Push Notification.')
    }
    if (env === 'denied') {
      throw new Error(
        'Quyền thông báo đang bị trình duyệt chặn. Vui lòng mở cài đặt trang web (biểu tượng ổ khóa) để cho phép lại.',
      )
    }

    const permission = await Notification.requestPermission()
    if (permission !== 'granted') {
      throw new Error('Bạn đã từ chối cấp quyền thông báo trình duyệt.')
    }

    const { publicKey, configured } = await this.getPublicKey()
    if (!configured || !publicKey) {
      throw new Error(
        'Máy chủ chưa cấu hình khóa VAPID cho Web Push. Vui lòng liên hệ quản trị viên hệ thống.',
      )
    }

    // Đảm bảo sw.js đã đăng ký và sẵn sàng
    await navigator.serviceWorker.register('/sw.js')
    const registration = await navigator.serviceWorker.ready
    const convertedVapidKey = urlB64ToUint8Array(publicKey)

    let subscription = await registration.pushManager.getSubscription()
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedVapidKey,
      })
    }

    const subJson = subscription.toJSON()
    if (!subJson.endpoint || !subJson.keys?.p256dh || !subJson.keys?.auth) {
      throw new Error('Không thể đọc khóa đăng ký từ trình duyệt.')
    }

    await axiosClient.post('/api/push/subscribe', {
      endpoint: subJson.endpoint,
      p256dh: subJson.keys.p256dh,
      auth: subJson.keys.auth,
    })
    return true
  },

  async unsubscribe(): Promise<boolean> {
    let endpoint: string | undefined
    if (this.isPushSupported()) {
      const registration = await navigator.serviceWorker.getRegistration('/sw.js')
      const subscription = await registration?.pushManager.getSubscription()
      if (subscription) {
        endpoint = subscription.endpoint
        await subscription.unsubscribe()
      }
    }

    await axiosClient.post('/api/push/unsubscribe', { endpoint })
    return true
  },

  async sendTestPush(title?: string, message?: string): Promise<boolean> {
    const res = await axiosClient.post<{ success: boolean; message: string }>(
      '/api/notifications/push/test',
      { title, message },
    )
    return res.data.success
  },
}

export default webPushService
