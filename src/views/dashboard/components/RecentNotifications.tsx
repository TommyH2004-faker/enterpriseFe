import React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CBadge,
  CCard,
  CCardBody,
  CCardHeader,
  CSpinner,
} from '@coreui/react'
import {
  getNotificationTypeMeta,
  resolveNotificationTarget,
  type NotificationDto,
  type SystemNotificationDto,
} from 'src/types/notifications'

interface RecentNotificationsProps {
  isAdmin?: boolean
  items: SystemNotificationDto[]
  personalItems?: NotificationDto[]
  total: number
  loading: boolean
  error: string | null
  onRetry: () => void
}

const formatDateTime = (value: string) => {
  if (!value) return '--'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '--'

  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

const getStatusLabel = (status: string): string => {
  switch (status?.toLowerCase()) {
    case 'published':
      return 'Đã phát hành'
    case 'draft':
      return 'Bản nháp'
    case 'cancelled':
      return 'Đã hủy'
    default:
      return status || 'Không rõ trạng thái'
  }
}

const getPriorityLabel = (priority: string): string => {
  switch (priority?.toLowerCase()) {
    case 'critical':
      return 'Khẩn cấp'
    case 'high':
      return 'Cao'
    case 'normal':
      return 'Bình thường'
    case 'low':
      return 'Thấp'
    default:
      return priority || 'Không rõ ưu tiên'
  }
}

const getStatusColor = (status: string): string => {
  switch (status?.toLowerCase()) {
    case 'published':
      return 'success'
    case 'draft':
      return 'warning'
    case 'cancelled':
      return 'danger'
    default:
      return 'secondary'
  }
}

const getPriorityColor = (priority: string): string => {
  switch (priority?.toLowerCase()) {
    case 'critical':
      return 'danger'
    case 'high':
      return 'warning'
    case 'normal':
      return 'info'
    case 'low':
      return 'secondary'
    default:
      return 'secondary'
  }
}

const RecentNotifications: React.FC<RecentNotificationsProps> = ({
  isAdmin = false,
  items,
  personalItems = [],
  total,
  loading,
  error,
  onRetry,
}) => {
  const navigate = useNavigate()

  const unreadCount = isAdmin
    ? items.reduce((sum, item) => {
        const activeRecipients = (item.recipients ?? []).filter(
          (recipient) => !recipient.isArchived && !recipient.isDeleted,
        )
        return sum + activeRecipients.filter((recipient) => !recipient.isRead).length
      }, 0)
    : personalItems.filter((item) => !item.isRead).length

  const isEmpty = isAdmin ? items.length === 0 : personalItems.length === 0

  return (
    <CCard className="w-100 h-100">
      <CCardHeader className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
        <strong>{isAdmin ? 'Thông báo hệ thống gần đây' : 'Thông báo gần đây của bạn'}</strong>

        <div className="d-flex align-items-center gap-2 flex-wrap">
          <CBadge color="secondary">{total} thông báo</CBadge>

          {unreadCount > 0 && (
            <CBadge color="danger">
              {isAdmin ? `${unreadCount} lượt chưa đọc` : `${unreadCount} chưa đọc`}
            </CBadge>
          )}
        </div>
      </CCardHeader>

      <CCardBody className="p-0">
        {loading ? (
          <div
            className="d-flex justify-content-center align-items-center"
            style={{ height: 320 }}
          >
            <CSpinner color="primary" />
          </div>
        ) : error ? (
          <div className="p-3 text-center" style={{ minHeight: 320 }}>
            <p className="text-danger mb-2">{error}</p>
            <button
              type="button"
              className="btn btn-sm btn-outline-primary"
              onClick={onRetry}
            >
              Thử lại
            </button>
          </div>
        ) : isEmpty ? (
          <div
            className="d-flex justify-content-center align-items-center text-body-secondary"
            style={{ height: 320 }}
          >
            {isAdmin ? 'Chưa có thông báo hệ thống nào.' : 'Chưa có thông báo nào.'}
          </div>
        ) : (
          <div
            className="recent-dashboard-scroll"
            style={{
              height: 320,
              maxHeight: 320,
              minHeight: 0,
              overflowY: 'auto',
              overflowX: 'hidden',
              overscrollBehaviorY: 'contain',
            }}
          >
            <ul className="list-group list-group-flush">
              {isAdmin
                ? items.map((item) => {
                    const activeRecipients = (item.recipients ?? []).filter(
                      (recipient) =>
                        !recipient.isArchived && !recipient.isDeleted,
                    )

                    const readCount = activeRecipients.filter(
                      (recipient) => recipient.isRead,
                    ).length

                    const itemUnreadCount = activeRecipients.length - readCount

                    return (
                      <li
                        key={item.id}
                        className="list-group-item px-3 py-3"
                        style={{ minWidth: 0 }}
                      >
                        <div className="d-flex align-items-start gap-2">
                          {itemUnreadCount > 0 && (
                            <span
                              className="rounded-circle bg-primary mt-2 flex-shrink-0"
                              style={{ width: 8, height: 8 }}
                              aria-label="Có người chưa đọc"
                              title="Có người chưa đọc"
                            />
                          )}

                          <div
                            className="min-w-0 flex-grow-1"
                            style={{ overflowWrap: 'anywhere' }}
                          >
                            <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap">
                              <div
                                className="fw-semibold"
                                style={{
                                  minWidth: 0,
                                  overflowWrap: 'anywhere',
                                  whiteSpace: 'pre-line',
                                }}
                              >
                                {item.title || 'Thông báo'}
                              </div>

                              <div className="d-flex align-items-center gap-1 flex-wrap">
                                <CBadge
                                  color={getStatusColor(item.status)}
                                  style={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}
                                >
                                  Trạng thái: {getStatusLabel(item.status)}
                                </CBadge>

                                <CBadge
                                  color={getPriorityColor(item.priority)}
                                  style={{ whiteSpace: 'normal', overflowWrap: 'anywhere' }}
                                >
                                  Mức độ: {getPriorityLabel(item.priority)}
                                </CBadge>
                              </div>
                            </div>

                            {item.senderName && (
                              <div
                                className="small text-body-secondary mt-1"
                                style={{ overflowWrap: 'anywhere' }}
                              >
                                Người gửi: {item.senderName}
                              </div>
                            )}

                            {item.content && (
                              <div
                                className="small text-body-secondary mt-1"
                                style={{
                                  overflowWrap: 'anywhere',
                                  whiteSpace: 'pre-line',
                                }}
                              >
                                {item.content}
                              </div>
                            )}

                            <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap mt-2">
                              <span className="small text-body-secondary">
                                Gửi lúc: {formatDateTime(item.createdAt)}
                              </span>

                              <span
                                className="small text-body-secondary"
                                style={{ overflowWrap: 'anywhere' }}
                              >
                                {readCount}/{activeRecipients.length} người đã đọc
                                {itemUnreadCount > 0 && (
                                  <span className="text-danger">
                                    {' '}· {itemUnreadCount} chưa đọc
                                  </span>
                                )}
                              </span>
                            </div>
                          </div>
                        </div>
                      </li>
                    )
                  })
                : personalItems.map((item) => {
                    const meta = getNotificationTypeMeta(item.type, item.notificationCode)
                    const target = resolveNotificationTarget(item)

                    return (
                      <li
                        key={item.id}
                        className="list-group-item px-3 py-3"
                        style={{ minWidth: 0, cursor: target ? 'pointer' : 'default' }}
                        onClick={() => target && navigate(target)}
                      >
                        <div className="d-flex align-items-start gap-2">
                          {!item.isRead && (
                            <span
                              className="rounded-circle bg-primary mt-2 flex-shrink-0"
                              style={{ width: 8, height: 8 }}
                              aria-label="Chưa đọc"
                              title="Chưa đọc"
                            />
                          )}

                          <div
                            className="min-w-0 flex-grow-1"
                            style={{ overflowWrap: 'anywhere' }}
                          >
                            <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap">
                              <div
                                className="fw-semibold"
                                style={{
                                  minWidth: 0,
                                  overflowWrap: 'anywhere',
                                  whiteSpace: 'pre-line',
                                }}
                              >
                                {item.title || 'Thông báo'}
                              </div>

                              <CBadge color={meta.badgeColor} shape="rounded-pill">
                                {meta.label}
                              </CBadge>
                            </div>

                            <div
                              className="small text-body-secondary mt-1"
                              style={{ overflowWrap: 'anywhere' }}
                            >
                              {item.senderName || 'Hệ thống'}
                            </div>

                            {item.content && (
                              <div
                                className="small text-body-secondary mt-1"
                                style={{
                                  overflowWrap: 'anywhere',
                                  whiteSpace: 'pre-line',
                                }}
                              >
                                {item.content}
                              </div>
                            )}

                            <div className="d-flex justify-content-between align-items-center gap-2 mt-2">
                              <span className="small text-body-secondary">
                                {formatDateTime(item.createdAt)}
                              </span>
                              {!item.isRead && (
                                <span className="small text-danger fw-medium">Chưa đọc</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </li>
                    )
                  })}
            </ul>
          </div>
        )}
      </CCardBody>
    </CCard>
  )
}

export default RecentNotifications
