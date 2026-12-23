import React from 'react'
import { CBadge } from '@coreui/react'
import { format } from 'date-fns'
import {
  CalendarRelationFilter,
  CalendarScopeMode,
  CalendarSpanType,
  CalendarTaskDto,
  CalendarTaskPriority,
  CalendarTaskStatus,
} from 'src/types/calendar'

export interface DayTaskEntry {
  task: CalendarTaskDto
  spanType: CalendarSpanType
}

export type QuickSummaryBucket =
  | 'overdue'
  | 'today'
  | 'thisWeek'
  | 'unassigned'
  | 'unscheduled'
  | null

export const WEEKDAY_LABELS_VI = [
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
  'Chủ Nhật',
]

export const toDateKey = (isoOrDate?: string | null): string | null => {
  if (!isoOrDate) return null
  return isoOrDate.slice(0, 10)
}

export const formatDisplayDate = (isoOrDate?: string | null): string => {
  const key = toDateKey(isoOrDate)
  if (!key) return 'Chưa đặt'
  const [y, m, d] = key.split('-')
  return d && m && y ? `${d}/${m}/${y}` : key
}

export const normalizePriority = (
  priority: CalendarTaskPriority | string | number,
): CalendarTaskPriority => {
  const raw = String(priority ?? '').toLowerCase()
  if (raw === 'high' || raw === '3') return 'High'
  if (raw === 'medium' || raw === '2') return 'Medium'
  return 'Low'
}

export const priorityToNumber = (priority: CalendarTaskPriority | string | number): number => {
  const norm = normalizePriority(priority)
  if (norm === 'High') return 3
  if (norm === 'Medium') return 2
  return 1
}

export const normalizeStatus = (
  status: CalendarTaskStatus | string | number,
): CalendarTaskStatus => {
  const raw = String(status ?? '').toLowerCase()
  if (raw === 'done' || raw === '4') return 'Done'
  if (raw === 'review' || raw === '3') return 'Review'
  if (raw === 'inprogress' || raw === '2') return 'InProgress'
  return 'Todo'
}

export const getPriorityLabelVi = (priority: CalendarTaskPriority | string | number): string => {
  const normalized = normalizePriority(priority)
  if (normalized === 'High') return 'Cao'
  if (normalized === 'Medium') return 'Trung bình'
  return 'Thấp'
}

export const getStatusLabelVi = (status: CalendarTaskStatus | string | number): string => {
  const normalized = normalizeStatus(status)
  switch (normalized) {
    case 'Done':
      return 'Hoàn thành'
    case 'Review':
      return 'Chờ duyệt'
    case 'InProgress':
      return 'Đang làm'
    default:
      return 'Cần làm'
  }
}

export const renderPriorityBadge = (priority: CalendarTaskPriority | string | number) => {
  const normalized = normalizePriority(priority)
  if (normalized === 'High') return <CBadge color="danger">Cao</CBadge>
  if (normalized === 'Medium') {
    return (
      <CBadge color="warning" className="text-dark">
        TB
      </CBadge>
    )
  }
  return <CBadge color="secondary">Thấp</CBadge>
}

export interface TaskCardVisualStyle {
  backgroundColor: string
  borderColor: string
  opacity?: number
}

export const TASK_RELATION_COLORS = {
  assignedToMe: {
    cardBg: '#e8f2ff',
    cardBorder: '#9ec5fe',
    badgeBg: '#dbeafe',
    badgeText: '#1e40af',
    badgeBorder: '#93c5fd',
  },
  createdByMe: {
    cardBg: '#f3edff',
    cardBorder: '#c9b2ff',
    badgeBg: '#ede9fe',
    badgeText: '#6d28d9',
    badgeBorder: '#c4b5fd',
  },
  colleague: {
    cardBg: '#ffffff',
    cardBorder: '#dee2e6',
  },
  overdue: {
    cardBg: '#fdecec',
    cardBorder: '#f5b5b5',
  },
  done: {
    cardBg: '#f3f4f6',
    cardBorder: '#dee2e6',
  },
} as const

export const isTaskUnassigned = (task: CalendarTaskDto): boolean =>
  (task.assignees ?? []).length === 0

