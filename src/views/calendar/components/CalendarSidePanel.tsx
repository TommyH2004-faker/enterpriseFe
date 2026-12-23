import React, { useEffect, useMemo, useState } from 'react'
import {
  CBadge,
  CButton,
  CCloseButton,
  COffcanvas,
  COffcanvasBody,
  COffcanvasHeader,
  COffcanvasTitle,
  CSpinner,
} from '@coreui/react'
import { addDays, format } from 'date-fns'
import { AlertTriangle, BellRing, CalendarPlus, CheckCircle2, Clock, GripVertical } from 'lucide-react'
import { CalendarTaskDto } from 'src/types/calendar'
import {
  formatDisplayDate,
  getTaskCardVisualStyle,
  normalizeStatus,
  renderPriorityBadge,
  renderStatusBadge,
  renderTaskRelationBadge,
} from '../calendarHelpers'

interface CalendarSidePanelProps {
  visible: boolean
  onClose: () => void
  overdueTasks: CalendarTaskDto[]
  unscheduledTasks: CalendarTaskDto[]
  projectBoundsById?: Record<string, { startDate?: string | null; endDate?: string | null }>
  loadingUnscheduled: boolean
  canDragReschedule?: boolean
  showRelationBadge?: boolean
  focusTab?: 'overdue' | 'unscheduled'
  onSelectTask: (task: CalendarTaskDto) => void
  onRemindTask: (task: CalendarTaskDto) => void
  onQuickScheduleTask?: (task: CalendarTaskDto, targetDateKey: string) => Promise<boolean>
}

