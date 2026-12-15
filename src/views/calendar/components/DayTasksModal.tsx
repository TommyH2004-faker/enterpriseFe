import React from 'react'
import {
  CButton,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilCalendar, cilPlus, cilWarning } from '@coreui/icons'
import { format } from 'date-fns'
import { vi } from 'date-fns/locale'
import { CalendarTaskDto } from 'src/types/calendar'
import {
  DayTaskEntry,
  formatDisplayDate,
  getInitials,
  normalizeStatus,
  renderPriorityBadge,
  renderStatusBadge,
} from '../calendarHelpers'

interface DayTasksModalProps {
  day: Date | null
  entries: DayTaskEntry[]
  canCreate: boolean
  onClose: () => void
  onSelectTask: (task: CalendarTaskDto) => void
  onCreateOnDay?: (day: Date) => void
}

export const DayTasksModal: React.FC<DayTasksModalProps> = ({
  day,
  entries,
  canCreate,
  onClose,
  onSelectTask,
  onCreateOnDay,
}) => {
  if (!day) return null

  return (
    <CModal visible={Boolean(day)} onClose={onClose} alignment="center" size="lg">
      <CModalHeader>
        <CModalTitle className="d-flex align-items-center gap-2 fs-5 fw-bold">
          <CIcon icon={cilCalendar} className="text-primary" />
          <span>
            Công việc ngày {format(day, 'dd/MM/yyyy')} ({format(day, 'EEEE', { locale: vi })})
          </span>
        </CModalTitle>
      </CModalHeader>
      <CModalBody className="p-3" style={{ maxHeight: '65vh', overflowY: 'auto' }}>
        {entries.length === 0 ? (
          <div className="text-center text-secondary py-4">
            Chưa có công việc nào trong ngày này.
          </div>
        ) : (
          <div className="d-flex flex-column gap-2">
            {entries.map(({ task, spanType }) => {
              const isDone = normalizeStatus(task.status) === 'Done'
              const isOverdue = Boolean(task.isOverdue) && !isDone
              return (
                <div
                  key={`${task.id}-${spanType}`}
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
                  className={`p-3 rounded-3 border ${
                    isOverdue
                      ? 'border-danger bg-danger bg-opacity-10'
                      : isDone
                        ? 'border-success-subtle bg-light opacity-75'
                        : 'border-secondary-subtle bg-white'
                  }`}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="d-flex justify-content-between align-items-start gap-2">
                    <div className="d-flex align-items-center gap-2">
                      {isOverdue && <CIcon icon={cilWarning} className="text-danger" />}
                      <span
                        className={`fw-bold ${
                          isDone ? 'text-decoration-line-through text-secondary' : 'text-dark'
                        }`}
                      >
                        {task.title}
                      </span>
                    </div>
                    <div className="d-flex align-items-center gap-1 flex-shrink-0">
                      {renderStatusBadge(task.status)}
                      {renderPriorityBadge(task.priority)}
                    </div>
                  </div>

                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-2 small text-secondary">
                    <span>
                      Dự án: <strong className="text-dark">{task.projectName}</strong> • Bắt đầu:{' '}
                      {formatDisplayDate(task.startDate)} • Hạn: {formatDisplayDate(task.dueDate)}
                    </span>

                    <div className="d-flex align-items-center gap-1">
                      {(task.assignees ?? []).slice(0, 3).map((a) => (
                        <span
                          key={a.id}
                          className="badge rounded-pill bg-primary bg-opacity-10 text-primary border border-primary-subtle"
                        >
                          {getInitials(a.name)} • {a.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CModalBody>
      <CModalFooter className="d-flex justify-content-between">
        <div>
          {canCreate && onCreateOnDay && (
            <CButton
              color="primary"
              variant="outline"
              style={{ minHeight: '38px' }}
              onClick={() => {
                const selected = day
                onClose()
                onCreateOnDay(selected)
              }}
            >
              <CIcon icon={cilPlus} className="me-1" />
              Tạo việc ngày {format(day, 'dd/MM/yyyy')}
            </CButton>
          )}
        </div>
        <CButton color="secondary" variant="outline" onClick={onClose} style={{ minHeight: '38px' }}>
          Đóng
        </CButton>
      </CModalFooter>
    </CModal>
  )
}