export const isTaskAssignedToMe = (task: CalendarTaskDto): boolean =>
  Boolean(task.isAssignedToMe)

export const isTaskDelegatedByMe = (task: CalendarTaskDto): boolean => {
  if (typeof task.isDelegatedByMe === 'boolean') {
    return task.isDelegatedByMe
  }
  const assigneesCount = (task.assignees ?? []).length
  const hasOtherAssignee =
    assigneesCount > 0 && (!task.isAssignedToMe || assigneesCount > 1)
  return Boolean(task.isCreatedByMe && hasOtherAssignee)
}

export const matchesCalendarRoleScope = (
  task: CalendarTaskDto,
  scopeMode: CalendarScopeMode,
  relationFilter: CalendarRelationFilter,
  includeCreatedByMe = false,
): boolean => {
  if (relationFilter === 'assignedToMe') {
    return isTaskAssignedToMe(task)
  }
  if (relationFilter === 'delegatedByMe') {
    return isTaskDelegatedByMe(task)
  }
  if (relationFilter === 'colleague') {
    return !isTaskUnassigned(task) && !isTaskAssignedToMe(task)
  }
  if (scopeMode === 'mine') {
    return includeCreatedByMe
      ? isTaskAssignedToMe(task) || Boolean(task.isCreatedByMe)
      : isTaskAssignedToMe(task)
  }
  return true
}

export const getTaskCardVisualStyle = (task: CalendarTaskDto): TaskCardVisualStyle => {
  const isDone = normalizeStatus(task.status) === 'Done'
  if (isDone) {
    return {
      backgroundColor: TASK_RELATION_COLORS.done.cardBg,
      borderColor: TASK_RELATION_COLORS.done.cardBorder,
      opacity: 0.78,
    }
  }
  if (task.isOverdue) {
    return {
      backgroundColor: TASK_RELATION_COLORS.overdue.cardBg,
      borderColor: TASK_RELATION_COLORS.overdue.cardBorder,
    }
  }
  if (isTaskAssignedToMe(task)) {
    return {
      backgroundColor: TASK_RELATION_COLORS.assignedToMe.cardBg,
      borderColor: TASK_RELATION_COLORS.assignedToMe.cardBorder,
    }
  }
  if (isTaskDelegatedByMe(task)) {
    return {
      backgroundColor: TASK_RELATION_COLORS.createdByMe.cardBg,
      borderColor: TASK_RELATION_COLORS.createdByMe.cardBorder,
    }
  }
  return {
    backgroundColor: TASK_RELATION_COLORS.colleague.cardBg,
    borderColor: TASK_RELATION_COLORS.colleague.cardBorder,
  }
}

export const getTaskRelationTooltipVi = (task: CalendarTaskDto): string | null => {
  if (isTaskUnassigned(task)) {
    return task.isCreatedByMe
      ? 'Bạn tạo (chưa giao người thực hiện)'
      : 'Chưa có người nhận việc'
  }
  if (isTaskAssignedToMe(task) && isTaskDelegatedByMe(task)) {
    return 'Bạn cùng thực hiện & giao cho thành viên khác'
  }
  if (isTaskAssignedToMe(task)) return 'Giao cho bạn thực hiện'
  if (isTaskDelegatedByMe(task)) return 'Bạn giao cho thành viên khác'
  return null
}

export const renderTaskRelationBadge = (
  task: CalendarTaskDto,
  showContextBadges = true,
) => {
  if (!showContextBadges) return null
  if (isTaskAssignedToMe(task)) {
    return (
      <span
        className="badge rounded-pill fw-semibold"
        style={{
          fontSize: '11px',
          backgroundColor: TASK_RELATION_COLORS.assignedToMe.badgeBg,
          color: TASK_RELATION_COLORS.assignedToMe.badgeText,
          border: `1px solid ${TASK_RELATION_COLORS.assignedToMe.badgeBorder}`,
        }}
        title="Công việc giao cho bạn thực hiện"
      >
        Tôi làm
      </span>
    )
  }
  if (isTaskDelegatedByMe(task)) {
    return (
      <span
        className="badge rounded-pill fw-semibold"
        style={{
          fontSize: '11px',
          backgroundColor: TASK_RELATION_COLORS.createdByMe.badgeBg,
          color: TASK_RELATION_COLORS.createdByMe.badgeText,
          border: `1px solid ${TASK_RELATION_COLORS.createdByMe.badgeBorder}`,
        }}
        title="Công việc do bạn tạo hoặc phân công cho thành viên khác"
      >
        Tôi giao
      </span>
    )
  }
  if (isTaskUnassigned(task)) {
    return (
      <span
        className="badge rounded-pill bg-warning bg-opacity-25 text-dark border border-warning-subtle fw-semibold"
        style={{ fontSize: '11px' }}
        title="Công việc chưa có người nhận"
      >
        Chưa giao
      </span>
    )
  }
  return null
}

