// src/views/projects/components/ProjectStatusModal.tsx

import React, { useEffect, useState } from 'react'
import {
  CAlert,
  CButton,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CBadge,
  CFormLabel,
  CFormTextarea,
  CListGroup,
  CListGroupItem,
  CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import {
  cilMediaPlay,
  cilMediaPause,
  cilCheckCircle,
  cilBan,
  cilReload,
  cilListRich,
} from '@coreui/icons'
import { ProjectStatus } from 'src/types/ProjectType/project'
import { confirmToast } from 'src/utils/confirmToast'

interface StatusAction {
  label: string
  description: string
  icon: any
  color: string
  badgeColor: string
  handler: () => void
}

interface Props {
  visible: boolean
  projectName: string
  projectCode: string
  currentStatus: ProjectStatus
  allowedActions?: string[]
  progress?: number
  loading?: boolean
  onClose: () => void
  onStart: () => void
  onHold: (reason: string) => void
  onResume: () => void
  onReturnToPlanning?: () => void
  onComplete: () => void
  onCancel: (reason: string) => void
  onReopen: () => void
}

const STATUS_LABEL: Record<string, { label: string; color: string }> = {
  Planning: { label: 'Đang lên kế hoạch', color: 'info' },
  Active: { label: 'Đang hoạt động', color: 'success' },
  OnHold: { label: 'Tạm dừng', color: 'warning' },
  Completed: { label: 'Hoàn thành', color: 'primary' },
  Cancelled: { label: 'Đã hủy', color: 'danger' },
}

const ProjectStatusModal: React.FC<Props> = ({
  visible,
  projectName,
  projectCode,
  currentStatus,
  allowedActions,
  progress = 0,
  loading = false,
  onClose,
  onStart,
  onHold,
  onResume,
  onReturnToPlanning,
  onComplete,
  onCancel,
  onReopen,
}) => {
  const [pendingReasonAction, setPendingReasonAction] = useState<'hold' | 'cancel' | null>(null)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')

  useEffect(() => {
    if (!visible) {
      setPendingReasonAction(null)
      setReason('')
      setReasonError('')
    }
  }, [visible])

  const statusInfo = STATUS_LABEL[currentStatus] ?? { label: currentStatus, color: 'secondary' }

  const allowedSet = allowedActions
    ? new Set(allowedActions.map((a) => String(a).trim().toLowerCase()))
    : null
  const isAllowed = (actionKey: string) => (allowedSet ? allowedSet.has(actionKey) : true)

  const handleConfirmReturnToPlanning = async () => {
    if (!onReturnToPlanning) return
    const confirmed = await confirmToast({
      title: `Chuyển dự án "${projectName}" về Đang lên kế hoạch?`,
      description:
        'Toàn bộ trạng thái và dữ liệu công việc hiện có vẫn được giữ nguyên (không xóa tiến độ); hệ thống chỉ tạm khóa kéo thả ngoài cột Cần làm cho đến khi dự án được kích hoạt lại.',
      confirmText: 'Chuyển về lên kế hoạch',
      cancelText: 'Hủy',
      variant: 'info',
    })
    if (confirmed) {
      onReturnToPlanning()
    }
  }

  const openReasonConfirm = (mode: 'hold' | 'cancel') => {
    setPendingReasonAction(mode)
    setReason('')
    setReasonError('')
  }

  const handleSubmitReasonConfirm = () => {
    const trimmed = reason.trim()
    if (!trimmed) {
      setReasonError(
        pendingReasonAction === 'cancel'
          ? 'Vui lòng nhập lý do hủy dự án.'
          : 'Vui lòng nhập lý do tạm dừng dự án.',
      )
      return
    }

    if (pendingReasonAction === 'hold') {
      onHold(trimmed)
    } else if (pendingReasonAction === 'cancel') {
      onCancel(trimmed)
    }
  }

  const actions: StatusAction[] = []

  if (currentStatus === 'Planning' && isAllowed('start')) {
    actions.push({
      label: 'Bắt đầu dự án',
      description: 'Chuyển dự án sang trạng thái Đang hoạt động',
      icon: cilMediaPlay,
      color: 'success',
      badgeColor: 'success',
      handler: onStart,
    })
  }

  if (currentStatus === 'Active') {
    if (isAllowed('hold')) {
      actions.push({
        label: 'Tạm dừng',
        description: 'Tạm dừng dự án và tạm khóa tạo/sửa/kéo thả công việc cho đến khi tiếp tục.',
        icon: cilMediaPause,
        color: 'warning',
        badgeColor: 'warning',
        handler: () => openReasonConfirm('hold'),
      })
    }
    if (isAllowed('complete')) {
      actions.push({
        label: 'Hoàn thành',
        description: 'Đánh dấu dự án đã hoàn thành',
        icon: cilCheckCircle,
        color: 'primary',
        badgeColor: 'primary',
        handler: onComplete,
      })
    }
    if (isAllowed('cancel')) {
      actions.push({
        label: 'Hủy dự án',
        description: 'Ngừng triển khai dự án (chỉ Quản trị viên mới có thể mở lại sau khi hủy)',
        icon: cilBan,
        color: 'danger',
        badgeColor: 'danger',
        handler: () => openReasonConfirm('cancel'),
      })
    }
  }

  if (currentStatus === 'Cancelled' && isAllowed('reopen')) {
    actions.push({
      label: 'Khởi động lại dự án',
      description: 'Đưa dự án đã hủy quay trở lại trạng thái Đang hoạt động',
      icon: cilReload,
      color: 'success',
      badgeColor: 'success',
      handler: onReopen,
    })
  }

  if (currentStatus === 'Completed' && isAllowed('reopen')) {
    actions.push({
      label: 'Mở lại dự án',
      description: 'Đưa dự án đã hoàn thành quay trở lại trạng thái Đang hoạt động',
      icon: cilReload,
      color: 'success',
      badgeColor: 'success',
      handler: onReopen,
    })
  }

  if (currentStatus === 'OnHold') {
    if (isAllowed('resume')) {
      actions.push({
        label: 'Kích hoạt lại',
        description: 'Đưa dự án tạm dừng trở lại trạng thái đang hoạt động',
        icon: cilReload,
        color: 'success',
        badgeColor: 'success',
        handler: onResume,
      })
    }
  }

  return (
    <CModal visible={visible} onClose={onClose} alignment="center" size="lg">
      <CModalHeader>
        <CModalTitle>
          <div className="d-flex align-items-center gap-2">
            {pendingReasonAction === 'hold'
              ? 'Xác nhận tạm dừng dự án'
              : pendingReasonAction === 'cancel'
                ? 'Xác nhận hủy dự án'
                : 'Thay đổi trạng thái dự án'}
          </div>
        </CModalTitle>
      </CModalHeader>

      <CModalBody>
        {/* Project info */}
        <div
          className="p-3 mb-4 rounded"
          style={{
            background: 'var(--cui-body-bg, #f8f9fa)',
            border: '1px solid var(--cui-border-color, #dee2e6)',
          }}
        >
          <div className="fw-semibold">{projectName}</div>
          <div className="small text-body-secondary mb-2">Mã dự án: {projectCode}</div>
          <div className="d-flex align-items-center gap-2">
            <span className="small text-body-secondary">Trạng thái hiện tại:</span>
            <CBadge color={statusInfo.color} className="px-2 py-1">
              {statusInfo.label}
            </CBadge>
            {progress > 0 && (
              <span className="small text-body-secondary ms-2">Tiến độ: {progress}%</span>
            )}
          </div>
        </div>

        {pendingReasonAction ? (
          <div>
            <CAlert color={pendingReasonAction === 'cancel' ? 'danger' : 'warning'} className="mb-3">
              {pendingReasonAction === 'cancel' ? (
                <>
                  <strong>Lưu ý quan trọng:</strong> Hủy dự án sẽ khóa toàn bộ công việc, bình luận và
                  tài liệu trong dự án. Chỉ Quản trị viên mới có thể mở lại dự án sau khi đã hủy.
                </>
              ) : (
                <>
                  <strong>Lưu ý:</strong> Khi tạm dừng, thành viên sẽ không thể tạo mới, chỉnh sửa hoặc
                  kéo thả công việc cho đến khi dự án được kích hoạt lại.
                </>
              )}
            </CAlert>

            <div className="mb-2">
              <CFormLabel htmlFor="project-status-reason" className="fw-semibold">
                {pendingReasonAction === 'cancel' ? 'Lý do hủy dự án' : 'Lý do tạm dừng dự án'}{' '}
                <span className="text-danger">*</span>
              </CFormLabel>
              <CFormTextarea
                id="project-status-reason"
                rows={3}
                value={reason}
                disabled={loading}
                invalid={Boolean(reasonError)}
                placeholder={
                  pendingReasonAction === 'cancel'
                    ? 'Ví dụ: Thay đổi kế hoạch kinh doanh, gộp sang dự án khác...'
                    : 'Ví dụ: Chờ phê duyệt ngân sách hoặc bổ sung nhân sự...'
                }
                onChange={(e) => {
                  setReason(e.target.value)
                  if (reasonError) setReasonError('')
                }}
              />
              {reasonError && <div className="text-danger small mt-1">{reasonError}</div>}
            </div>
          </div>
        ) : actions.length === 0 ? (
          <div className="text-center text-body-secondary py-3">
            <div className="mb-1">Không có hành động nào khả dụng</div>
            <div className="small">Dự án ở trạng thái không thể thay đổi.</div>
          </div>
        ) : (
          <>
            <div
              className="small text-body-secondary fw-semibold mb-2 text-uppercase"
              style={{ letterSpacing: '0.05em' }}
            >
              Chọn hành động
            </div>
            <CListGroup>
              {actions.map((action) => (
                <CListGroupItem
                  key={action.label}
                  onClick={() => {
                    if (!loading) {
                      action.handler()
                    }
                  }}
                  className="d-flex align-items-center gap-3 py-3 border-0"
                  style={{
                    cursor: loading ? 'not-allowed' : 'pointer',
                    transition: 'background 0.15s',
                    opacity: loading ? 0.6 : 1,
                  }}
                >
                  <div
                    className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                    style={{
                      width: 38,
                      height: 38,
                      background: `var(--cui-${action.color}-bg, rgba(0,0,0,.05))`,
                    }}
                  >
                    <CIcon icon={action.icon} className={`text-${action.color}`} />
                  </div>

                  <div className="text-start">
                    <div className="fw-semibold">{action.label}</div>
                    <div className="small text-body-secondary">{action.description}</div>
                  </div>
                </CListGroupItem>
              ))}
            </CListGroup>
          </>
        )}
      </CModalBody>

      <CModalFooter>
        {pendingReasonAction ? (
          <>
            <CButton
              color="light"
              disabled={loading}
              onClick={() => {
                setPendingReasonAction(null)
                setReason('')
                setReasonError('')
              }}
            >
              Quay lại
            </CButton>
            <CButton
              color={pendingReasonAction === 'cancel' ? 'danger' : 'warning'}
              disabled={loading}
              onClick={handleSubmitReasonConfirm}
            >
              {loading ? (
                <CSpinner size="sm" />
              ) : pendingReasonAction === 'cancel' ? (
                'Xác nhận hủy dự án'
              ) : (
                'Xác nhận tạm dừng'
              )}
            </CButton>
          </>
        ) : (
          <CButton color="light" onClick={onClose} disabled={loading}>
            Đóng
          </CButton>
        )}
      </CModalFooter>
    </CModal>
  )
}

export default ProjectStatusModal
