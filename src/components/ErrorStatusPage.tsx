import React from 'react'
import {
  CBadge,
  CButton,
  CCard,
  CCardBody,
  CCol,
  CContainer,
  CRow,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import {
  cilArrowLeft,
  cilHome,
  cilLockLocked,
  cilMagnifyingGlass,
  cilReload,
  cilWarning,
} from '@coreui/icons'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  clearLastErrorContext,
  getDefaultErrorMessage,
  getDefaultErrorTitle,
  getLastErrorContext,
  type ErrorContextPayload,
} from '../utils/errorContext'

export interface ErrorStatusPageProps {
  /** Mã trạng thái HTTP (403, 404, 500, ...) */
  statusCode?: number
  /** Tiêu đề mặc định nếu không có từ context */
  defaultTitle?: string
  /** Mô tả lý do mặc định nếu không có từ BE / RouteGuard */
  defaultMessage?: string
  /** Thông tin lỗi truyền trực tiếp (ưu tiên cao nhất, dùng cho trang chi tiết hoặc ErrorBoundary) */
  errorInfo?: Partial<ErrorContextPayload> | null
  /** Màu nhấn của mã lỗi */
  accentColor?: 'danger' | 'warning' | 'info' | 'primary'
  /** Hiển thị dạng card nhúng bên trong layout (ví dụ trang chi tiết dự án/công việc) thay vì toàn màn hình */
  embedded?: boolean
  /** Hiện nút tải lại / thử lại */
  showReload?: boolean
  /** Hàm xử lý khi bấm Thử lại (mặc định reload trang) */
  onRetry?: () => void
  /** Hành động quay lại tuỳ chỉnh (ví dụ quay lại danh sách dự án) */
  secondaryAction?: {
    label: string
    onClick: () => void
  }
}

const getStatusIcon = (statusCode?: number) => {
  if (statusCode === 403 || statusCode === 401) return cilLockLocked
  if (statusCode === 404) return cilMagnifyingGlass
  return cilWarning
}

const getAccentColor = (
  statusCode?: number,
  explicit?: ErrorStatusPageProps['accentColor'],
): 'danger' | 'warning' | 'info' | 'primary' => {
  if (explicit) return explicit
  if (statusCode === 403 || statusCode === 401) return 'danger'
  if (statusCode === 404) return 'warning'
  if (statusCode && statusCode >= 500) return 'danger'
  return 'primary'
}

