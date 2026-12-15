import React from 'react'
import { CBadge } from '@coreui/react'
import { format } from 'date-fns'
import {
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
