import React from 'react'
import { CBadge, CProgress, CSpinner } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilUserUnfollow, cilWarning } from '@coreui/icons'
import { format, isSameDay } from 'date-fns'
import { CalendarMemberWorkloadDto, CalendarTaskDto } from 'src/types/calendar'
import {
  DayTaskEntry,
  getInitials,
  normalizeStatus,
  WEEKDAY_LABELS_VI,
} from '../calendarHelpers'

interface CalendarWorkloadViewProps {
  days: Date[]
  rows: CalendarMemberWorkloadDto[]
  loading: boolean
  onSelectTask: (task: CalendarTaskDto) => void
  onOpenCellTasks: (day: Date, entries: DayTaskEntry[]) => void
}

export const CalendarWorkloadView: React.FC<CalendarWorkloadViewProps> = ({
  days,
  rows,
  loading,
  onSelectTask,
  onOpenCellTasks,
}) => {
  if (loading) {
    return (
      <div className="text-center py-5">
        <CSpinner color="primary" />
        <div className="small text-secondary mt-2">
          Đang tổng hợp tải công việc theo thành viên...
        </div>
      </div>
    )
  }

  if (rows.length === 0) {
    return (
      <div className="text-center py-5 text-secondary">
        Không có dữ liệu thành viên hoặc công việc trong khoảng thời gian đã chọn.
      </div>
    )
  }

  return (
    <div className="overflow-auto">
      <div style={{ minWidth: '980px' }}>
        {/* Header cột Thành viên + 7 ngày trong tuần */}
        <div
          className="d-grid bg-light border-bottom fw-bold text-dark"
          style={{ gridTemplateColumns: '240px repeat(7, minmax(0, 1fr))' }}
        >
          <div className="p-3 border-end d-flex align-items-center">
            Thành viên / Phân bổ tải
          </div>
          {days.slice(0, 7).map((day, idx) => {
            const isToday = isSameDay(day, new Date())
            return (
              <div
                key={format(day, 'yyyy-MM-dd')}
                className={`p-2 text-center border-end ${
                  isToday ? 'bg-primary bg-opacity-10 text-primary' : ''
                }`}
              >
                <div className="small">{WEEKDAY_LABELS_VI[idx] ?? ''}</div>
                <div className="fw-bold" style={{ fontSize: '13px' }}>
                  {format(day, 'dd/MM')}
                </div>
              </div>
            )
          })}
        </div>

        {/* Từng dòng thành viên + dòng Chưa có người nhận */}
        {rows.map((row) => {
          const rowKey = row.isUnassignedBucket ? 'unassigned-bucket' : String(row.memberId)

          return (
            <div
              key={rowKey}
              className={`d-grid border-bottom ${
                row.isUnassignedBucket ? 'bg-warning bg-opacity-10' : 'bg-white'
              }`}
              style={{ gridTemplateColumns: '240px repeat(7, minmax(0, 1fr))' }}
            >
              {/* Cột thông tin thành viên */}
              <div className="p-3 border-end d-flex flex-column justify-content-center gap-1">
                <div className="d-flex align-items-center gap-2">
                  {row.isUnassignedBucket ? (
                    <span
                      className="rounded-circle bg-warning text-dark d-inline-flex align-items-center justify-content-center flex-shrink-0"
                      style={{ width: '34px', height: '34px' }}
                    >
                      <CIcon icon={cilUserUnfollow} />
                    </span>
                  ) : row.avatar ? (
                    <img
                      src={row.avatar}
                      alt={row.memberName}
                      className="rounded-circle object-fit-cover flex-shrink-0"
                      style={{ width: '34px', height: '34px' }}
                    />
                  ) : (
                    <span
                      className="rounded-circle bg-primary text-white d-inline-flex align-items-center justify-content-center fw-bold flex-shrink-0"
                      style={{ width: '34px', height: '34px', fontSize: '12px' }}
                    >
                      {getInitials(row.memberName)}
                    </span>
                  )}

                  <div className="min-w-0">
                    <div className="fw-bold text-dark text-truncate" style={{ fontSize: '13px' }}>
                      {row.memberName}
                    </div>
                    <div className="text-secondary" style={{ fontSize: '11px' }}>
                      {row.totalOpenInPeriod} việc đang mở trong kỳ
                    </div>
                  </div>
                </div>

                {row.overloadedDaysCount > 0 && (
                  <div>
                    <CBadge color="danger" className="mt-1">
                      Quá tải ({row.overloadedDaysCount} ngày)
                    </CBadge>
                  </div>
                )}
              </div>

              {/* 7 ô ngày của thành viên */}
              {days.slice(0, 7).map((day) => {
                const dayKey = format(day, 'yyyy-MM-dd')
                const cell = row.days.find((d) => d.date === dayKey)
                const openTasks = cell?.openTasks ?? 0
                const totalTasks = cell?.totalTasks ?? 0
                const overdueTasks = cell?.overdueTasks ?? 0
                const isOverloaded = Boolean(cell?.isOverloaded)
                const cellTasks = cell?.tasks ?? []

                const loadPercent = Math.min(100, Math.round((openTasks / 4) * 100))
                const barColor = isOverloaded
                  ? 'danger'
                  : openTasks === 3
                    ? 'warning'
                    : openTasks > 0
                      ? 'primary'
                      : 'secondary'

                return (
                  <div
                    key={`${rowKey}-${dayKey}`}
                    className={`p-2 border-end d-flex flex-column justify-content-between ${
                      isOverloaded ? 'bg-danger bg-opacity-10' : ''
                    }`}
                    style={{ minHeight: '118px' }}
                  >
                    <div>
                      {/* Thanh tải + nhãn số việc */}
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span
                          className={`fw-bold ${
                            isOverloaded
                              ? 'text-danger'
                              : openTasks > 0
                                ? 'text-dark'
                                : 'text-secondary'
                          }`}
                          style={{ fontSize: '11px' }}
                        >
                          {totalTasks === 0 ? 'Trống' : `${openTasks} mở / ${totalTasks} việc`}
                        </span>

                        {isOverloaded && (
                          <CBadge color="danger" style={{ fontSize: '10px' }}>
                            Quá tải
                          </CBadge>
                        )}
                      </div>

                      {totalTasks > 0 && (
                        <CProgress
                          value={loadPercent}
                          color={barColor}
                          height={6}
                          className="mb-2"
                        />
                      )}

                      {/* Xem trước tối đa 2 đầu việc trong ô */}
                      <div className="d-flex flex-column gap-1">
                        {cellTasks.slice(0, 2).map((t) => {
                          const isDone = normalizeStatus(t.status) === 'Done'
                          return (
                            <div
                              key={t.id}
                              role="button"
                              tabIndex={0}
                              onClick={() => onSelectTask(t)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault()
                                  onSelectTask(t)
                                }
                              }}
                              className={`px-2 py-1 rounded-1 border text-truncate ${
                                t.isOverdue && !isDone
                                  ? 'border-danger bg-white text-danger fw-semibold'
                                  : isDone
                                    ? 'border-light bg-light text-secondary text-decoration-line-through'
                                    : 'border-secondary-subtle bg-white text-dark'
                              }`}
                              style={{ fontSize: '11px', cursor: 'pointer' }}
                              title={t.title}
                            >
                              {t.isOverdue && !isDone && (
                                <CIcon icon={cilWarning} size="sm" className="me-1 text-danger" />
                              )}
                              {t.title}
                            </div>
                          )
                        })}
                      </div>
                    </div>

                    {cellTasks.length > 2 && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenCellTasks(
                            day,
                            cellTasks.map((task) => ({ task, spanType: task.spanType })),
                          )
                        }
                        className="btn btn-sm btn-light text-primary fw-semibold mt-1 py-0"
                        style={{ minHeight: '30px', fontSize: '11px' }}
                      >
                        +{cellTasks.length - 2} việc khác
                      </button>
                    )}

                    {overdueTasks > 0 && !isOverloaded && (
                      <div className="text-danger fw-semibold mt-1" style={{ fontSize: '10px' }}>
                        {overdueTasks} việc trễ hạn
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}
