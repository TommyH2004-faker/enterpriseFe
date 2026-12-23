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
} from '@coreui/icons'
import { ProjectStatus } from 'src/types/ProjectType/project'

interface StatusAction {
  label: string
  description: string
  icon: any
  color: string
  badgeColor: string
  handler: () => void
}

export interface ForceCompletePromptState {
  incompleteCount: number
  message?: string
}

interface Props {
  visible: boolean
  projectName: string
  projectCode: string
  currentStatus: ProjectStatus
  allowedActions?: string[]
  progress?: number
  loading?: boolean
  forceCompletePrompt?: ForceCompletePromptState | null
  onClose: () => void
  onStart: () => void
  onHold: (reason: string) => void
  onResume: () => void
  onComplete: () => void
  onConfirmForceComplete?: (reason: string) => void
  onCancelForceComplete?: () => void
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
  forceCompletePrompt = null,
  onClose,
  onStart,
  onHold,
  onResume,
  onComplete,
  onConfirmForceComplete,
  onCancelForceComplete,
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

  useEffect(() => {
    if (forceCompletePrompt) {
      setPendingReasonAction(null)
      setReason('')
      setReasonError('')
    }
  }, [forceCompletePrompt])

  const statusInfo = STATUS_LABEL[currentStatus] ?? { label: currentStatus, color: 'secondary' }

  const allowedSet = allowedActions
    ? new Set(allowedActions.map((a) => String(a).trim().toLowerCase()))
    : null
  const isAllowed = (actionKey: string) => (allowedSet ? allowedSet.has(actionKey) : true)

  const openReasonConfirm = (mode: 'hold' | 'cancel') => {
    setPendingReasonAction(mode)
    setReason('')
    setReasonError('')
  }

  const activeReasonMode: 'hold' | 'cancel' | 'force-complete' | null = forceCompletePrompt
    ? 'force-complete'
    : pendingReasonAction

  const handleSubmitReasonConfirm = () => {
    const trimmed = reason.trim()
    if (!trimmed) {
      setReasonError(
        activeReasonMode === 'cancel'
          ? 'Vui lòng nhập lý do hủy dự án.'
          : activeReasonMode === 'force-complete'
            ? 'Vui lòng nhập lý do hoàn thành dự án sớm.'
            : 'Vui lòng nhập lý do tạm dừng dự án.',
      )
      return
    }

    if (activeReasonMode === 'force-complete') {
      if (trimmed.length < 5) {
        setReasonError('Lý do hoàn thành sớm phải có tối thiểu 5 ký tự.')
        return
      }
      onConfirmForceComplete?.(trimmed)
      return
    }

    if (activeReasonMode === 'hold') {
      onHold(trimmed)
    } else if (activeReasonMode === 'cancel') {
      onCancel(trimmed)
    }
  }

  const actions: StatusAction[] = []

  if (currentStatus === 'Planning') {
    if (isAllowed('start')) {
      actions.push({
        label: 'Bắt đầu dự án',
        description: 'Chuyển dự án sang trạng thái Đang hoạt động',
        icon: cilMediaPlay,
        color: 'success',
        badgeColor: 'success',
        handler: onStart,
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

  return (
    <CModal visible={visible} onClose={onClose} alignment="center" size="lg">
      <CModalHeader>
        <CModalTitle>
          <div className="d-flex align-items-center gap-2">
            {activeReasonMode === 'hold'
              ? 'Xác nhận tạm dừng dự án'
              : activeReasonMode === 'cancel'
                ? 'Xác nhận hủy dự án'
                : activeReasonMode === 'force-complete'
                  ? 'Xác nhận hoàn thành dự án sớm'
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

        {activeReasonMode ? (
          <div>
            <CAlert
              color={activeReasonMode === 'cancel' ? 'danger' : 'warning'}
              className="mb-3"
            >
              {activeReasonMode === 'cancel' ? (
                <>
                  <strong>Lưu ý quan trọng:</strong> Hủy dự án sẽ khóa toàn bộ công việc, bình luận và
                  tài liệu trong dự án. Chỉ Quản trị viên mới có thể mở lại dự án sau khi đã hủy.
                </>
              ) : activeReasonMode === 'force-complete' ? (
                <>
                  <strong>Lưu ý hoàn thành sớm:</strong> Dự án hiện còn{' '}
                  <strong>{forceCompletePrompt?.incompleteCount ?? 'một số'}</strong> công việc chưa
                  hoàn thành. Chỉ <strong>Quản trị viên</strong> hoặc{' '}
                  <strong>Trưởng phòng ban chủ quản</strong> mới được phép ép hoàn thành dự án sớm
                  kèm lý do lưu nhật ký hệ thống.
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
                {activeReasonMode === 'cancel'
                  ? 'Lý do hủy dự án'
                  : activeReasonMode === 'force-complete'
                    ? 'Lý do hoàn thành sớm (tối thiểu 5 ký tự)'
                    : 'Lý do tạm dừng dự án'}{' '}
                <span className="text-danger">*</span>
              </CFormLabel>
              <CFormTextarea
                id="project-status-reason"
                rows={3}
                value={reason}
                disabled={loading}
                invalid={Boolean(reasonError)}
                placeholder={
                  activeReasonMode === 'cancel'
                    ? 'Ví dụ: Thay đổi kế hoạch kinh doanh, gộp sang dự án khác...'
                    : activeReasonMode === 'force-complete'
                      ? 'Ví dụ: Các công việc còn lại đã thống nhất chuyển sang giai đoạn 2...'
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
        {activeReasonMode ? (
          <>
            <CButton
              color="light"
              disabled={loading}
              onClick={() => {
                setPendingReasonAction(null)
                setReason('')
                setReasonError('')
                if (activeReasonMode === 'force-complete') {
                  onCancelForceComplete?.()
                }
              }}
            >
              Quay lại
            </CButton>
            <CButton
              color={
                activeReasonMode === 'cancel'
                  ? 'danger'
                  : activeReasonMode === 'force-complete'
                    ? 'primary'
                    : 'warning'
              }
              disabled={loading}
              onClick={handleSubmitReasonConfirm}
            >
              {loading ? (
                <CSpinner size="sm" />
              ) : activeReasonMode === 'cancel' ? (
                'Xác nhận hủy dự án'
              ) : activeReasonMode === 'force-complete' ? (
                'Xác nhận hoàn thành sớm'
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