export const CalendarSidePanel: React.FC<CalendarSidePanelProps> = ({
  visible,
  onClose,
  overdueTasks,
  unscheduledTasks,
  projectBoundsById,
  loadingUnscheduled,
  canDragReschedule = false,
  showRelationBadge = false,
  focusTab,
  onSelectTask,
  onRemindTask,
  onQuickScheduleTask,
}) => {
  const [activeTab, setActiveTab] = useState<'overdue' | 'unscheduled'>('overdue')
  const [schedulingTaskId, setSchedulingTaskId] = useState<string | null>(null)

  const todayKey = useMemo(() => format(new Date(), 'yyyy-MM-dd'), [])
  const tomorrowKey = useMemo(() => format(addDays(new Date(), 1), 'yyyy-MM-dd'), [])

  useEffect(() => {
    if (visible && focusTab) {
      setActiveTab(focusTab)
    }
  }, [visible, focusTab])

  const triggerSchedule = async (
    e: React.MouseEvent | React.ChangeEvent,
    task: CalendarTaskDto,
    targetDateKey: string,
  ) => {
    e.stopPropagation()
    if (!onQuickScheduleTask || !targetDateKey) return
    setSchedulingTaskId(task.id)
    try {
      await onQuickScheduleTask(task, targetDateKey)
    } finally {
      setSchedulingTaskId(null)
    }
  }

  const renderTaskRow = (task: CalendarTaskDto, showDueDate: boolean) => {
    const isDone = normalizeStatus(task.status) === 'Done'
    const isBusy = schedulingTaskId === task.id
    const canSchedule = Boolean(onQuickScheduleTask && task.canEdit && !isDone)
    const canDragCard = Boolean(canDragReschedule && task.canEdit && !isDone)
    const cardStyle = getTaskCardVisualStyle(task)
    const bounds = projectBoundsById?.[task.projectId]
    const projStartYmd = bounds?.startDate ? bounds.startDate.slice(0, 10) : undefined
    const projEndYmd = bounds?.endDate ? bounds.endDate.slice(0, 10) : undefined
    const isProjectExpired = Boolean(projEndYmd && projEndYmd < todayKey)
    const minScheduleDate =
      projStartYmd && projStartYmd > todayKey ? projStartYmd : todayKey

    return (
      <div
        key={task.id}
        role="button"
        tabIndex={0}
        draggable={canDragCard}
        onDragStart={(e) => {
          if (!canDragCard) return
          const sourceKey =
            showDueDate && task.dueDate ? task.dueDate.slice(0, 10) : 'unscheduled'
          e.dataTransfer.setData(
            'application/json',
            JSON.stringify({ taskId: task.id, sourceDateKey: sourceKey }),
          )
          e.dataTransfer.effectAllowed = 'move'
        }}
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
        className="p-3 rounded-3 mb-2"
        style={{
          cursor: canDragCard ? 'grab' : 'pointer',
          minWidth: 0,
          backgroundColor: cardStyle.backgroundColor,
          border: `1px solid ${cardStyle.borderColor}`,
          opacity: cardStyle.opacity,
        }}
      >
        <div className="d-flex justify-content-between align-items-start gap-2 min-w-0">
          <div className="d-flex align-items-start gap-1 min-w-0">
            {canDragCard && (
              <GripVertical
                size={15}
                className="text-secondary flex-shrink-0 mt-1"
                aria-label="Kéo thả vào ô ngày trên lịch"
              />
            )}
            <div
              className={`fw-semibold text-break ${
                isDone ? 'text-decoration-line-through text-secondary' : 'text-dark'
              }`}
              style={{ fontSize: '13.5px' }}
            >
              {task.title}
            </div>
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
          <div className="d-flex align-items-center gap-1 flex-wrap">
            {renderTaskRelationBadge(task, showRelationBadge)}
            {renderStatusBadge(task.status)}
            {renderPriorityBadge(task.priority)}
          </div>
          <span className="text-secondary fw-medium" style={{ fontSize: '11.5px' }}>
            {showDueDate ? `Hạn: ${formatDisplayDate(task.dueDate)}` : 'Chưa đặt ngày'}
          </span>
        </div>

        {canSchedule && (
          <div
            className="mt-2 pt-2 border-top d-flex flex-wrap align-items-center gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            {isProjectExpired && projEndYmd ? (
              <span className="text-warning-emphasis fw-medium" style={{ fontSize: '11px' }}>
                Dự án đã quá hạn ({projEndYmd.split('-').reverse().join('/')}) — cần gia hạn dự án
                trước khi dời hạn.
              </span>
            ) : (
              <>
                <CalendarPlus size={13} className="text-primary me-1" />
                <span className="text-secondary" style={{ fontSize: '11.5px' }}>
                  {showDueDate ? 'Dời hạn:' : 'Xếp lịch:'}
                </span>
                <button
                  type="button"
                  disabled={isBusy || (Boolean(projEndYmd) && todayKey > projEndYmd!)}
                  className="btn btn-sm btn-outline-primary py-0 px-2"
                  style={{ fontSize: '11px', minHeight: '24px' }}
                  onClick={(e) => void triggerSchedule(e, task, todayKey)}
                >
                  Hôm nay
                </button>
                <button
                  type="button"
                  disabled={isBusy || (Boolean(projEndYmd) && tomorrowKey > projEndYmd!)}
                  className="btn btn-sm btn-outline-secondary py-0 px-2"
                  style={{ fontSize: '11px', minHeight: '24px' }}
                  onClick={(e) => void triggerSchedule(e, task, tomorrowKey)}
                >
                  Ngày mai
                </button>
                <input
                  type="date"
                  disabled={isBusy}
                  className="form-control form-control-sm py-0 px-1 ms-auto"
                  style={{ width: '126px', fontSize: '11px', minHeight: '24px' }}
                  value={task.dueDate ? task.dueDate.slice(0, 10) : ''}
                  min={minScheduleDate}
                  max={projEndYmd}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => {
                    if (e.target.value) {
                      void triggerSchedule(e, task, e.target.value)
                    }
                  }}
                />
              </>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <COffcanvas
      placement="end"
      visible={visible}
      onHide={onClose}
      backdrop={false}
      scroll={true}
      className="shadow-lg border-start"
      style={{ width: '415px', maxWidth: '100vw' }}
    >
      <COffcanvasHeader className="border-bottom bg-white d-flex justify-content-between align-items-start gap-2">
        <div className="min-w-0">
          <COffcanvasTitle className="fw-bold text-dark fs-6">
            Danh sách cần lưu ý &amp; Xếp lịch nhanh
          </COffcanvasTitle>
          {canDragReschedule && (
            <div className="text-muted" style={{ fontSize: '11.5px' }}>
              Chọn ngày nhanh bên dưới hoặc kéo thẻ thả thẳng vào ô ngày trên lịch
            </div>
          )}
        </div>
        <CCloseButton
          className="text-reset flex-shrink-0 mt-1"
          onClick={onClose}
          title="Đóng ngăn Cần lưu ý"
          aria-label="Đóng ngăn Cần lưu ý"
        />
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
