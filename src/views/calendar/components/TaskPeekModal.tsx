import React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CBadge,
  CButton,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CProgress,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import {
  cilArrowRight,
  cilBell,
  cilCalendar,
  cilFolder,
  cilLockLocked,
  cilPencil,
  cilUser,
  cilViewColumn,
  cilWarning,
} from '@coreui/icons'
import { CalendarTaskDto } from 'src/types/calendar'
import {
  formatDisplayDate,
  getInitials,
  normalizeStatus,
  renderPriorityBadge,
  renderStatusBadge,
} from '../calendarHelpers'

interface TaskPeekModalProps {
  task: CalendarTaskDto | null
  onClose: () => void
  onOpenFullDetail: (task: CalendarTaskDto) => void
  onRemindTask: (task: CalendarTaskDto) => void
}

export const TaskPeekModal: React.FC<TaskPeekModalProps> = ({
  task,
  onClose,
  onOpenFullDetail,
  onRemindTask,
}) => {
  const navigate = useNavigate()

  if (!task) return null

  const isDone = normalizeStatus(task.status) === 'Done'
  const isOverdue = Boolean(task.isOverdue) && !isDone

  return (
    <CModal visible={Boolean(task)} onClose={onClose} alignment="center" size="lg">
      <CModalHeader className="border-bottom">
        <CModalTitle className="d-flex flex-wrap align-items-center gap-2 fs-5 fw-bold text-dark">
          <span className={isDone ? 'text-decoration-line-through text-secondary' : ''}>
            {task.title}
          </span>
          {isOverdue && (
            <CBadge color="danger" className="d-inline-flex align-items-center gap-1">
              <CIcon icon={cilWarning} size="sm" />
              Quá hạn
            </CBadge>
          )}
          {!task.canEdit && (
            <CBadge color="secondary" className="d-inline-flex align-items-center gap-1">
              <CIcon icon={cilLockLocked} size="sm" />
              Chỉ xem
            </CBadge>
          )}
        </CModalTitle>
      </CModalHeader>

      <CModalBody className="p-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <span className="small text-body-secondary">Trạng thái:</span>
            {renderStatusBadge(task.status)}
            <span className="small text-body-secondary ms-1">Ưu tiên:</span>
            {renderPriorityBadge(task.priority)}
            <span className="badge bg-light text-dark border d-inline-flex align-items-center gap-1 px-2 py-2">
              <CIcon icon={cilFolder} size="sm" className="text-primary" />
              Dự án: {task.projectName}
            </span>
          </div>

          {!isDone && task.canRemind && (
            <CButton
              color="warning"
              size="sm"
              className="fw-bold text-dark px-3"
              style={{ minHeight: '38px' }}
              onClick={() => {
                const target = task
                onClose()
                onRemindTask(target)
              }}
            >
              <CIcon icon={cilBell} className="me-1" />
              Nhắc tiến độ & hạn chót
            </CButton>
          )}
        </div>

        <div className="row g-3 mb-3">
          <div className="col-12 col-sm-6">
            <div className="p-3 rounded-3 bg-light border border-light-subtle">
              <div className="small text-secondary mb-1">
                <CIcon icon={cilCalendar} size="sm" className="me-1" />
                Ngày bắt đầu
              </div>
              <div className="fw-bold text-dark fs-6">{formatDisplayDate(task.startDate)}</div>
            </div>
          </div>

          <div className="col-12 col-sm-6">
            <div
              className={`p-3 rounded-3 border ${
                isOverdue
                  ? 'bg-danger bg-opacity-10 border-danger'
                  : 'bg-light border-light-subtle'
              }`}
            >
              <div className="small text-secondary mb-1">
                <CIcon icon={cilCalendar} size="sm" className="me-1" />
                Hạn hoàn thành
              </div>
              <div className={`fw-bold fs-6 ${isOverdue ? 'text-danger' : 'text-dark'}`}>
                {formatDisplayDate(task.dueDate)}
              </div>
            </div>
          </div>
        </div>

        <div className="mb-3">
          <div className="d-flex justify-content-between small mb-1">
            <span className="text-secondary fw-semibold">Tiến độ thực hiện</span>
            <span className="fw-bold text-dark">{task.progress ?? 0}%</span>
          </div>
          <CProgress
            value={task.progress ?? 0}
            color={isDone ? 'success' : isOverdue ? 'danger' : 'primary'}
            height={10}
          />
        </div>

        <div className="mb-3">
          <div className="small text-secondary fw-semibold mb-2">
            <CIcon icon={cilUser} size="sm" className="me-1" />
            Người thực hiện
          </div>
          {!task.assignees || task.assignees.length === 0 ? (
            <div className="small text-warning-emphasis fw-semibold">Chưa có người nhận việc</div>
          ) : (
            <div className="d-flex flex-wrap gap-2">
              {task.assignees.map((assignee) => (
                <div
                  key={assignee.id}
                  className="d-inline-flex align-items-center gap-2 px-3 py-1 rounded-pill bg-light border"
                >
                  {assignee.avatar ? (
                    <img
                      src={assignee.avatar}
                      alt={assignee.name}
                      className="rounded-circle object-fit-cover"
                      style={{ width: '26px', height: '26px' }}
                    />
                  ) : (
                    <span
                      className="rounded-circle bg-primary text-white d-inline-flex align-items-center justify-content-center fw-bold"
                      style={{ width: '26px', height: '26px', fontSize: '11px' }}
                    >
                      {getInitials(assignee.name)}
                    </span>
                  )}
                  <span className="small fw-semibold text-dark">{assignee.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {task.description && (
          <div>
            <div className="small text-secondary fw-semibold mb-1">Mô tả công việc</div>
            <div
              className="p-3 rounded-3 bg-light border text-dark"
              style={{ fontSize: '13.5px', whiteSpace: 'pre-wrap', maxHeight: '160px', overflowY: 'auto' }}
            >
              {task.description}
            </div>
          </div>
        )}
      </CModalBody>

      <CModalFooter className="d-flex flex-wrap justify-content-between gap-2">
        <CButton
          color="info"
          variant="outline"
          style={{ minHeight: '40px' }}
          onClick={() => {
            const pid = task.projectId
            const tid = task.id
            onClose()
            navigate(`/projects/${pid}/kanban?taskId=${tid}`)
          }}
        >
          <CIcon icon={cilViewColumn} className="me-1" />
          Xem trên Kanban
        </CButton>

        <div className="d-flex gap-2">
          <CButton
            color="secondary"
            variant="outline"
            onClick={onClose}
            style={{ minHeight: '40px' }}
          >
            Đóng
          </CButton>
          <CButton
            color="primary"
            className="fw-semibold"
            style={{ minHeight: '40px' }}
            onClick={() => {
              const target = task
              onClose()
              onOpenFullDetail(target)
            }}
          >
            <CIcon icon={task.canEdit ? cilPencil : cilArrowRight} className="me-1" />
            {task.canEdit ? 'Chỉnh sửa & Checklist / Bình luận' : 'Xem đầy đủ chi tiết'}
          </CButton>
        </div>
      </CModalFooter>
    </CModal>
  )
}
