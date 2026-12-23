import React, { useState } from 'react'
import { format, isSameDay, isSameMonth } from 'date-fns'
import { ArrowLeftRight, ArrowRight, BellRing, Plus } from 'lucide-react'
import { CalendarTaskDto } from 'src/types/calendar'
import {
  DayTaskEntry,
  formatDisplayDate,
  getInitials,
  getPriorityLabelVi,
  getStatusLabelVi,
  getTaskCardVisualStyle,
  getTasksForDay,
  getTaskRelationTooltipVi,
  isTaskAssignedToMe,
  isTaskDelegatedByMe,
  isTaskUnassigned,
  normalizePriority,
  normalizeStatus,
  TASK_RELATION_COLORS,
  WEEKDAY_LABELS_VI,
} from '../calendarHelpers'

interface CalendarGridViewProps {
  days: Date[]
  currentDate: Date
  viewMode: 'week' | 'month'
  tasks: CalendarTaskDto[]
  unscheduledTasks?: CalendarTaskDto[]
  canCreate: boolean
  canDragReschedule: boolean
  showRelationMarker?: boolean
  onSelectTask: (task: CalendarTaskDto) => void
  onRemindTask: (task: CalendarTaskDto) => void
  onOpenDayOverflow: (day: Date, entries: DayTaskEntry[]) => void
  onQuickCreateOnDay?: (day: Date) => void
  onDropReschedule?: (
    task: CalendarTaskDto,
    sourceDateKey: string,
    targetDateKey: string,
  ) => void
}

const MAX_CARDS_PER_DAY_MONTH = 3
const MAX_CARDS_PER_DAY_WEEK = 6

function getStatusAccentColor(task: CalendarTaskDto): string {
  const status = normalizeStatus(task.status)
  if (status === 'Done') return '#198754'
  if (task.isOverdue) return '#dc3545'
  if (status === 'InProgress') return '#0d6efd'
  if (status === 'Review') return '#f59f00'
  return '#6c757d'
}

function getPriorityDotColor(priority: CalendarTaskDto['priority']): string {
  const norm = normalizePriority(priority)
  if (norm === 'High') return '#dc3545'
  if (norm === 'Medium') return '#f59f00'
  return '#adb5bd'
}

