import React, { useCallback, useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import {
  CAlert,
  CBadge,
  CButton,
  CCard,
  CCardBody,
  CCardHeader,
  CCol,
  CForm,
  CFormCheck,
  CFormInput,
  CFormLabel,
  CFormSelect,
  CNav,
  CNavItem,
  CNavLink,
  CRow,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
  useColorModes,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import {
  cilBell,
  cilContrast,
  cilGlobeAlt,
  cilHistory,
  cilMonitor,
  cilMoon,
  cilReload,
  cilSun,
  cilUser,
} from '@coreui/icons'
import toast from 'react-hot-toast'

import ProfilePage from '../pages/ProfilePage/ProfilePage'
import profileService from '../../services/profileService'
import type { LoginHistoryItem } from '../../types/profile'
import webPushService, {
  NotificationSettingsResponse,
  PushEnvironmentState,
} from '../../services/webPushService'

type SettingsTab = 'profile' | 'notifications' | 'appearance' | 'security'
type AppLanguage = 'vi' | 'en'
type ThemeMode = 'light' | 'dark' | 'auto'

const LANGUAGE_STORAGE_KEY = 'app_language'
const THEME_STORAGE_KEY = 'coreui-free-react-admin-template-theme'

const getSavedLanguage = (): AppLanguage => {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY)
    return saved === 'en' ? 'en' : 'vi'
  } catch {
    return 'vi'
  }
}

const parseUserAgent = (ua?: string | null): { browser: string; device: string } => {
  if (!ua || !ua.trim()) {
    return { browser: 'Không xác định', device: 'Không xác định' }
  }

  let browser = 'Trình duyệt khác'
  if (/Edg\//i.test(ua)) {
    const ver = ua.match(/Edg\/([\d.]+)/i)?.[1]?.split('.')[0]
    browser = ver ? `Microsoft Edge ${ver}` : 'Microsoft Edge'
  } else if (/OPR\/|Opera/i.test(ua)) {
    const ver = ua.match(/(?:OPR|Opera)\/([\d.]+)/i)?.[1]?.split('.')[0]
    browser = ver ? `Opera ${ver}` : 'Opera'
  } else if (/Firefox\//i.test(ua)) {
    const ver = ua.match(/Firefox\/([\d.]+)/i)?.[1]?.split('.')[0]
    browser = ver ? `Firefox ${ver}` : 'Firefox'
  } else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) {
    const ver = ua.match(/Chrome\/([\d.]+)/i)?.[1]?.split('.')[0]
    browser = ver ? `Chrome ${ver}` : 'Chrome'
  } else if (/Safari\//i.test(ua) && !/Chrome/i.test(ua)) {
    const ver = ua.match(/Version\/([\d.]+)/i)?.[1]?.split('.')[0]
    browser = ver ? `Safari ${ver}` : 'Safari'
  } else if (/PostmanRuntime/i.test(ua)) {
    browser = 'Postman'
  } else if (/curl\//i.test(ua)) {
    browser = 'cURL / CLI'
  } else if (/PowerShell/i.test(ua)) {
    browser = 'PowerShell'
  }

  let device = 'Máy tính / Thiết bị khác'
  if (/iPhone/i.test(ua)) device = 'iPhone (iOS)'
  else if (/iPad/i.test(ua)) device = 'iPad (iPadOS)'
  else if (/Android/i.test(ua)) device = 'Android'
  else if (/Windows NT 10\.0/i.test(ua)) device = 'Windows 10/11'
  else if (/Windows NT/i.test(ua)) device = 'Windows'
  else if (/Macintosh|Mac OS X/i.test(ua)) device = 'macOS'
  else if (/Linux/i.test(ua)) device = 'Linux'

  return { browser, device }
}

const formatIpAddress = (ip?: string | null): string => {
  if (!ip) return 'Không xác định'
  const trimmed = ip.trim()
  if (trimmed === '::1' || trimmed === '::ffff:127.0.0.1' || trimmed === '127.0.0.1') {
    return '127.0.0.1 (Localhost)'
  }
  return trimmed.replace(/^::ffff:/i, '')
}