export const renderStatusBadge = (status: CalendarTaskStatus | string | number) => {
  const normalized = normalizeStatus(status)
  switch (normalized) {
    case 'Done':
      return <CBadge color="success">Hoàn thành</CBadge>
    case 'Review':
      return (
        <CBadge color="warning" className="text-dark">
          Chờ duyệt
        </CBadge>
      )
    case 'InProgress':
      return <CBadge color="info">Đang làm</CBadge>
    default:
      return <CBadge color="secondary">Cần làm</CBadge>
  }
}

export const getTasksForDay = (tasks: CalendarTaskDto[], day: Date): DayTaskEntry[] => {
  const dayKey = format(day, 'yyyy-MM-dd')
  const entries: DayTaskEntry[] = []

  for (const t of tasks) {
    const startKey = toDateKey(t.startDate) ?? toDateKey(t.dueDate)
    const endKey = toDateKey(t.dueDate) ?? toDateKey(t.startDate)
    if (!startKey || !endKey) continue

    const effectiveStart = startKey <= endKey ? startKey : endKey
    const effectiveEnd = startKey <= endKey ? endKey : startKey

    if (dayKey < effectiveStart || dayKey > effectiveEnd) continue

    let spanType: CalendarSpanType = 'single'
    if (effectiveStart < effectiveEnd) {
      if (dayKey === effectiveStart) spanType = 'start'
      else if (dayKey === effectiveEnd) spanType = 'end'
      else spanType = 'middle'
    }

    entries.push({ task: t, spanType })
  }

  return entries
}

export const getInitials = (name?: string | null): string => {
  if (!name) return 'NV'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase()
}

export interface DeadlineCountdownInfo {
  daysRemaining: number | null
  badgeColor: 'primary' | 'warning' | 'danger' | 'secondary'
  badgeLabel: string
  sentence: string
}

export const getDeadlineCountdownInfo = (dueDate?: string | null): DeadlineCountdownInfo => {
  const key = toDateKey(dueDate)
  if (!key) {
    return {
      daysRemaining: null,
      badgeColor: 'secondary',
      badgeLabel: 'Chưa đặt hạn',
      sentence: 'chưa được thiết lập hạn hoàn thành',
    }
  }

  const [y, m, d] = key.split('-').map(Number)
  const dueMidnight = new Date(y, m - 1, d)
  const now = new Date()
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const diffDays = Math.round(
    (dueMidnight.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24),
  )
  const formattedDue = formatDisplayDate(dueDate)

  if (diffDays > 0) {
    return {
      daysRemaining: diffDays,
      badgeColor: diffDays <= 2 ? 'warning' : 'primary',
      badgeLabel: `Còn ${diffDays} ngày đến hạn`,
      sentence: `còn ${diffDays} ngày đến hạn hoàn thành (${formattedDue})`,
    }
  }

  if (diffDays === 0) {
    return {
      daysRemaining: 0,
      badgeColor: 'warning',
      badgeLabel: 'Hạn hoàn thành hôm nay (còn 0 ngày)',
      sentence: `hôm nay là hạn hoàn thành (${formattedDue} — còn 0 ngày)`,
    }
  }

  const overdueDays = Math.abs(diffDays)
  return {
    daysRemaining: diffDays,
    badgeColor: 'danger',
    badgeLabel: `Đã quá hạn ${overdueDays} ngày`,
    sentence: `đã quá hạn ${overdueDays} ngày (Hạn chót: ${formattedDue})`,
  }
}
