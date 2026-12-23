import React, { useMemo } from 'react'
import { CBadge, CButton, CProgress } from '@coreui/react'
import { format, isSameDay } from 'date-fns'
import { vi } from 'date-fns/locale'
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  BellRing,
  CalendarDays,
  FolderKanban,
  Plus,
} from 'lucide-react'
import AppPagination from 'src/components/common/AppPagination'
import { useClientPagination } from 'src/hooks/usePagination'
import { CalendarTaskDto } from 'src/types/calendar'
import {
  DayTaskEntry,
  formatDisplayDate,
  getInitials,
  getTaskCardVisualStyle,
  getTasksForDay,
  normalizeStatus,
  renderPriorityBadge,
  renderStatusBadge,
  renderTaskRelationBadge,
} from '../calendarHelpers'

interface CalendarAgendaViewProps {
  days: Date[]
  tasks: CalendarTaskDto[]
  canCreate: boolean
  hasActiveFilters: boolean
  showRelationBadge?: boolean
  onSelectTask: (task: CalendarTaskDto) => void
  onRemindTask?: (task: CalendarTaskDto) => void
  onQuickCreateOnDay?: (day: Date) => void
  onClearFilters: () => void
  onShowWiderScope?: () => void
  widerScopeLabel?: string
}

export const CalendarAgendaView: React.FC<CalendarAgendaViewProps> = ({
  days,
  tasks,
  canCreate,
  hasActiveFilters,
  showRelationBadge = false,
  onSelectTask,
  onRemindTask,
  onQuickCreateOnDay,
  onClearFilters,
  onShowWiderScope,
  widerScopeLabel,
}) => {
  const groupedDays = useMemo(() => {
    const today = new Date()
    return days
      .map((day) => ({
        day,
        isToday: isSameDay(day, today),
        entries: getTasksForDay(tasks, day),
      }))
      .filter((group) => group.entries.length > 0 || group.isToday)
  }, [days, tasks])

  const pagination = useClientPagination(groupedDays, 7)

  const renderAgendaSpanBadge = (entry: DayTaskEntry) => {
    const { task, spanType } = entry
    if (spanType === 'start') {
      return (
        <CBadge
          color="primary"
          className="bg-opacity-10 text-primary border border-primary-subtle d-inline-flex align-items-center gap-1"
        >
          <span>Bắt đầu</span>
          <ArrowRight size={11} />
          <span>Hạn {formatDisplayDate(task.dueDate)}</span>
        </CBadge>
      )
    }
    if (spanType === 'middle') {
      return (
        <CBadge
          color="info"
          className="bg-opacity-10 text-dark border border-info-subtle d-inline-flex align-items-center gap-1"
        >
          <ArrowLeftRight size={11} />
          <span>
            Đang diễn ra ({formatDisplayDate(task.startDate)} - {formatDisplayDate(task.dueDate)})
          </span>
        </CBadge>
      )
    }
    if (spanType === 'end') {
      return (
        <CBadge
          color="danger"
          className="bg-opacity-10 text-danger border border-danger-subtle d-inline-flex align-items-center gap-1"
        >
          <ArrowRight size={11} />
          <span>Hạn chót hôm nay (từ {formatDisplayDate(task.startDate)})</span>
        </CBadge>
      )
    }
    return (
      <span className="small text-secondary">
        Ngày thực hiện: {formatDisplayDate(task.dueDate ?? task.startDate)}
      </span>
    )
  }

  if (tasks.length === 0) {
    return (
      <div className="text-center py-5 px-3">
        <CalendarDays size={40} className="text-secondary mb-3 opacity-50" />
        <h5 className="fw-bold text-dark">Không có công việc nào trong khoảng thời gian này</h5>
        <p className="text-secondary small mb-3">
          {hasActiveFilters
            ? 'Thử xóa bớt bộ lọc hoặc chuyển sang tuần/tháng khác để xem thêm công việc.'
            : 'Danh sách của kỳ này hiện đang trống.'}
          {onShowWiderScope && widerScopeLabel
            ? ' Bạn đang xem phạm vi cá nhân nên chưa thấy việc của đồng nghiệp.'
            : ''}
        </p>
        <div className="d-flex flex-wrap justify-content-center gap-2">
          {onShowWiderScope && widerScopeLabel && (
            <CButton
              color="dark"
              variant="outline"
              onClick={onShowWiderScope}
              style={{ minHeight: '38px' }}
            >
              {widerScopeLabel}
            </CButton>
          )}
          {hasActiveFilters && (
            <CButton
              color="secondary"
              variant="outline"
              onClick={onClearFilters}
              style={{ minHeight: '38px' }}
            >
              Xóa bộ lọc
            </CButton>
          )}
          {canCreate && onQuickCreateOnDay && (
            <CButton
              color="primary"
              onClick={() => onQuickCreateOnDay(new Date())}
              className="d-inline-flex align-items-center gap-1"
              style={{ minHeight: '38px' }}
            >
              <Plus size={16} />
              <span>Tạo công việc mới</span>
            </CButton>
          )}
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="p-3 d-flex flex-column gap-3">
        {pagination.pagedItems.map(({ day, isToday, entries }) => (
          <div
            key={format(day, 'yyyy-MM-dd')}
            className={`rounded-3 border overflow-hidden ${
              isToday ? 'border-primary border-2' : 'border-light-subtle'
            }`}
          >
            <div
              className={`px-3 py-2 d-flex flex-wrap justify-content-between align-items-center gap-2 border-bottom ${
                isToday ? 'bg-primary bg-opacity-10' : 'bg-light'
              }`}
            >
              <div className="d-flex align-items-center gap-2">
                <span className="fw-bold text-dark">{format(day, 'dd/MM/yyyy')}</span>
                <span className="text-secondary text-capitalize small">
                  — {format(day, 'EEEE', { locale: vi })}
                </span>
                {isToday && <CBadge color="primary">Hôm nay</CBadge>}
              </div>

              <div className="d-flex align-items-center gap-2">
                <span className="small fw-semibold text-secondary">{entries.length} công việc</span>
                {canCreate && onQuickCreateOnDay && (
                  <CButton
                    size="sm"
                    color="primary"
                    variant="ghost"
                    className="d-inline-flex align-items-center gap-1"
                    style={{ minHeight: '34px' }}
                    onClick={() => onQuickCreateOnDay(day)}
                  >
                    <Plus size={14} />
                    <span>Thêm việc</span>
                  </CButton>
                )}
              </div>
            </div>

            <div className="p-3 bg-white d-flex flex-column gap-2">
              {entries.length === 0 ? (
                <div className="small text-secondary py-2">
                  Hôm nay chưa có công việc nào được xếp lịch.
                </div>
              ) : (
                entries.map((entry) => {
                  const t = entry.task
                  const isDone = normalizeStatus(t.status) === 'Done'
                  const isOverdue = Boolean(t.isOverdue) && !isDone
                  const cardStyle = getTaskCardVisualStyle(t)

                  return (
                    <div
                      key={`${t.id}-${entry.spanType}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => onSelectTask(t)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          onSelectTask(t)
                        }
                      }}
                      className="p-3 rounded-3"
                      style={{
                        cursor: 'pointer',
                        backgroundColor: cardStyle.backgroundColor,
                        border: `1px solid ${cardStyle.borderColor}`,
                        opacity: cardStyle.opacity,
                      }}
                    >
                      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                        <div className="d-flex align-items-center gap-2">
                          {isOverdue && <AlertTriangle size={16} className="text-danger" />}
                          <span
                            className={`fw-semibold ${
                              isDone ? 'text-decoration-line-through text-secondary' : 'text-dark'
                            }`}
                          >
                            {t.title}
                          </span>
                        </div>

                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          {renderTaskRelationBadge(t, showRelationBadge)}
                          {renderStatusBadge(t.status)}
                          {renderPriorityBadge(t.priority)}
                          {!isDone && t.canRemind && onRemindTask && (
                            <CButton
                              size="sm"
                              color="warning"
                              className="fw-semibold text-dark py-1 px-2 d-inline-flex align-items-center gap-1"
                              onClick={(e) => {
                                e.stopPropagation()
                                onRemindTask(t)
                              }}
                              title="Nhắc công việc cần làm & số ngày còn đến hạn (Chỉ PM / Admin)"
                            >
                              <BellRing size={13} />
                              <span>Nhắc</span>
                            </CButton>
                          )}
                        </div>
                      </div>

                      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-2">
                        <div className="d-flex flex-wrap align-items-center gap-2">
                          <span className="small text-dark d-inline-flex align-items-center gap-1">
                            <FolderKanban size={14} className="text-primary" />
                            <strong>{t.projectName}</strong>
                          </span>
                          {renderAgendaSpanBadge(entry)}
                        </div>

                        <div className="d-flex align-items-center gap-2">
                          <div style={{ width: '90px' }} title={`Tiến độ: ${t.progress}%`}>
                            <CProgress
                              value={t.progress ?? 0}
                              color={isDone ? 'success' : isOverdue ? 'danger' : 'primary'}
                              height={6}
                            />
                          </div>
                          <div className="d-flex align-items-center gap-1">
                            {(t.assignees ?? []).length === 0 ? (
                              <span className="badge bg-warning bg-opacity-25 text-dark">
                                Chưa giao
                              </span>
                            ) : (
                              t.assignees.slice(0, 3).map((a) => (
                                <span
                                  key={a.id}
                                  className="badge rounded-pill bg-primary bg-opacity-10 text-primary border border-primary-subtle"
                                  title={a.name}
                                >
                                  {getInitials(a.name)} · {a.name}
                                </span>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        ))}
      </div>

      <AppPagination
        page={pagination.page}
        pageSize={pagination.pageSize}
        totalCount={pagination.totalCount}
        totalPages={pagination.totalPages}
        pageSizeOptions={[7, 14, 30]}
        unitLabel="ngày có lịch"
        onPageChange={pagination.setPage}
        onPageSizeChange={pagination.setPageSize}
      />
    </div>
  )
}
