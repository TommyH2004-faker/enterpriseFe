
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  CCard,
  CCardBody,
  CCol,
  CContainer,
  CNav,
  CNavItem,
  CNavLink,
  CRow,
  CSpinner,
} from '@coreui/react'
import toast from 'react-hot-toast'

import profileService from 'src/services/profileService'
import type { MyProfile, UpdateMyProfileRequest } from 'src/types/profile'

import './ProfilePage.css'
import ProfileForm, {
  toProfileFormValues,
} from './components/ProfileForm'
import type { ProfileFormValues } from './components/ProfileForm'
import ProfileHeader from './components/ProfileHeader'
import EmployeeInfoCard from './components/EmployeeInfoCard'
import ChangePasswordForm from './components/ChangePasswordForm'

type ProfileTab = 'information' | 'security'
type ToastType = 'success' | 'danger' | 'warning' | 'info'

interface ToastMessage {
  id: number
  message: string
  color: ToastType
}

const MAX_AVATAR_SIZE = 5 * 1024 * 1024

export interface ProfilePageProps {
  embedded?: boolean
  initialTab?: ProfileTab
}

export default function ProfilePage({
  embedded = false,
  initialTab = 'information',
}: ProfilePageProps) {
  const [profile, setProfile] = useState<MyProfile | null>(null)
  const [formValues, setFormValues] = useState<ProfileFormValues | null>(null)
  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab)

  const [loading, setLoading] = useState(true)
  const [savingProfile, setSavingProfile] = useState(false)

  // Avatar: chọn ảnh -> preview -> bấm Lưu ảnh mới upload.
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [savingAvatar, setSavingAvatar] = useState(false)
  const objectUrlRef = useRef<string | null>(null) 

  // ---------- Toast ----------
  const showToast = useCallback(
    (message: string, color: ToastType = 'success') => {
      if (!message || !message.trim()) return
      if (color === 'success') {
        toast.success(message)
      } else if (color === 'danger') {
        toast.error(message)
      } else {
        toast(message)
      }
    },
    [],
  )

  const renderToasts = () => null



  // ---------- Avatar preview ----------

  const revokePreviewUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = null
    }
  }, [])

  // ---------- Profile ----------

  const applyProfile = useCallback(
    (data: MyProfile) => {
      setProfile(data)
      setFormValues(toProfileFormValues(data.user, data.employee))
      setAvatarFile(null)

      revokePreviewUrl()

      setAvatarPreview(
        profileService.resolveFileUrl(data.user.avatarUrl),
      )
    },
    [revokePreviewUrl],
  )

  const loadProfile = useCallback(async () => {
    setLoading(true)

    try {
      const data = await profileService.getMyProfile()

      if (!data?.user) {
        throw new Error('Không thể tải thông tin tài khoản. Vui lòng thử lại.')
      }

      applyProfile(data)
    } catch (error) {
      showToast(
        profileService.getErrorMessage(error),
        'danger',
      )
    } finally {
      setLoading(false)
    }
  }, [applyProfile, showToast])

  useEffect(() => {
    void loadProfile()

    return () => {
      revokePreviewUrl()
    }
  }, [loadProfile, revokePreviewUrl])

  // Tải lại hồ sơ sau khi lưu và thông báo cho header cập nhật.
  const refreshProfile = async () => {
    const data = await profileService.getMyProfile()

    if (!data?.user) {
      throw new Error('API không trả về thông tin user.')
    }

    applyProfile(data)
    profileService.notifyProfileChanged(data.user)
  }

  // ---------- Update personal information ----------

  const handleProfileSubmit = async (
    data: UpdateMyProfileRequest,
  ) => {
    if (savingProfile) return

    setSavingProfile(true)

    try {
      await profileService.updateMyProfile(data)
      await refreshProfile()

      showToast('Đã lưu thông tin cá nhân.', 'success')
    } catch (error: any) {
      console.error('[ProfilePage] Update profile failed:', error)

      if (!error?._toastShown) {
        showToast(
          profileService.getErrorMessage(error),
          'danger',
        )
      }
    } finally {
      setSavingProfile(false)
    }
  }

  // ---------- Avatar ----------

  const handleAvatarSelected = (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Vui lòng chọn tệp ảnh hợp lệ.', 'warning')
      return
    }

    if (file.size > MAX_AVATAR_SIZE) {
      showToast(
        'Ảnh đại diện không được vượt quá 5 MB.',
        'warning',
      )
      return
    }

    revokePreviewUrl()

    const url = URL.createObjectURL(file)

    objectUrlRef.current = url
    setAvatarFile(file)
    setAvatarPreview(url)
  }

  const handleAvatarCancel = () => {
    revokePreviewUrl()
    setAvatarFile(null)

    setAvatarPreview(
      profileService.resolveFileUrl(profile?.user.avatarUrl),
    )
  }

  const handleAvatarSave = async () => {
    if (!avatarFile || savingAvatar) return

    setSavingAvatar(true)

    try {
      await profileService.uploadAvatar(avatarFile)
      await refreshProfile()

      showToast('Đã cập nhật ảnh đại diện.', 'success')
    } catch (error: any) {
      console.error('[ProfilePage] Upload avatar failed:', error)

      if (!error?._toastShown) {
        showToast(
          profileService.getErrorMessage(error),
          'danger',
        )
      }
    } finally {
      setSavingAvatar(false)
    }
  }

  // ---------- Loading ----------

  if (loading) {
    return (
      <>
        <div className="profile-loading">
          <CSpinner color="primary" />
          <span>Đang tải hồ sơ...</span>
        </div>

        {renderToasts()}
      </>
    )
  }

  // ---------- Failed to load profile ----------

  if (!profile || !formValues) {
    return (
      <>
        <CContainer fluid className="profile-page">
          <p>Không thể tải hồ sơ. Vui lòng thử lại.</p>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void loadProfile()}
          >
            Thử tải lại
          </button>
        </CContainer>

        {renderToasts()}
      </>
    )
  }

  // ---------- Tabs ----------

  const switchTab = (tab: ProfileTab) => {
    setActiveTab(tab)
  }

  // ---------- Main render ----------

  return (
    <>
      {renderToasts()}

      <CContainer fluid className={embedded ? 'profile-page px-0' : 'profile-page'}>
        {!embedded && (
          <div className="profile-page-heading">
            <h3>Hồ sơ của tôi</h3>
            <p className="text-body-secondary mb-0">
              Quản lý thông tin cá nhân và bảo mật tài khoản.
            </p>
          </div>
        )}

        <CRow className="g-4 align-items-start">
          <CCol xs={12} lg={4} xl={3}>
            <ProfileHeader
              profile={profile}
              avatarPreview={avatarPreview}
              hasPendingAvatar={!!avatarFile}
              savingAvatar={savingAvatar}
              onAvatarSelected={handleAvatarSelected}
              onAvatarSave={handleAvatarSave}
              onAvatarCancel={handleAvatarCancel}
            />
          </CCol>

          <CCol xs={12} lg={8} xl={9}>
            <CCard className="profile-main-card">
              <div className="profile-tabs">
                <CNav variant="underline">
                  <CNavItem>
                    <CNavLink
                      href="#profile-information"
                      active={activeTab === 'information'}
                      onClick={(event) => {
                        event.preventDefault()
                        switchTab('information')
                      }}
                    >
                      Thông tin cá nhân
                    </CNavLink>
                  </CNavItem>

                  <CNavItem>
                    <CNavLink
                      href="#profile-security"
                      active={activeTab === 'security'}
                      onClick={(event) => {
                        event.preventDefault()
                        switchTab('security')
                      }}
                    >
                      Bảo mật
                    </CNavLink>
                  </CNavItem>
                </CNav>
              </div>

              <CCardBody className="profile-tab-content">
                {activeTab === 'information' ? (
                  <>
                    <ProfileForm
                      values={formValues}
                      initialValues={toProfileFormValues(profile.user, profile.employee)}
                      saving={savingProfile}
                      onChange={setFormValues}
                      onSubmit={handleProfileSubmit}
                    />

                    <EmployeeInfoCard employee={profile.employee} />
                  </>
                ) : (
                  <ChangePasswordForm
                    onSuccess={(message) => {
                      showToast(message, 'success')
                    }}
                    onError={(message) => {
                      showToast(message, 'danger')
                    }}
                  />
                )}
              </CCardBody>
            </CCard>
          </CCol>
        </CRow>
      </CContainer>
    </>
  )
}