export const CalendarGridView: React.FC<CalendarGridViewProps> = ({
  days,
  currentDate,
  viewMode,
  tasks,
  unscheduledTasks = [],
  canCreate,
  canDragReschedule,
  showRelationMarker = false,
  onSelectTask,
  onRemindTask,
  onOpenDayOverflow,
  onQuickCreateOnDay,
  onDropReschedule,
}) => {
  const [dragOverDateKey, setDragOverDateKey] = useState<string | null>(null)
  const maxVisible = viewMode === 'week' ? MAX_CARDS_PER_DAY_WEEK : MAX_CARDS_PER_DAY_MONTH

  return (
    <div className="calendar-grid overflow-x-auto w-100">
      <div style={{ minWidth: '840px' }}>
        {/* Tiêu đề 7 ngày bắt đầu Thứ Hai */}
        <div
          className="d-grid text-center fw-semibold bg-light py-2 text-secondary border-bottom"
          style={{ gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' }}
        >
          {WEEKDAY_LABELS_VI.map((label) => (
            <div key={label} className="py-1" style={{ fontSize: '12.5px' }}>
              {label}
            </div>
          ))}
        </div>

        {/* Lưới ngày tối giản — mỗi ô có minWidth: 0 & overflow: hidden */}
        <div
          className="d-grid"
          style={{
            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
          }}
        >
          {days.map((day) => {
            const dayKey = format(day, 'yyyy-MM-dd')
            const dayEntries = getTasksForDay(tasks, day)
            const visibleEntries = dayEntries.slice(0, maxVisible)
            const hiddenCount = Math.max(0, dayEntries.length - maxVisible)
            const isInFocusMonth = viewMode === 'week' || isSameMonth(day, currentDate)
            const isToday = isSameDay(day, new Date())
            const isDragTarget = dragOverDateKey === dayKey

            return (
              <div
                key={dayKey}
                onDragOver={(e) => {
                  if (!canDragReschedule || !onDropReschedule) return
                  e.preventDefault()
                  if (dragOverDateKey !== dayKey) setDragOverDateKey(dayKey)
                }}
                onDragLeave={() => {
                  if (dragOverDateKey === dayKey) setDragOverDateKey(null)
                }}
                onDrop={(e) => {
                  if (!canDragReschedule || !onDropReschedule) return
                  e.preventDefault()
                  setDragOverDateKey(null)
                  try {
                    const raw = e.dataTransfer.getData('application/json')
                    if (!raw) return
                    const parsed = JSON.parse(raw) as { taskId: string; sourceDateKey: string }
                    if (!parsed.taskId || parsed.sourceDateKey === dayKey) return
                    const matched =
                      tasks.find((t) => t.id === parsed.taskId) ??
                      unscheduledTasks.find((t) => t.id === parsed.taskId)
                    if (matched && matched.canEdit) {
                      onDropReschedule(matched, parsed.sourceDateKey, dayKey)
                    }
                  } catch {
                    // Bỏ qua dữ liệu kéo thả không hợp lệ
                  }
                }}
                onClick={(e) => {
                  if (e.target === e.currentTarget && canCreate && onQuickCreateOnDay) {
                    onQuickCreateOnDay(day)
                  }
                }}
                className={`p-2 border-end border-bottom d-flex flex-column justify-content-between ${
                  isDragTarget
                    ? 'bg-primary bg-opacity-10'
                    : isInFocusMonth
                      ? 'bg-white'
                      : 'bg-light bg-opacity-50 text-secondary'
                }`}
                style={{
                  minWidth: 0,
                  overflow: 'hidden',
                  minHeight: viewMode === 'week' ? '340px' : '148px',
                  boxShadow: isToday ? 'inset 0 0 0 1.5px #0d6efd' : undefined,
                }}
              >
                <div className="min-w-0">
                  {/* Đầu ô ngày gọn thoáng */}
                  <div className="d-flex justify-content-between align-items-center gap-1 mb-2">
                    <span
                      className={`fw-semibold px-2 py-0.5 rounded-pill d-inline-flex align-items-center justify-content-center ${
                        isToday
                          ? 'bg-primary text-white'
                          : isInFocusMonth
                            ? 'text-dark'
                            : 'text-secondary'
                      }`}
                      style={{ fontSize: '12.5px', minHeight: '24px' }}
                    >
                      {viewMode === 'week' ? format(day, 'dd/MM') : format(day, 'd')}
                    </span>

                    {canCreate && onQuickCreateOnDay && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onQuickCreateOnDay(day)
                        }}
                        className="btn btn-sm btn-light border-0 text-secondary p-0 rounded-circle d-inline-flex align-items-center justify-content-center"
                        style={{ width: '24px', height: '24px' }}
                        title={`Tạo công việc ngày ${format(day, 'dd/MM/yyyy')}`}
                        aria-label={`Tạo công việc ngày ${format(day, 'dd/MM/yyyy')}`}
                      >
                        <Plus size={14} />
                      </button>
                    )}
                  </div>

                  {/* Danh sách Task Pill tinh giản 1 dòng */}
                  <div className="d-flex flex-column gap-1 min-w-0">
                    {visibleEntries.map((entry) => {
                      const t = entry.task
                      const isDone = normalizeStatus(t.status) === 'Done'
                      const isDraggable = Boolean(
                        canDragReschedule && onDropReschedule && t.canEdit && !isDone,
                      )
                      const accent = getStatusAccentColor(t)
                      const priorityDot = getPriorityDotColor(t.priority)
                      const cardStyle = getTaskCardVisualStyle(t)
                      const relationHint = getTaskRelationTooltipVi(t)
                      const isMineTask = isTaskAssignedToMe(t)
                      const isDelegatedByMe = !isMineTask && isTaskDelegatedByMe(t)
                      const isUnassigned = isTaskUnassigned(t)
                      const showMineBadge = Boolean(showRelationMarker && isMineTask)
                      const showDelegatedBadge = isDelegatedByMe
                      const tooltip = [
                        t.title,
                        `Dự án: ${t.projectName}`,
                        `Trạng thái: ${getStatusLabelVi(t.status)} • Ưu tiên: ${getPriorityLabelVi(t.priority)}`,
                        `Thời gian: ${formatDisplayDate(t.startDate)} - ${formatDisplayDate(t.dueDate)}`,
                        relationHint ? `Vai trò: ${relationHint}` : null,
                      ]
                        .filter(Boolean)
                        .join('\n')

                      return (
                        <div
                          key={`${t.id}-${entry.spanType}`}
                          draggable={isDraggable}
                          onDragStart={(e) => {
                            if (!isDraggable) return
                            e.dataTransfer.effectAllowed = 'move'
                            e.dataTransfer.setData(
                              'application/json',
                              JSON.stringify({ taskId: t.id, sourceDateKey: dayKey }),
                            )
                          }}
                          onClick={(e) => {
                            e.stopPropagation()
                            onSelectTask(t)
                          }}
                          title={tooltip}
                          className="px-2 py-1 rounded-2 d-flex align-items-center justify-content-between gap-1 w-100 text-dark"
                          style={{
                            backgroundColor: cardStyle.backgroundColor,
                            borderTop: `1px solid ${cardStyle.borderColor}`,
                            borderRight: `1px solid ${cardStyle.borderColor}`,
                            borderBottom: `1px solid ${cardStyle.borderColor}`,
                            borderLeft: `3.5px solid ${accent}`,
                            opacity: cardStyle.opacity,
                            minWidth: 0,
                            minHeight: '30px',
                            cursor: isDraggable ? 'grab' : 'pointer',
                          }}
                        >
                          <div className="d-flex align-items-center gap-1.5 min-w-0 flex-grow-1">
                            <span
                              className="rounded-circle flex-shrink-0 me-1"
                              style={{
                                width: '6px',
                                height: '6px',
                                backgroundColor: priorityDot,
                              }}
                            />

                            {entry.spanType === 'middle' && (
                              <ArrowLeftRight
                                size={11}
                                className="text-primary flex-shrink-0 me-1"
                              />
                            )}
                            {entry.spanType === 'end' && (
                              <ArrowRight
                                size={11}
                                className="text-danger flex-shrink-0 me-1"
                              />
                            )}

                            <span
                              className={`text-truncate fw-medium ${
                                isDone ? 'text-decoration-line-through text-secondary' : 'text-dark'
                              }`}
                              style={{ fontSize: '12.5px', lineHeight: 1.3 }}
                            >
                              {t.title}
                            </span>
                          </div>

                          <div className="d-flex align-items-center gap-1 flex-shrink-0">
                            {!isDone && t.canRemind && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  onRemindTask(t)
                                }}
                                className="btn btn-sm btn-link text-warning-emphasis p-0 d-inline-flex align-items-center justify-content-center"
                                style={{ width: '20px', height: '20px' }}
                                title="Nhắc tiến độ & hạn chót (PM / Admin)"
                                aria-label="Nhắc tiến độ"
                              >
                                <BellRing size={13} />
                              </button>
                            )}

                            {showMineBadge && (
                              <span
                                className="rounded-1 px-1 fw-semibold flex-shrink-0"
                                style={{
                                  fontSize: '10px',
                                  lineHeight: '16px',
                                  backgroundColor: TASK_RELATION_COLORS.assignedToMe.badgeBg,
                                  color: TASK_RELATION_COLORS.assignedToMe.badgeText,
                                  border: `1px solid ${TASK_RELATION_COLORS.assignedToMe.badgeBorder}`,
                                }}
                                title={
                                  t.assignees && t.assignees.length > 0
                                    ? `Việc bạn thực hiện (${t.assignees.map((a) => a.name).join(', ')})`
                                    : 'Việc bạn thực hiện'
                                }
                              >
                                Tôi làm
                              </span>
                            )}

                            {showDelegatedBadge && (
                              <span
                                className="rounded-1 px-1 fw-semibold flex-shrink-0"
                                style={{
                                  fontSize: '10px',
                                  lineHeight: '16px',
                                  backgroundColor: TASK_RELATION_COLORS.createdByMe.badgeBg,
                                  color: TASK_RELATION_COLORS.createdByMe.badgeText,
                                  border: `1px solid ${TASK_RELATION_COLORS.createdByMe.badgeBorder}`,
                                }}
                                title="Việc bạn tạo hoặc phân công cho thành viên khác"
                              >
                                Tôi giao
                              </span>
                            )}

                            {isUnassigned && (
                              <span
                                className="rounded-1 px-1 bg-warning bg-opacity-25 text-dark border border-warning-subtle fw-semibold flex-shrink-0"
                                style={{ fontSize: '10px', lineHeight: '16px' }}
                                title="Chưa có người nhận việc"
                              >
                                Chưa giao
                              </span>
                            )}

                            {!showMineBadge && t.assignees && t.assignees.length > 0 && (
                              <span
                                className="rounded-circle bg-white bg-opacity-75 border text-dark d-inline-flex align-items-center justify-content-center fw-semibold flex-shrink-0"
                                style={{ width: '20px', height: '20px', fontSize: '10px' }}
                                title={t.assignees.map((a) => a.name).join(', ')}
                              >
                                {getInitials(t.assignees[0].name)}
                              </span>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {viewMode === 'week' && visibleEntries.length === 0 && (
                    <div
                      className="text-secondary opacity-50 text-center py-4 user-select-none"
                      style={{ fontSize: '12px' }}
                    >
                      Trống
                    </div>
                  )}
                </div>

                {hiddenCount > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onOpenDayOverflow(day, dayEntries)
                    }}
                    className="btn btn-sm btn-light w-100 mt-1 py-1 fw-semibold text-primary border-0 text-start px-2"
                    style={{ fontSize: '12px' }}
                  >
                    +{hiddenCount} việc khác
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
