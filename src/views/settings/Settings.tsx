import React, { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import {
  CBadge,
  CButton,
  CCard,
  CCardBody,
  CCardHeader,
  CCol,
  CForm,
  CFormCheck,
  CFormLabel,
  CFormSelect,
  CNav,
  CNavItem,
  CNavLink,
  CRow,
  CSpinner,
  useColorModes,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import {
  cilBell,
  cilContrast,
  cilGlobeAlt,
  cilMonitor,
  cilMoon,
  cilSun,
  cilUser,
} from '@coreui/icons'
import { Check } from 'lucide-react'
import toast from 'react-hot-toast'

import axiosClient from '../../api/axiosClient'
import { webPushService } from '../../services/webPushService'
import ProfilePage from '../pages/ProfilePage/ProfilePage'

type SettingsTab = 'profile' | 'notifications' | 'appearance'
type AppLanguage = 'vi' | 'en'
type ThemeMode = 'light' | 'dark' | 'auto'

interface NotificationPreferences {
  emailNotificationEnabled: boolean
  pushNotificationEnabled: boolean
  hasActivePushSubscription?: boolean
  webPushConfigured?: boolean
  taskReminderEnabled: boolean
  projectNotificationEnabled: boolean
  mentionNotificationEnabled: boolean
  message?: string
}

const LANGUAGE_STORAGE_KEY = 'app_language'
const THEME_STORAGE_KEY = 'coreui-free-react-admin-template-theme'

const getSavedLanguage = (): AppLanguage => {
  // Hiện tại giao diện toàn hệ thống thống nhất tiếng Việt; giữ hàm đọc cấu hình để bật lại đa ngôn ngữ sau
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY)
    void saved
    return 'vi'
  } catch {
    return 'vi'
  }
}