const ErrorStatusPage: React.FC<ErrorStatusPageProps> = ({
  statusCode,
  defaultTitle,
  defaultMessage,
  errorInfo,
  accentColor,
  embedded = false,
  showReload = false,
  onRetry,
  secondaryAction,
}) => {
  const navigate = useNavigate()
  const location = useLocation()

  const stateContext = (location.state as Partial<ErrorContextPayload> | null) || null
  const storedContext = !embedded ? getLastErrorContext(statusCode) : null

  const resolvedStatus =
    errorInfo?.status ?? stateContext?.status ?? storedContext?.status ?? statusCode

  const color = getAccentColor(resolvedStatus, accentColor)
  const icon = getStatusIcon(resolvedStatus)

  const resolvedPath =
    errorInfo?.path ||
    stateContext?.path ||
    storedContext?.path ||
    (resolvedStatus === 404 && location.pathname !== '/404'
      ? `${location.pathname}${location.search}`
      : undefined)

  const resolvedTitle =
    errorInfo?.title ||
    stateContext?.title ||
    defaultTitle ||
    getDefaultErrorTitle(resolvedStatus)

  const resolvedMessage =
    errorInfo?.message ||
    stateContext?.message ||
    storedContext?.message ||
    (resolvedStatus === 404 && resolvedPath
      ? `Không tìm thấy đường dẫn "${resolvedPath}" trên hệ thống. Trang có thể đã bị xóa, đổi đường dẫn hoặc bạn đã nhập sai địa chỉ.`
      : defaultMessage || getDefaultErrorMessage(resolvedStatus))

  const resolvedDetail =
    errorInfo?.detail ||
    stateContext?.detail ||
    storedContext?.detail

  const resolvedCode =
    errorInfo?.code ||
    stateContext?.code ||
    storedContext?.code

  const resolvedTraceId =
    errorInfo?.traceId ||
    stateContext?.traceId ||
    storedContext?.traceId

  const handleGoDashboard = () => {
    clearLastErrorContext()
    navigate('/dashboard', { replace: true })
  }

  const handleGoBack = () => {
    if (secondaryAction) {
      secondaryAction.onClick()
      return
    }
    if (window.history.length > 1) {
      navigate(-1)
    } else {
      handleGoDashboard()
    }
  }

  const handleReload = () => {
    if (onRetry) {
      onRetry()
    } else {
      window.location.reload()
    }
  }

  const cardContent = (
    <CCard className="border-0 shadow-sm rounded-4 overflow-hidden">
      <CCardBody className="p-4 p-md-5 text-center">
        <div className="d-inline-flex align-items-center justify-content-center mb-3">
          <div
            className={`rounded-circle d-inline-flex align-items-center justify-content-center bg-${color} bg-opacity-10 text-${color}`}
            style={{ width: 68, height: 68 }}
          >
            <CIcon icon={icon} size="xxl" />
          </div>
        </div>

        <div className="mb-2">
          {resolvedStatus ? (
            <div className={`display-3 fw-bold text-${color} lh-1 mb-2`}>
              {resolvedStatus}
            </div>
          ) : null}
          <h4 className="fw-bold mb-2">{resolvedTitle}</h4>
        </div>

        {/* Hộp hiển thị lý do chính xác */}
        <div
          className={`text-start rounded-3 border border-${color} border-opacity-25 bg-${color} bg-opacity-10 p-3 p-md-4 my-4`}
        >
          <div className={`small fw-semibold text-uppercase text-${color} mb-1`}>
            Nguyên nhân chi tiết
          </div>
          <div className="fw-medium text-body" style={{ wordBreak: 'break-word' }}>
            {resolvedMessage}
          </div>
          {resolvedDetail && resolvedDetail !== resolvedMessage ? (
            <div
              className="small text-body-secondary mt-2"
              style={{ wordBreak: 'break-word' }}
            >
              {resolvedDetail}
            </div>
          ) : null}

          {(resolvedCode || resolvedPath || resolvedTraceId) && (
            <div className="d-flex flex-wrap gap-2 mt-3 pt-2 border-top border-secondary border-opacity-25">
              {resolvedCode ? (
                <CBadge color="secondary" className="fw-normal px-2 py-1">
                  Mã lỗi: {resolvedCode}
                </CBadge>
              ) : null}
              {resolvedPath ? (
                <CBadge color="light" textColor="dark" className="fw-normal border px-2 py-1">
                  Đường dẫn: {resolvedPath}
                </CBadge>
              ) : null}
              {resolvedTraceId ? (
                <CBadge color="light" textColor="dark" className="fw-normal border px-2 py-1">
                  Trace ID: {resolvedTraceId}
                </CBadge>
              ) : null}
            </div>
          )}
        </div>

        {/* Các nút điều hướng */}
        <div className="d-flex flex-wrap justify-content-center gap-2 mt-4">
          <CButton
            color="primary"
            className="px-4 d-inline-flex align-items-center gap-2 fw-semibold"
            onClick={handleGoDashboard}
          >
            <CIcon icon={cilHome} />
            Quay về trang chủ (Dashboard)
          </CButton>

          <CButton
            color="secondary"
            variant="outline"
            className="px-3 d-inline-flex align-items-center gap-2"
            onClick={handleGoBack}
          >
            <CIcon icon={cilArrowLeft} />
            {secondaryAction ? secondaryAction.label : 'Quay lại trang trước'}
          </CButton>

          {(showReload || onRetry) && (
            <CButton
              color="info"
              variant="outline"
              className="px-3 d-inline-flex align-items-center gap-2"
              onClick={handleReload}
            >
              <CIcon icon={cilReload} />
              Thử tải lại
            </CButton>
          )}
        </div>
      </CCardBody>
    </CCard>
  )

  if (embedded) {
    return (
      <CRow className="justify-content-center my-4">
        <CCol md={10} lg={8}>
          {cardContent}
        </CCol>
      </CRow>
    )
  }

  return (
    <div className="bg-body-tertiary min-vh-100 d-flex flex-row align-items-center py-4">
      <CContainer>
        <CRow className="justify-content-center">
          <CCol md={9} lg={7} xl={6}>
            {cardContent}
          </CCol>
        </CRow>
      </CContainer>
    </div>
  )
}

export default ErrorStatusPage