const formatDateTime = (iso: string, lang: AppLanguage): string => {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString(lang === 'en' ? 'en-US' : 'vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

const COPY = {
  vi: {
    pageTitle: 'Cài đặt Hệ thống',
    pageSubtitle: 'Quản lý hồ sơ cá nhân, mật khẩu, thông báo, giao diện và lịch sử đăng nhập',
    tabs: {
      profile: 'Hồ sơ & Mật khẩu',
      notifications: 'Thông báo',
      appearance: 'Giao diện & Ngôn ngữ',
      security: 'Lịch sử đăng nhập',
    },
    appearanceTitle: 'Giao diện & Ngôn ngữ',
    themeLabel: 'Chế độ hiển thị (Theme)',
    themeHint: 'Thay đổi chế độ sáng/tối áp dụng ngay trên toàn bộ ứng dụng và đồng bộ với thanh tiêu đề.',
    themes: {
      light: { title: 'Sáng (Light)', desc: 'Giao diện sáng rõ ban ngày' },
      dark: { title: 'Tối (Dark)', desc: 'Giảm mỏi mắt trong môi trường tối' },
      auto: { title: 'Tự động (Auto)', desc: 'Theo cài đặt hệ điều hành' },
    },
    languageLabel: 'Ngôn ngữ hiển thị',
    languageHint: 'Lựa chọn ngôn ngữ được lưu trên trình duyệt và áp dụng cho định dạng ngày giờ, nhãn cài đặt.',
    saveAppearance: 'Lưu tùy chọn giao diện & ngôn ngữ',
    savedAppearanceToast: 'Đã lưu cài đặt giao diện và ngôn ngữ!',
    loginHistoryTitle: 'Lịch sử đăng nhập',
    loginHistorySub: 'Theo dõi các phiên đăng nhập gần đây của tài khoản hiện tại',
    fromDate: 'Từ ngày',
    toDate: 'Đến ngày',
    clearFilter: 'Xóa lọc',
    refresh: 'Làm mới',
    loadingHistory: 'Đang tải lịch sử đăng nhập...',
    emptyHistory: 'Chưa có dữ liệu lịch sử đăng nhập phù hợp với bộ lọc.',
    colTime: 'Thời gian',
    colIp: 'Địa chỉ IP',
    colBrowser: 'Trình duyệt',
    colDevice: 'Thiết bị',
    colStatus: 'Trạng thái',
    statusSuccess: 'Thành công',
    statusFailed: 'Thất bại',
    prevPage: 'Trang trước',
    nextPage: 'Trang sau',
    totalRecords: (n: number) => `Tổng cộng ${n} lượt đăng nhập`,
  },
  en: {
    pageTitle: 'System Settings',
    pageSubtitle: 'Manage your personal profile, password, notifications, appearance and login history',
    tabs: {
      profile: 'Profile & Password',
      notifications: 'Notifications',
      appearance: 'Appearance & Language',
      security: 'Login History',
    },
    appearanceTitle: 'Appearance & Language',
    themeLabel: 'Display Theme',
    themeHint: 'Theme changes apply immediately across the application and stay synced with the top header.',
    themes: {
      light: { title: 'Light Mode', desc: 'Bright and clear interface' },
      dark: { title: 'Dark Mode', desc: 'Easier on the eyes in low light' },
      auto: { title: 'Auto (System)', desc: 'Follow your OS appearance setting' },
    },
    languageLabel: 'Display Language',
    languageHint: 'Your language preference is saved locally and updates date/time formatting and settings labels.',
    saveAppearance: 'Save appearance & language',
    savedAppearanceToast: 'Appearance and language preferences saved!',
    loginHistoryTitle: 'Login History',
    loginHistorySub: 'Review recent sign-in attempts for your account',
    fromDate: 'From date',
    toDate: 'To date',
    clearFilter: 'Clear filter',
    refresh: 'Refresh',
    loadingHistory: 'Loading login history...',
    emptyHistory: 'No login history records match your current filter.',
    colTime: 'Time',
    colIp: 'IP Address',
    colBrowser: 'Browser',
    colDevice: 'Device',
    colStatus: 'Status',
    statusSuccess: 'Success',
    statusFailed: 'Failed',
    prevPage: 'Previous',
    nextPage: 'Next',
    totalRecords: (n: number) => `Total ${n} login records`,
  },
} as const

const Settings: React.FC = () => {
  const dispatch = useDispatch()
  const [searchParams, setSearchParams] = useSearchParams()

  const tabParam = searchParams.get('tab') as SettingsTab | null
  const initialTab: SettingsTab =
    tabParam && ['profile', 'notifications', 'appearance', 'security'].includes(tabParam)
      ? tabParam
      : 'profile'

  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab)

  // ---------- Theme & Language ----------
  const { colorMode, setColorMode } = useColorModes(THEME_STORAGE_KEY)
  const [selectedTheme, setSelectedTheme] = useState<ThemeMode>(
    (colorMode as ThemeMode) || 'light',
  )
  const [language, setLanguage] = useState<AppLanguage>(getSavedLanguage)

  useEffect(() => {
    if (colorMode === 'light' || colorMode === 'dark' || colorMode === 'auto') {
      setSelectedTheme(colorMode)
    }
  }, [colorMode])

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  const t = COPY[language]

  const handleSelectTab = (tab: SettingsTab) => {
    setActiveTab(tab)
    setSearchParams(tab === 'profile' ? {} : { tab }, { replace: true })
  }

  const handleThemeSelect = (mode: ThemeMode) => {
    setSelectedTheme(mode)
    setColorMode(mode)
    dispatch({ type: 'set', theme: mode })
  }

  const handleLanguageChange = (nextLang: AppLanguage) => {
    setLanguage(nextLang)
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLang)
    } catch {
      // ignore storage errors
    }
    document.documentElement.lang = nextLang
    window.dispatchEvent(new CustomEvent('app:language-changed', { detail: nextLang }))
  }

  const handleSaveAppearance = () => {
    setColorMode(selectedTheme)
    dispatch({ type: 'set', theme: selectedTheme })
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, language)
    } catch {
      // ignore storage errors
    }
    document.documentElement.lang = language
    window.dispatchEvent(new CustomEvent('app:language-changed', { detail: language }))
    toast.success(COPY[language].savedAppearanceToast)
  }

  // ---------- Notification & Web Push Settings ----------
  const [notiSettings, setNotiSettings] = useState<NotificationSettingsResponse>({
    pushNotificationEnabled: false,
    hasActivePushSubscription: false,
    activePushSubscriptions: 0,
    webPushConfigured: false,
    taskReminderEnabled: true,
    projectNotificationEnabled: true,
    mentionNotificationEnabled: true,
  })
  const [loadingSettings, setLoadingSettings] = useState(true)
  const [savingSettings, setSavingSettings] = useState(false)
  const [togglingPush, setTogglingPush] = useState(false)
  const [pushEnv, setPushEnv] = useState<PushEnvironmentState>('ready')

  useEffect(() => {
    setPushEnv(webPushService.getEnvironmentState())
    let mounted = true
    const load = async () => {
      try {
        const data = await webPushService.getNotificationSettings()
        if (mounted) {
          setNotiSettings(data)
        }
      } catch {
        // Không làm crash trang cài đặt nếu chưa lấy được cài đặt
      } finally {
        if (mounted) setLoadingSettings(false)
      }
    }
    void load()
    return () => {
      mounted = false
    }
  }, [])

  const handleTogglePush = async (checked: boolean) => {
    setTogglingPush(true)
    try {
      if (checked) {
        await webPushService.registerAndSubscribe()
        const refreshed = await webPushService.getNotificationSettings()
        setNotiSettings(refreshed)
        setPushEnv(webPushService.getEnvironmentState())
        if (refreshed.hasActivePushSubscription && refreshed.pushNotificationEnabled) {
          toast.success('Đã bật thông báo đẩy trên thiết bị này!')
        } else {
          toast.error('Chưa thể xác nhận đăng ký thiết bị Web Push.')
        }
      } else {
        await webPushService.unsubscribe()
        const refreshed = await webPushService.getNotificationSettings()
        setNotiSettings(refreshed)
        toast.success('Đã tắt thông báo đẩy trên thiết bị này.')
      }
    } catch (err: any) {
      setPushEnv(webPushService.getEnvironmentState())
      toast.error(err?.response?.data?.message || err?.message || 'Không thể thay đổi trạng thái thông báo đẩy.')
    } finally {
      setTogglingPush(false)
    }
  }

  const handleSaveNotificationSettings = async () => {
    setSavingSettings(true)
    try {
      const updated = await webPushService.updateNotificationSettings({
        pushNotificationEnabled: notiSettings.pushNotificationEnabled && notiSettings.hasActivePushSubscription,
        taskReminderEnabled: notiSettings.taskReminderEnabled,
        projectNotificationEnabled: notiSettings.projectNotificationEnabled,
        mentionNotificationEnabled: notiSettings.mentionNotificationEnabled,
      })
      setNotiSettings(updated)
      toast.success(updated.message || 'Đã lưu tùy chọn thông báo thành công!')
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể lưu tùy chọn thông báo.')
    } finally {
      setSavingSettings(false)
    }
  }

  // ---------- Login History (Real API) ----------
  const [loginHistory, setLoginHistory] = useState<LoginHistoryItem[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState<string | null>(null)
  const [historyPage, setHistoryPage] = useState(1)
  const [historyTotalPages, setHistoryTotalPages] = useState(1)
  const [historyTotalCount, setHistoryTotalCount] = useState(0)
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  const loadLoginHistory = useCallback(async () => {
    setHistoryLoading(true)
    setHistoryError(null)
    try {
      const fromIso = fromDate ? new Date(`${fromDate}T00:00:00`).toISOString() : undefined
      const toIso = toDate ? new Date(`${toDate}T23:59:59.999`).toISOString() : undefined

      const res = await profileService.getMyLoginHistory({
        fromDate: fromIso,
        toDate: toIso,
        page: historyPage,
        pageSize: 10,
      })

      setLoginHistory(res.items ?? [])
      setHistoryTotalCount(res.totalCount ?? 0)
      setHistoryTotalPages(res.totalPages ?? 1)
    } catch (err: any) {
      setHistoryError(
        err?.response?.data?.message ||
          err?.message ||
          'Không thể tải lịch sử đăng nhập. Vui lòng thử lại.',
      )
    } finally {
      setHistoryLoading(false)
    }
  }, [fromDate, toDate, historyPage])

  useEffect(() => {
    if (activeTab === 'security') {
      void loadLoginHistory()
    }
  }, [activeTab, loadLoginHistory])

  const handleFromDateChange = (val: string) => {
    setFromDate(val)
    setHistoryPage(1)
  }

  const handleToDateChange = (val: string) => {
    setToDate(val)
    setHistoryPage(1)
  }

  const handleClearDateFilter = () => {
    setFromDate('')
    setToDate('')
    setHistoryPage(1)
  }

  const navItems: Array<{ key: SettingsTab; label: string; icon: string[] }> = [
    { key: 'profile', label: t.tabs.profile, icon: cilUser },
    { key: 'notifications', label: t.tabs.notifications, icon: cilBell },
    { key: 'appearance', label: t.tabs.appearance, icon: cilMonitor },
    { key: 'security', label: t.tabs.security, icon: cilHistory },
  ]

  return (
    <>
      <div className="mb-4">
        <h1 className="h3 fw-bold text-body mb-1">{t.pageTitle}</h1>
        <p className="text-body-secondary small mb-0">{t.pageSubtitle}</p>
      </div>

      <CCard className="shadow-sm border-0 mb-4">
        <CCardBody className="pb-0">
          <CNav variant="tabs" className="border-bottom-0 flex-nowrap overflow-auto">
            {navItems.map((item) => (
              <CNavItem key={item.key}>
                <CNavLink
                  href={`#settings-${item.key}`}
                  active={activeTab === item.key}
                  onClick={(e) => {
                    e.preventDefault()
                    handleSelectTab(item.key)
                  }}
                  className="d-inline-flex align-items-center gap-2 text-nowrap"
                  style={{ cursor: 'pointer' }}
                >
                  <CIcon icon={item.icon} size="sm" />
                  {item.label}
                </CNavLink>
              </CNavItem>
            ))}
          </CNav>
        </CCardBody>
      </CCard>

      {/* TAB 1: HỒ SƠ & MẬT KHẨU (Dùng trực tiếp ProfilePage đã hoạt động ổn định) */}
      {activeTab === 'profile' && <ProfilePage embedded />}

      {/* TAB 2: THÔNG BÁO & WEB PUSH */}
      {activeTab === 'notifications' && (
        <CRow className="g-4">
          <CCol lg={8} xl={7}>
            <CCard className="border-0 shadow-sm rounded-3">
              <CCardHeader className="bg-transparent border-bottom-0 px-4 pt-4 pb-0">
                <h5 className="mb-0 fw-bold d-flex align-items-center gap-2 text-body">
                  <div className="bg-warning bg-opacity-10 text-warning rounded p-1">
                    <CIcon icon={cilBell} />
                  </div>
                  {t.tabs.notifications}
                </h5>
              </CCardHeader>
              <CCardBody className="p-4">
                {loadingSettings ? (
                  <div className="py-3 text-center text-body-secondary">
                    <CSpinner size="sm" className="me-2" /> Đang tải cài đặt thông báo...
                  </div>
                ) : (
                  <CForm>
                    {pushEnv === 'unsupported' && (
                      <CAlert color="secondary" className="py-2 small mb-3">
                        Trình duyệt hiện tại không hỗ trợ Web Push Notification.
                      </CAlert>
                    )}
                    {pushEnv === 'denied' && (
                      <CAlert color="warning" className="py-2 small mb-3">
                        Bạn đã chặn quyền thông báo trên trình duyệt. Hãy mở biểu tượng ổ khóa trên thanh địa chỉ để cho phép lại.
                      </CAlert>
                    )}
                    {pushEnv === 'ios_needs_homescreen' && (
                      <CAlert color="info" className="py-2 small mb-3">
                        Trên iOS Safari, hãy nhấn <strong>Chia sẻ → Thêm vào Màn hình chính</strong> rồi mở ứng dụng từ màn hình chính để nhận thông báo đẩy.
                      </CAlert>
                    )}

                    {/* Công tắc Thông báo đẩy (Web Push) đồng bộ với subscription thật */}
                    <div className="d-flex justify-content-between align-items-start mb-3 pb-3 border-bottom">
                      <div className="flex-grow-1 me-3">
                        <div className="fw-medium text-body" style={{ fontSize: '14px' }}>
                          Thông báo đẩy (Web Push)
                        </div>
                        <div className="text-body-secondary" style={{ fontSize: '12px' }}>
                          Hiển thị thông báo ngay cả khi đóng hoặc thu nhỏ tab trình duyệt.
                          {notiSettings.hasActivePushSubscription
                            ? ` (Đã bật trên ${notiSettings.activePushSubscriptions} thiết bị)`
                            : ' (Chưa đăng ký thiết bị)'}
                        </div>
                      </div>
                      <CFormCheck
                        type="checkbox"
                        className="form-switch"
                        id="pushNoti"
                        checked={notiSettings.pushNotificationEnabled && notiSettings.hasActivePushSubscription}
                        disabled={togglingPush || pushEnv === 'unsupported' || pushEnv === 'denied' || pushEnv === 'ios_needs_homescreen'}
                        onChange={(e) => void handleTogglePush(e.target.checked)}
                      />
                    </div>

                    {/* Thông báo dự án */}
                    <div className="d-flex justify-content-between align-items-start mb-3 pb-3 border-bottom">
                      <div className="flex-grow-1 me-3">
                        <div className="fw-medium text-body" style={{ fontSize: '14px' }}>Thông báo sự kiện dự án</div>
                        <div className="text-body-secondary" style={{ fontSize: '12px' }}>
                          Nhận thông báo khi dự án đổi trạng thái, cập nhật hạn chót hoặc thêm/gỡ thành viên.
                        </div>
                      </div>
                      <CFormCheck
                        type="checkbox"
                        className="form-switch"
                        id="projectNoti"
                        checked={notiSettings.projectNotificationEnabled}
                        onChange={(e) =>
                          setNotiSettings((prev) => ({
                            ...prev,
                            projectNotificationEnabled: e.target.checked,
                          }))
                        }
                      />
                    </div>

                    {/* Nhắc hạn công việc */}
                    <div className="d-flex justify-content-between align-items-start mb-3 pb-3 border-bottom">
                      <div className="flex-grow-1 me-3">
                        <div className="fw-medium text-body" style={{ fontSize: '14px' }}>Nhắc hạn công việc</div>
                        <div className="text-body-secondary" style={{ fontSize: '12px' }}>
                          Cảnh báo khi công việc sắp đến hạn hoặc đã quá hạn.
                        </div>
                      </div>
                      <CFormCheck
                        type="checkbox"
                        className="form-switch"
                        id="reminderNoti"
                        checked={notiSettings.taskReminderEnabled}
                        onChange={(e) =>
                          setNotiSettings((prev) => ({
                            ...prev,
                            taskReminderEnabled: e.target.checked,
                          }))
                        }
                      />
                    </div>

                    {/* Nhắc tên @mention */}
                    <div className="d-flex justify-content-between align-items-start mb-3 pb-3 border-bottom">
                      <div className="flex-grow-1 me-3">
                        <div className="fw-medium text-body" style={{ fontSize: '14px' }}>Thông báo khi được nhắc tên (@mention)</div>
                        <div className="text-body-secondary" style={{ fontSize: '12px' }}>
                          Nhận thông báo khi đồng nghiệp nhắc tên bạn trong bình luận công việc.
                        </div>
                      </div>
                      <CFormCheck
                        type="checkbox"
                        className="form-switch"
                        id="mentionNoti"
                        checked={notiSettings.mentionNotificationEnabled}
                        onChange={(e) =>
                          setNotiSettings((prev) => ({
                            ...prev,
                            mentionNotificationEnabled: e.target.checked,
                          }))
                        }
                      />
                    </div>

                    <div className="text-body-secondary small mb-3">
                      Các thông báo quan trọng (giao việc, gỡ việc, phê duyệt, từ chối kiểm duyệt) luôn được gửi trong ứng dụng.
                    </div>

                    <CButton
                      color="primary"
                      className="fw-medium mt-1 px-4"
                      disabled={savingSettings}
                      onClick={() => void handleSaveNotificationSettings()}
                    >
                      {savingSettings ? 'Đang lưu...' : 'Lưu tùy chọn'}
                    </CButton>
                  </CForm>
                )}
              </CCardBody>
            </CCard>
          </CCol>
        </CRow>
      )}

      {/* TAB 3: GIAO DIỆN & NGÔN NGỮ (HOẠT ĐỘNG THẬT) */}
      {activeTab === 'appearance' && (
        <CRow className="g-4">
          <CCol lg={8} xl={7}>
            <CCard className="border-0 shadow-sm rounded-3">
              <CCardHeader className="bg-transparent border-bottom-0 px-4 pt-4 pb-0">
                <h5 className="mb-0 fw-bold d-flex align-items-center gap-2 text-body">
                  <div className="bg-info bg-opacity-10 text-info rounded p-1">
                    <CIcon icon={cilMonitor} />
                  </div>
                  {t.appearanceTitle}
                </h5>
              </CCardHeader>
              <CCardBody className="p-4">
                <CForm
                  onSubmit={(e) => {
                    e.preventDefault()
                    handleSaveAppearance()
                  }}
                >
                  {/* Chọn Theme */}
                  <div className="mb-4">
                    <CFormLabel className="fw-semibold text-body mb-1 d-block">
                      {t.themeLabel}
                    </CFormLabel>
                    <div className="small text-body-secondary mb-3">{t.themeHint}</div>
                    <CRow className="g-3">
                      {(
                        [
                          { id: 'light' as ThemeMode, icon: cilSun, ...t.themes.light },
                          { id: 'dark' as ThemeMode, icon: cilMoon, ...t.themes.dark },
                          { id: 'auto' as ThemeMode, icon: cilContrast, ...t.themes.auto },
                        ]
                      ).map((themeOption) => {
                        const isSelected = selectedTheme === themeOption.id
                        return (
                          <CCol sm={4} key={themeOption.id}>
                            <button
                              type="button"
                              onClick={() => handleThemeSelect(themeOption.id)}
                              className={`w-100 h-100 text-start rounded-3 p-3 border transition-all ${
                                isSelected
                                  ? 'border-primary bg-primary bg-opacity-10 text-body shadow-sm'
                                  : 'border-secondary border-opacity-25 bg-body text-body'
                              }`}
                              style={{ cursor: 'pointer', transition: 'all 0.15s ease' }}
                              aria-pressed={isSelected}
                            >
                              <div className="d-flex align-items-center justify-content-between mb-2">
                                <span
                                  className={`rounded-circle d-inline-flex align-items-center justify-content-center ${
                                    isSelected
                                      ? 'bg-primary text-white'
                                      : 'bg-body-secondary text-body-secondary'
                                  }`}
                                  style={{ width: 36, height: 36 }}
                                >
                                  <CIcon icon={themeOption.icon} size="lg" />
                                </span>
                                {isSelected && (
                                  <CBadge color="primary" shape="rounded-pill">
                                    ✓
                                  </CBadge>
                                )}
                              </div>
                              <div className="fw-semibold small">{themeOption.title}</div>
                              <div className="text-body-secondary" style={{ fontSize: '12px' }}>
                                {themeOption.desc}
                              </div>
                            </button>
                          </CCol>
                        )
                      })}
                    </CRow>
                  </div>

                  {/* Chọn Ngôn ngữ */}
                  <div className="mb-4 pt-3 border-top">
                    <CFormLabel
                      htmlFor="settingsLanguageSelect"
                      className="fw-semibold text-body mb-1 d-flex align-items-center gap-2"
                    >
                      <CIcon icon={cilGlobeAlt} size="sm" />
                      {t.languageLabel}
                    </CFormLabel>
                    <div className="small text-body-secondary mb-2">{t.languageHint}</div>
                    <CFormSelect
                      id="settingsLanguageSelect"
                      value={language}
                      onChange={(e) => handleLanguageChange(e.target.value as AppLanguage)}
                      style={{ maxWidth: '320px' }}
                    >
                      <option value="vi">Tiếng Việt (Vietnamese)</option>
                      <option value="en">English (Tiếng Anh)</option>
                    </CFormSelect>
                  </div>

                  <CButton color="primary" type="submit" className="fw-medium px-4">
                    {t.saveAppearance}
                  </CButton>
                </CForm>
              </CCardBody>
            </CCard>
          </CCol>
        </CRow>
      )}

      {/* TAB 4: LỊCH SỬ ĐĂNG NHẬP THẬT TỪ BACKEND */}
      {activeTab === 'security' && (
        <CRow className="g-4">
          <CCol xs={12}>
            <CCard className="border-0 shadow-sm rounded-3">
              <CCardHeader className="bg-transparent px-4 pt-4 pb-3 d-flex justify-content-between align-items-center flex-wrap gap-3">
                <div>
                  <h5 className="mb-1 fw-bold d-flex align-items-center gap-2 text-body">
                    <div className="bg-secondary bg-opacity-10 text-secondary rounded p-1">
                      <CIcon icon={cilHistory} />
                    </div>
                    {t.loginHistoryTitle}
                  </h5>
                  <div className="small text-body-secondary">{t.loginHistorySub}</div>
                </div>

                <div className="d-flex align-items-center flex-wrap gap-2">
                  <div className="d-flex align-items-center gap-2">
                    <CFormInput
                      type="date"
                      size="sm"
                      aria-label={t.fromDate}
                      title={t.fromDate}
                      value={fromDate}
                      max={toDate || undefined}
                      onChange={(e) => handleFromDateChange(e.target.value)}
                      style={{ width: '150px' }}
                    />
                    <span className="text-body-secondary">→</span>
                    <CFormInput
                      type="date"
                      size="sm"
                      aria-label={t.toDate}
                      title={t.toDate}
                      value={toDate}
                      min={fromDate || undefined}
                      onChange={(e) => handleToDateChange(e.target.value)}
                      style={{ width: '150px' }}
                    />
                  </div>

                  {(fromDate || toDate) && (
                    <CButton
                      color="secondary"
                      variant="outline"
                      size="sm"
                      onClick={handleClearDateFilter}
                    >
                      {t.clearFilter}
                    </CButton>
                  )}

                  <CButton
                    color="primary"
                    variant="outline"
                    size="sm"
                    disabled={historyLoading}
                    onClick={() => void loadLoginHistory()}
                    className="d-inline-flex align-items-center gap-1"
                  >
                    <CIcon icon={cilReload} size="sm" />
                    {t.refresh}
                  </CButton>
                </div>
              </CCardHeader>

              <CCardBody className="p-0">
                {historyError && (
                  <div className="px-4 pt-3">
                    <CAlert color="danger" className="mb-0 py-2 small">
                      {historyError}
                    </CAlert>
                  </div>
                )}

                {historyLoading ? (
                  <div className="py-5 text-center text-body-secondary">
                    <CSpinner size="sm" className="me-2" />
                    {t.loadingHistory}
                  </div>
                ) : loginHistory.length === 0 ? (
                  <div className="py-5 text-center text-body-secondary">
                    {t.emptyHistory}
                  </div>
                ) : (
                  <>
                    <div className="table-responsive">
                      <CTable hover className="mb-0 align-middle border-top">
                        <CTableHead className="bg-body-tertiary">
                          <CTableRow>
                            <CTableHeaderCell className="ps-4">{t.colTime}</CTableHeaderCell>
                            <CTableHeaderCell>{t.colIp}</CTableHeaderCell>
                            <CTableHeaderCell>{t.colBrowser}</CTableHeaderCell>
                            <CTableHeaderCell>{t.colDevice}</CTableHeaderCell>
                            <CTableHeaderCell className="pe-4 text-end">{t.colStatus}</CTableHeaderCell>
                          </CTableRow>
                        </CTableHead>
                        <CTableBody>
                          {loginHistory.map((entry) => {
                            const { browser, device } = parseUserAgent(entry.userAgent)
                            return (
                              <CTableRow key={entry.id} style={{ height: '54px' }}>
                                <CTableDataCell className="ps-4 small fw-medium text-body text-nowrap">
                                  {formatDateTime(entry.createdAt, language)}
                                </CTableDataCell>
                                <CTableDataCell className="small text-body-secondary font-monospace text-nowrap">
                                  {formatIpAddress(entry.ipAddress)}
                                </CTableDataCell>
                                <CTableDataCell className="small text-body" title={entry.userAgent || undefined}>
                                  {browser}
                                </CTableDataCell>
                                <CTableDataCell className="small text-body-secondary">
                                  {device}
                                </CTableDataCell>
                                <CTableDataCell className="pe-4 text-end">
                                  <div>
                                    <span
                                      className={`badge rounded-pill bg-${entry.isSuccess ? 'success' : 'danger'} bg-opacity-10 text-${entry.isSuccess ? 'success' : 'danger'} fw-semibold px-3 py-1`}
                                      style={{ fontSize: '11px' }}
                                    >
                                      {entry.isSuccess ? `✓ ${t.statusSuccess}` : `✗ ${t.statusFailed}`}
                                    </span>
                                  </div>
                                  {!entry.isSuccess && entry.failureReason && (
                                    <div className="text-danger mt-1" style={{ fontSize: '11px' }}>
                                      {entry.failureReason}
                                    </div>
                                  )}
                                </CTableDataCell>
                              </CTableRow>
                            )
                          })}
                        </CTableBody>
                      </CTable>
                    </div>

                    {/* Footer phân trang */}
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 px-4 py-3 border-top">
                      <div className="small text-body-secondary">
                        {t.totalRecords(historyTotalCount)}
                      </div>
                      <div className="d-flex align-items-center gap-2">
                        <CButton
                          color="secondary"
                          variant="outline"
                          size="sm"
                          disabled={historyPage <= 1 || historyLoading}
                          onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                        >
                          {t.prevPage}
                        </CButton>
                        <span className="small text-body-secondary px-2">
                          {historyPage} / {historyTotalPages}
                        </span>
                        <CButton
                          color="secondary"
                          variant="outline"
                          size="sm"
                          disabled={historyPage >= historyTotalPages || historyLoading}
                          onClick={() => setHistoryPage((p) => Math.min(historyTotalPages, p + 1))}
                        >
                          {t.nextPage}
                        </CButton>
                      </div>
                    </div>
                  </>
                )}
              </CCardBody>
            </CCard>
          </CCol>
        </CRow>
      )}
    </>
  )
}

export default Settings