const COPY = {
  vi: {
    pageTitle: 'Hồ sơ & Cài đặt cá nhân',
    pageSubtitle: 'Quản lý hồ sơ cá nhân, mật khẩu, thông báo và giao diện hiển thị',
    tabs: {
      profile: 'Hồ sơ & Mật khẩu',
      notifications: 'Thông báo',
      appearance: 'Giao diện',
    },
    appearanceTitle: 'Giao diện hiển thị',
    themeLabel: 'Chế độ hiển thị',
    themeHint: 'Thay đổi chế độ sáng/tối áp dụng ngay trên toàn bộ ứng dụng và đồng bộ với thanh tiêu đề.',
    themes: {
      light: { title: 'Giao diện sáng', desc: 'Giao diện sáng rõ ban ngày' },
      dark: { title: 'Giao diện tối', desc: 'Giảm mỏi mắt trong môi trường tối' },
      auto: { title: 'Theo thiết bị', desc: 'Theo cài đặt hệ điều hành' },
    },
    languageLabel: 'Ngôn ngữ hiển thị',
    languageHint: 'Lựa chọn ngôn ngữ được lưu trên trình duyệt và áp dụng cho ngôn ngữ giao diện cài đặt.',
    saveAppearance: 'Lưu tùy chọn giao diện',
    savedAppearanceToast: 'Đã lưu cài đặt giao diện!',
  },
  en: {
    pageTitle: 'System Settings',
    pageSubtitle: 'Manage your personal profile, password, notifications, and display preferences',
    tabs: {
      profile: 'Profile & Password',
      notifications: 'Notifications',
      appearance: 'Appearance & Language',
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
    languageHint: 'Your language preference is saved locally and updates settings interface labels.',
    saveAppearance: 'Save appearance & language',
    savedAppearanceToast: 'Appearance and language preferences saved!',
  },
} as const

const Settings: React.FC = () => {
  const dispatch = useDispatch()
  const [searchParams, setSearchParams] = useSearchParams()

  const tabParam = searchParams.get('tab') as SettingsTab | null
  const initialTab: SettingsTab =
    tabParam && ['profile', 'notifications', 'appearance'].includes(tabParam)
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
  // Giữ tham chiếu phục vụ tính năng i18n khi bật lại UI chọn ngôn ngữ
  void handleLanguageChange
  void cilGlobeAlt
  void CFormSelect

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

  // ---------- Notification Settings ----------
  const [notiSettings, setNotiSettings] = useState<NotificationPreferences>({
    emailNotificationEnabled: true,
    pushNotificationEnabled: false,
    hasActivePushSubscription: false,
    webPushConfigured: false,
    taskReminderEnabled: true,
    projectNotificationEnabled: true,
    mentionNotificationEnabled: true,
  })
  const [togglingPush, setTogglingPush] = useState(false)
  const [pushEnvState, setPushEnvState] = useState(() => webPushService.getEnvironmentState())
  const [loadingSettings, setLoadingSettings] = useState(true)
  const [settingsError, setSettingsError] = useState<string | null>(null)
  const [savingSettings, setSavingSettings] = useState(false)

  const loadNotificationSettings = async () => {
    setLoadingSettings(true)
    setSettingsError(null)
    try {
      const res = await axiosClient.get<NotificationPreferences>('/api/notifications/settings')
      if (res.data) {
        setNotiSettings({
          emailNotificationEnabled: res.data.emailNotificationEnabled ?? true,
          pushNotificationEnabled: Boolean(
            res.data.pushNotificationEnabled && res.data.hasActivePushSubscription,
          ),
          hasActivePushSubscription: Boolean(res.data.hasActivePushSubscription),
          webPushConfigured: Boolean(res.data.webPushConfigured),
          taskReminderEnabled: res.data.taskReminderEnabled ?? true,
          projectNotificationEnabled: res.data.projectNotificationEnabled ?? true,
          mentionNotificationEnabled: res.data.mentionNotificationEnabled ?? true,
        })
      }
    } catch {
      setSettingsError('Không thể tải cài đặt thông báo. Vui lòng thử lại.')
    } finally {
      setLoadingSettings(false)
    }
  }

  useEffect(() => {
    void loadNotificationSettings()
    const handleWebPushStatusChanged = () => {
      setPushEnvState(webPushService.getEnvironmentState())
      void loadNotificationSettings()
    }
    window.addEventListener('webpush:status-changed', handleWebPushStatusChanged)
    return () => {
      window.removeEventListener('webpush:status-changed', handleWebPushStatusChanged)
    }
  }, [])

  const handleToggleWebPush = async (checked: boolean) => {
    setTogglingPush(true)
    try {
      if (checked) {
        await webPushService.registerAndSubscribe()
        setNotiSettings((prev) => ({
          ...prev,
          pushNotificationEnabled: true,
          hasActivePushSubscription: true,
        }))
        window.dispatchEvent(new Event('webpush:status-changed'))
        toast.success('Đã bật thông báo trên trình duyệt!')
      } else {
        await webPushService.unsubscribe()
        setNotiSettings((prev) => ({
          ...prev,
          pushNotificationEnabled: false,
          hasActivePushSubscription: false,
        }))
        window.dispatchEvent(new Event('webpush:status-changed'))
        toast.success('Đã tắt thông báo trên trình duyệt cho thiết bị này.')
      }
    } catch (err: any) {
      setPushEnvState(webPushService.getEnvironmentState())
      toast.error(err?.message || 'Không thể cập nhật trạng thái thông báo trên trình duyệt.')
    } finally {
      setTogglingPush(false)
    }
  }

  const handleSaveNotificationSettings = async () => {
    setSavingSettings(true)
    try {
      const res = await axiosClient.put<NotificationPreferences>('/api/notifications/settings', {
        emailNotificationEnabled: notiSettings.emailNotificationEnabled,
        pushNotificationEnabled: notiSettings.pushNotificationEnabled,
        taskReminderEnabled: notiSettings.taskReminderEnabled,
        projectNotificationEnabled: notiSettings.projectNotificationEnabled,
        mentionNotificationEnabled: notiSettings.mentionNotificationEnabled,
      })
      setNotiSettings((prev) => ({
        ...prev,
        emailNotificationEnabled:
          res.data.emailNotificationEnabled ?? notiSettings.emailNotificationEnabled,
        pushNotificationEnabled:
          res.data.pushNotificationEnabled ?? notiSettings.pushNotificationEnabled,
        taskReminderEnabled: res.data.taskReminderEnabled ?? notiSettings.taskReminderEnabled,
        projectNotificationEnabled: res.data.projectNotificationEnabled ?? notiSettings.projectNotificationEnabled,
        mentionNotificationEnabled: res.data.mentionNotificationEnabled ?? notiSettings.mentionNotificationEnabled,
      }))
      toast.success(res.data?.message || 'Đã lưu tùy chọn thông báo thành công!')
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể lưu tùy chọn thông báo.')
    } finally {
      setSavingSettings(false)
    }
  }

  const navItems: Array<{ key: SettingsTab; label: string; icon: string[] }> = [
    { key: 'profile', label: t.tabs.profile, icon: cilUser },
    { key: 'notifications', label: t.tabs.notifications, icon: cilBell },
    { key: 'appearance', label: t.tabs.appearance, icon: cilMonitor },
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

      {/* TAB 1: HỒ SƠ & MẬT KHẨU (Giữ mounted để chuyển tab không remount mất form/avatar) */}
      <div className={activeTab === 'profile' ? '' : 'd-none'}>
        <ProfilePage embedded />
      </div>

      {/* TAB 2: THÔNG BÁO IN-APP */}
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
                ) : settingsError ? (
                  <div className="py-3 text-center">
                    <div className="text-danger small mb-2">{settingsError}</div>
                    <CButton size="sm" color="outline-primary" onClick={() => void loadNotificationSettings()}>
                      Thử lại
                    </CButton>
                  </div>
                ) : (
                  <CForm>
                    {/* Thông báo trên trình duyệt */}
                    <div className="d-flex justify-content-between align-items-start mb-3 pb-3 border-bottom">
                      <div className="flex-grow-1 me-3">
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <span className="fw-medium text-body" style={{ fontSize: '14px' }}>
                            Thông báo trên trình duyệt
                          </span>
                          {pushEnvState === 'denied' ? (
                            <CBadge color="danger">Đang bị chặn trên trình duyệt</CBadge>
                          ) : (
                            <CBadge color={notiSettings.webPushConfigured ? 'success' : 'secondary'}>
                              {notiSettings.webPushConfigured ? 'Sẵn sàng' : 'Chưa kích hoạt'}
                            </CBadge>
                          )}
                        </div>
                        <div className="text-body-secondary mt-1" style={{ fontSize: '12px' }}>
                          Hiển thị thông báo trên màn hình ngay cả khi bạn không mở trực tiếp trang làm việc.
                        </div>
                        {pushEnvState === 'denied' && (
                          <div className="text-danger mt-2" style={{ fontSize: '12px' }}>
                            Trình duyệt đang chặn thông báo từ trang này. Hãy bấm vào biểu tượng ổ khóa (hoặc cài đặt trang web) bên trái thanh địa chỉ → chọn <strong>Thông báo</strong> → <strong>Cho phép</strong>, sau đó tải lại trang rồi bật lại nút này.
                          </div>
                        )}
                        {pushEnvState === 'ios_needs_homescreen' && (
                          <div className="text-warning mt-2" style={{ fontSize: '12px' }}>
                            Trên iPhone/iPad (Safari), hãy bấm nút Chia sẻ → &ldquo;Thêm vào Màn hình chính&rdquo; rồi mở ứng dụng từ màn hình chính để bật thông báo.
                          </div>
                        )}
                        {pushEnvState === 'unsupported' && (
                          <div className="text-body-secondary mt-2" style={{ fontSize: '12px' }}>
                            Trình duyệt hiện tại chưa hỗ trợ tính năng thông báo này.
                          </div>
                        )}
                      </div>
                      <CFormCheck
                        type="checkbox"
                        className="form-switch"
                        id="webPushNoti"
                        disabled={
                          togglingPush ||
                          !notiSettings.webPushConfigured ||
                          pushEnvState !== 'ready'
                        }
                        checked={notiSettings.pushNotificationEnabled}
                        onChange={(e) => void handleToggleWebPush(e.target.checked)}
                      />
                    </div>

                    {/* Thông báo qua Email khi không trực tuyến */}
                    <div className="d-flex justify-content-between align-items-start mb-3 pb-3 border-bottom">
                      <div className="flex-grow-1 me-3">
                        <div className="d-flex align-items-center gap-2">
                          <span className="fw-medium text-body" style={{ fontSize: '14px' }}>
                            Thông báo qua Email (Gmail) khi không trực tuyến
                          </span>
                          <CBadge color="primary">Khuyên dùng</CBadge>
                        </div>
                        <div className="text-body-secondary mt-1" style={{ fontSize: '12px' }}>
                          Tự động gửi email nhắc nhở khi bạn được giao công việc mới, được nhắc tên (@mention), có việc chờ duyệt/phản hồi hoặc sắp đến hạn trong lúc không mở ứng dụng.
                        </div>
                      </div>
                      <CFormCheck
                        type="checkbox"
                        className="form-switch"
                        id="emailNoti"
                        checked={notiSettings.emailNotificationEnabled}
                        onChange={(e) =>
                          setNotiSettings((prev) => ({
                            ...prev,
                            emailNotificationEnabled: e.target.checked,
                          }))
                        }
                      />
                    </div>

                    {/* Thông báo dự án */}
                    <div className="d-flex justify-content-between align-items-start mb-3 pb-3 border-bottom">
                      <div className="flex-grow-1 me-3">
                        <div className="fw-medium text-body" style={{ fontSize: '14px' }}>Thông báo cập nhật dự án</div>
                        <div className="text-body-secondary" style={{ fontSize: '12px' }}>
                          Nhận thông báo khi dự án thay đổi trạng thái hoặc cập nhật thông tin (không ảnh hưởng thông báo thêm/gỡ thành viên dự án).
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

                    {/* Nhắc hạn công việc & dự án */}
                    <div className="d-flex justify-content-between align-items-start mb-3 pb-3 border-bottom">
                      <div className="flex-grow-1 me-3">
                        <div className="fw-medium text-body" style={{ fontSize: '14px' }}>Nhắc hạn công việc và dự án</div>
                        <div className="text-body-secondary" style={{ fontSize: '12px' }}>
                          Cảnh báo khi công việc hoặc dự án sắp đến hạn hoặc đã quá hạn.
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
                          Nhận thông báo khi đồng nghiệp nhắc tên bạn trong bình luận công việc hoặc tin nhắn trò chuyện.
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
                      Các thông báo quan trọng (giao/gỡ việc, phê duyệt/từ chối kiểm duyệt, thêm/gỡ thành viên dự án, import công việc) luôn được gửi trong ứng dụng.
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

      {/* TAB 3: GIAO DIỆN & NGÔN NGỮ */}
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
                              className={`w-100 h-100 text-start rounded-3 p-3 border ${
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
                                  <CBadge color="primary" shape="rounded-pill" className="d-inline-flex align-items-center">
                                    <Check size={12} />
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

                  {/* Tạm ẩn UI chọn "Ngôn ngữ hiển thị" vì hiện tại chỉ dịch trang Cài đặt trong khi các màn khác vẫn dùng tiếng Việt.
                      Giữ nguyên code i18n phía trên để bật lại khối dưới đây khi hoàn thiện đa ngôn ngữ toàn hệ thống:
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
                  */}

                  <CButton color="primary" type="submit" className="fw-medium px-4">
                    {t.saveAppearance}
                  </CButton>
                </CForm>
              </CCardBody>
            </CCard>
          </CCol>
        </CRow>
      )}
    </>
  )
}

export default Settings
