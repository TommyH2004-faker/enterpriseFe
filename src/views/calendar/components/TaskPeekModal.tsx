import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CBadge,
  CButton,
  CFormInput,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CProgress,
  CSpinner,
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
import { CalendarTaskDto, CalendarTaskStatus } from 'src/types/calendar'
import {
  formatDisplayDate,
  getInitials,
  normalizeStatus,
  renderPriorityBadge,
  renderStatusBadge,
  renderTaskRelationBadge,
} from '../calendarHelpers'

interface TaskPeekModalProps {
  task: CalendarTaskDto | null
  projectStartDate?: string | null
  projectEndDate?: string | null
  onClose: () => void
  onOpenFullDetail: (task: CalendarTaskDto) => void
  onRemindTask: (task: CalendarTaskDto) => void
  onQuickStatusChange?: (
    task: CalendarTaskDto,
    nextStatus: 'Todo' | 'InProgress' | 'Review',
  ) => Promise<boolean>
  onQuickDueDateChange?: (task: CalendarTaskDto, nextDueYmd: string) => Promise<boolean>
}

const getTodayLocalYmd = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export const TaskPeekModal: React.FC<TaskPeekModalProps> = ({
  task,
  projectStartDate,
  projectEndDate,
  onClose,
  onOpenFullDetail,
  onRemindTask,
  onQuickStatusChange,
  onQuickDueDateChange,
}) => {
  const navigate = useNavigate()
  const [updatingQuick, setUpdatingQuick] = useState(false)

  if (!task) return null

  const currentStatus: CalendarTaskStatus = normalizeStatus(task.status)
  const isDone = currentStatus === 'Done'
  const isReview = currentStatus === 'Review'
  const isOverdue = Boolean(task.isOverdue) && !isDone
  const dueYmd = task.dueDate ? task.dueDate.slice(0, 10) : ''
  const todayLocalYmd = getTodayLocalYmd()
  const projectStartYmd = projectStartDate ? projectStartDate.slice(0, 10) : undefined
  const projectEndYmd = projectEndDate ? projectEndDate.slice(0, 10) : undefined
  const isProjectExpired = Boolean(projectEndYmd && projectEndYmd < todayLocalYmd)

  const handleQuickStatus = async (next: 'Todo' | 'InProgress' | 'Review') => {
    if (!onQuickStatusChange || next === currentStatus || updatingQuick) return
    setUpdatingQuick(true)
    try {
      await onQuickStatusChange(task, next)
    } finally {
      setUpdatingQuick(false)
    }
  }

  const handleQuickDate = async (nextYmd: string) => {
    if (!onQuickDueDateChange || !nextYmd || nextYmd === dueYmd || updatingQuick) return
    setUpdatingQuick(true)
    try {
      await onQuickDueDateChange(task, nextYmd)
    } finally {
      setUpdatingQuick(false)
    }
  }

  const quickStatuses: Array<{
    key: 'Todo' | 'InProgress' | 'Review'
    label: string
    disabled?: boolean
    hint?: string
  }> = [
    {
      key: 'Todo',
      label: 'Cần làm',
    },
    {
      key: 'InProgress',
      label: 'Đang thực hiện',
    },
    {
      key: 'Review',
      label: 'Gửi Chờ duyệt',
    },
  ]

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
            {renderTaskRelationBadge(task, true)}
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
              style={{ minHeight: '36px' }}
              onClick={() => {
                const target = task
                onClose()
                onRemindTask(target)
              }}
            >
              <CIcon icon={cilBell} className="me-1" />
              Nhắc tiến độ &amp; hạn chót
            </CButton>
          )}
        </div>

        {/* Chuyển nhanh trạng thái ngay trên Lịch (1 chạm, không cần mở thêm modal thứ 2) */}
        {task.canEdit && !isDone && onQuickStatusChange && (
          <div className="mb-3 p-2 px-3 rounded-3 bg-primary bg-opacity-10 border border-primary border-opacity-25 d-flex flex-wrap align-items-center justify-content-between gap-2">
            <span className="small fw-semibold text-dark">
              Cập nhật nhanh tiến độ:
              {updatingQuick && <CSpinner size="sm" className="ms-2" />}
            </span>
            <div className="d-flex flex-wrap gap-1">
              {quickStatuses.map((st) => {
                const isActive = currentStatus === st.key
                return (
                  <CButton
                    key={st.key}
                    size="sm"
                    color={isActive ? 'primary' : 'light'}
                    className={`border fw-medium ${isActive ? '' : 'bg-white text-dark'}`}
                    disabled={updatingQuick || isActive || Boolean(st.disabled)}
                    title={st.hint}
                    onClick={() => void handleQuickStatus(st.key)}
                  >
                    {st.label}
                  </CButton>
                )
              })}
            </div>
          </div>
        )}

        <div className="row g-3 mb-3">
          <div className="col-12 col-sm-6">
            <div className="p-3 rounded-3 bg-light border border-light-subtle h-100">
              <div className="small text-secondary mb-1">
                <CIcon icon={cilCalendar} size="sm" className="me-1" />
                Ngày bắt đầu
              </div>
              <div className="fw-bold text-dark fs-6">{formatDisplayDate(task.startDate)}</div>
            </div>
          </div>

          <div className="col-12 col-sm-6">
            <div
              className={`p-3 rounded-3 border h-100 ${
                isOverdue
                  ? 'bg-danger bg-opacity-10 border-danger'
                  : 'bg-light border-light-subtle'
              }`}
            >
              <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
                <span className="small text-secondary">
                  <CIcon icon={cilCalendar} size="sm" className="me-1" />
                  Hạn hoàn thành
                </span>
              </div>
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div className={`fw-bold fs-6 ${isOverdue ? 'text-danger' : 'text-dark'}`}>
                  {formatDisplayDate(task.dueDate)}
                </div>
                {task.canEdit && !isDone && onQuickDueDateChange && (
                  <CFormInput
                    type="date"
                    size="sm"
                    value={dueYmd}
                    min={projectStartYmd}
                    max={projectEndYmd}
                    disabled={updatingQuick}
                    style={{ width: '142px' }}
                    title={
                      isProjectExpired && projectEndYmd
                        ? `Dự án đã quá hạn (${projectEndYmd.split('-').reverse().join('/')}) — cần gia hạn dự án trước khi dời hạn muộn hơn`
                        : 'Đổi nhanh hạn hoàn thành'
                    }
                    onChange={(e) => {
                      if (e.target.value) {
                        void handleQuickDate(e.target.value)
                      }
                    }}
                  />
                )}
              </div>
              {isProjectExpired && projectEndYmd && (
                <div className="text-warning-emphasis mt-1" style={{ fontSize: '11px' }}>
                  Dự án đã quá hạn ({projectEndYmd.split('-').reverse().join('/')}) — Quản lý cần
                  gia hạn dự án trước khi dời hạn muộn hơn.
                </div>
              )}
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
            const bid = task.boardId
            const tid = task.id
            onClose()
            const query = bid ? `boardId=${bid}&taskId=${tid}` : `taskId=${tid}`
            navigate(`/projects/${pid}/kanban?${query}`)
          }}
        >
          <CIcon icon={cilViewColumn} className="me-1" />
          Mở trên Kanban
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
            {task.canEdit ? 'Mở chi tiết & Checklist / Bình luận' : 'Xem đầy đủ chi tiết'}
          </CButton>
        </div>
      </CModalFooter>
    </CModal>
  )
}
