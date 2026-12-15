import React, { useEffect, useState } from 'react'
import {
  CBadge,
  CButton,
  COffcanvas,
  COffcanvasBody,
  COffcanvasHeader,
  COffcanvasTitle,
  CSpinner,
} from '@coreui/react'
import { AlertTriangle, BellRing, CheckCircle2, Clock } from 'lucide-react'
import { CalendarTaskDto } from 'src/types/calendar'
import {
  formatDisplayDate,
  normalizeStatus,
  renderPriorityBadge,
  renderStatusBadge,
} from '../calendarHelpers'

interface CalendarSidePanelProps {
  visible: boolean
  onClose: () => void
  overdueTasks: CalendarTaskDto[]
  unscheduledTasks: CalendarTaskDto[]
  loadingUnscheduled: boolean
  focusTab?: 'overdue' | 'unscheduled'
  onSelectTask: (task: CalendarTaskDto) => void
  onRemindTask: (task: CalendarTaskDto) => void
}

export const CalendarSidePanel: React.FC<CalendarSidePanelProps> = ({
  visible,
  onClose,
  overdueTasks,
  unscheduledTasks,
  loadingUnscheduled,
  focusTab,
  onSelectTask,
  onRemindTask,
}) => {
  const [activeTab, setActiveTab] = useState<'overdue' | 'unscheduled'>('overdue')

  useEffect(() => {
    if (focusTab) {
      setActiveTab(focusTab)
    }
  }, [focusTab])

  const renderTaskRow = (task: CalendarTaskDto, showDueDate: boolean) => {
    const isDone = normalizeStatus(task.status) === 'Done'
    return (
      <div
        key={task.id}
        role="button"
        tabIndex={0}
        onClick={() => {
          onClose()
          onSelectTask(task)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onClose()
            onSelectTask(task)
          }
        }}
        className={`p-3 rounded-3 border mb-2 ${
          task.isOverdue && !isDone
            ? 'border-danger-subtle bg-danger bg-opacity-10'
            : 'border-secondary-subtle bg-white'
        }`}
        style={{ cursor: 'pointer', minWidth: 0 }}
      >
        <div className="d-flex justify-content-between align-items-start gap-2 min-w-0">
          <div
            className={`fw-semibold text-break ${
              isDone ? 'text-decoration-line-through text-secondary' : 'text-dark'
            }`}
            style={{ fontSize: '13.5px' }}
          >
            {task.title}
          </div>
          {!isDone && task.canRemind && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onRemindTask(task)
              }}
              className="btn btn-sm btn-warning text-dark py-0 px-2 flex-shrink-0 d-inline-flex align-items-center justify-content-center"
              style={{ minHeight: '28px' }}
              title="Nhắc công việc cần làm & số ngày còn đến hạn (Chỉ PM / Admin)"
            >
              <BellRing size={14} />
            </button>
          )}
        </div>

        <div className="text-secondary mt-1 text-truncate" style={{ fontSize: '12px' }}>
          Dự án: <span className="fw-semibold text-dark">{task.projectName}</span>
        </div>

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-1 mt-2">
          <div className="d-flex align-items-center gap-1">
            {renderStatusBadge(task.status)}
            {renderPriorityBadge(task.priority)}
          </div>
          <span className="text-secondary fw-medium" style={{ fontSize: '11.5px' }}>
            {showDueDate ? `Hạn: ${formatDisplayDate(task.dueDate)}` : 'Chưa đặt ngày'}
          </span>
        </div>
      </div>
    )
  }

  return (
    <COffcanvas
      placement="end"
      visible={visible}
      onHide={onClose}
      style={{ width: '400px', maxWidth: '100vw' }}
    >
      <COffcanvasHeader className="border-bottom bg-white">
        <COffcanvasTitle className="fw-bold text-dark fs-6">
          Danh sách cần lưu ý
        </COffcanvasTitle>
      </COffcanvasHeader>

      <COffcanvasBody className="p-3 d-flex flex-column">
        <div className="d-flex gap-2 mb-3">
          <CButton
            size="sm"
            color={activeTab === 'overdue' ? 'danger' : 'light'}
            className="flex-fill d-flex align-items-center justify-content-center gap-1 fw-semibold border"
            style={{ minHeight: '38px' }}
            onClick={() => setActiveTab('overdue')}
          >
            <AlertTriangle size={15} />
            <span>Quá hạn</span>
            <CBadge
              color={activeTab === 'overdue' ? 'light' : 'danger'}
              className={activeTab === 'overdue' ? 'text-danger' : ''}
            >
              {overdueTasks.length}
            </CBadge>
          </CButton>

          <CButton
            size="sm"
            color={activeTab === 'unscheduled' ? 'dark' : 'light'}
            className="flex-fill d-flex align-items-center justify-content-center gap-1 fw-semibold border"
            style={{ minHeight: '38px' }}
            onClick={() => setActiveTab('unscheduled')}
          >
            <Clock size={15} />
            <span>Chưa xếp lịch</span>
            <CBadge
              color={activeTab === 'unscheduled' ? 'light' : 'secondary'}
              className={activeTab === 'unscheduled' ? 'text-dark' : ''}
            >
              {unscheduledTasks.length}
            </CBadge>
          </CButton>
        </div>

        <div className="overflow-auto flex-grow-1">
          {activeTab === 'overdue' ? (
            overdueTasks.length === 0 ? (
              <div className="text-center py-5 text-secondary">
                <CheckCircle2 size={32} className="text-success mb-2" />
                <div className="fw-semibold text-dark">Không có việc quá hạn</div>
                <div className="small">Mọi đầu việc đang đúng tiến độ.</div>
              </div>
            ) : (
              overdueTasks.map((t) => renderTaskRow(t, true))
            )
          ) : loadingUnscheduled ? (
            <div className="text-center py-5">
              <CSpinner size="sm" color="primary" />
              <div className="small text-secondary mt-2">Đang tải việc chưa xếp lịch...</div>
            </div>
          ) : unscheduledTasks.length === 0 ? (
            <div className="text-center py-5 text-secondary">
              <CheckCircle2 size={32} className="text-success mb-2" />
              <div className="fw-semibold text-dark">Tất cả việc đã có lịch</div>
              <div className="small">Không còn công việc nào bị bỏ trống ngày.</div>
            </div>
          ) : (
            unscheduledTasks.map((t) => renderTaskRow(t, false))
          )}
        </div>
      </COffcanvasBody>
    </COffcanvas>
  )
}
