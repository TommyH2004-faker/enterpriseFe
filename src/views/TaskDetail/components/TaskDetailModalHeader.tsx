import React from 'react'
import { CBadge, CButton, CModalHeader, CModalTitle, CSpinner } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import {
  cilArrowRight,
  cilCheckCircle,
  cilFolder,
  cilTask,
  cilTrash,
  cilViewColumn,
  cilWarning,
} from '@coreui/icons'
import { Sparkles } from 'lucide-react'
import { TaskDetailResponse } from 'src/types/task'

interface TaskDetailModalHeaderProps {
  task: TaskDetailResponse
  currentColumnName: string
  onOpenAiAssistant: () => void
  onGoToKanban: () => void
  onDeleteTask?: () => void
}

export const TaskDetailModalHeader: React.FC<TaskDetailModalHeaderProps> = ({
  task,
  currentColumnName,
  onOpenAiAssistant,
  onGoToKanban,
  onDeleteTask,
}) => {
  return (
    <CModalHeader className="border-bottom-0 pb-0 pt-3 px-3 px-md-4">
      <CModalTitle className="d-flex align-items-center w-100 gap-2 flex-wrap">
        <div
          className="p-2 rounded-3 bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center"
          style={{ width: 38, height: 38 }}
        >
          <CIcon icon={cilTask} />
        </div>
        <div className="flex-grow-1 min-w-0">
          <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
            <span className="badge bg-light text-secondary border font-monospace small">
              Mã việc: #{task.id ? task.id.slice(-6).toUpperCase() : '—'}
            </span>
            {task.projectName && (
              <span className="badge bg-light text-dark border d-flex align-items-center gap-1 small">
                <CIcon icon={cilFolder} size="sm" className="text-primary" />
                Dự án: {task.projectName}
              </span>
            )}
            <CBadge color="primary" shape="rounded-pill" className="px-2 py-1">
              Trạng thái: {currentColumnName}
            </CBadge>
            {task.isOverdue && (
              <CBadge
                color="danger"
                shape="rounded-pill"
                className="px-2 py-1 d-flex align-items-center gap-1"
              >
                <CIcon icon={cilWarning} size="sm" />
                Quá hạn{' '}
                {task.daysOverdue && task.daysOverdue > 0 ? `${task.daysOverdue} ngày` : ''}
              </CBadge>
            )}
            {task.isCompletedLate && (
              <CBadge color="warning" shape="rounded-pill" className="px-2 py-1 text-dark">
                Hoàn thành trễ {task.daysLate && task.daysLate > 0 ? `${task.daysLate} ngày` : ''}
              </CBadge>
            )}
          </div>
        </div>

        <div className="d-flex align-items-center gap-2 flex-wrap me-2 me-sm-4">
          <CButton
            color="info"
            variant="outline"
            size="sm"
            className="d-flex align-items-center gap-1 rounded-pill px-3 py-1 fw-semibold text-dark border-info"
            onClick={onOpenAiAssistant}
            title="Sử dụng trí tuệ nhân tạo để phân rã checklist hoặc tóm tắt thảo luận"
          >
            <Sparkles size={14} className="text-info" />
            <span>Trợ lý AI</span>
          </CButton>

          {task.canAccessProject ? (
            <CButton
              color="primary"
              variant="outline"
              size="sm"
              className="d-flex align-items-center gap-1 rounded-pill px-3 py-1 fw-semibold"
              onClick={onGoToKanban}
              title="Quay về bảng công việc của dự án này"
            >
              <CIcon icon={cilViewColumn} size="sm" />
              <span>Về bảng công việc</span>
              <CIcon icon={cilArrowRight} size="sm" />
            </CButton>
          ) : (
            <span
              className="badge bg-light text-secondary border px-2 py-1 small"
              title="Bạn chỉ được phân công công việc này và không có quyền truy cập tổng quan dự án."
            >
              Chỉ xem công việc
            </span>
          )}
          {onDeleteTask && (
            <CButton
              color="danger"
              variant="outline"
              size="sm"
              className="d-flex align-items-center gap-1 rounded-pill px-2 py-1 fw-semibold"
              onClick={onDeleteTask}
              title="Chuyển công việc vào Thùng rác"
            >
              <CIcon icon={cilTrash} size="sm" />
              <span>Xóa</span>
            </CButton>
          )}
        </div>
      </CModalTitle>
    </CModalHeader>
  )
}

interface TaskReviewGatewayBannerProps {
  canReviewApprove: boolean
  approvalLoading: boolean
  onOpenReject: () => void
  onApprove: () => void
}

export const TaskReviewGatewayBanner: React.FC<TaskReviewGatewayBannerProps> = ({
  canReviewApprove,
  approvalLoading,
  onOpenReject,
  onApprove,
}) => {
  return (
    <div className="alert alert-warning d-flex align-items-center justify-content-between p-3 mb-4 rounded-3 shadow-sm border border-warning flex-wrap gap-2">
      <div className="d-flex align-items-center gap-3">
        <div
          className="p-2 rounded-circle bg-warning bg-opacity-25 text-warning-emphasis d-flex align-items-center justify-content-center"
          style={{ width: 40, height: 40 }}
        >
          <CIcon icon={cilCheckCircle} size="lg" />
        </div>
        <div>
          <div className="fw-bold text-dark">Chờ phê duyệt kết quả</div>
          <div className="small text-muted">
            Công việc đang chờ nghiệm thu. Chỉ Quản trị viên hoặc Quản lý dự án mới có quyền Phê duyệt hoặc Yêu cầu sửa lại.
          </div>
        </div>
      </div>

      {canReviewApprove && (
        <div className="d-flex align-items-center gap-2">
          <CButton
            color="danger"
            variant="outline"
            size="sm"
            className="fw-semibold px-3"
            disabled={approvalLoading}
            onClick={onOpenReject}
          >
            Yêu cầu sửa lại
          </CButton>
          <CButton
            color="success"
            size="sm"
            className="fw-semibold text-white px-3"
            disabled={approvalLoading}
            onClick={onApprove}
          >
            {approvalLoading ? (
              <CSpinner size="sm" className="me-1" />
            ) : (
              <CIcon icon={cilCheckCircle} size="sm" className="me-1" />
            )}
            Phê duyệt Hoàn thành
          </CButton>
        </div>
      )}
    </div>
  )
}
