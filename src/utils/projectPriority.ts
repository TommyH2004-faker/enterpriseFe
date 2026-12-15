import type {
  ProjectPriority,
  ProjectPriorityLabel,
} from 'src/types/ProjectType/project'

export function normalizeProjectPriority(
  value: number | string | null | undefined,
): ProjectPriority {
  if (typeof value === 'number') {
    if (value === 1 || value === 2 || value === 3 || value === 4) {
      return value
    }
    return 2
  }

  if (typeof value === 'string') {
    const trimmed = value.trim().toLowerCase()
    switch (trimmed) {
      case '1':
      case 'low':
        return 1
      case '2':
      case 'medium':
        return 2
      case '3':
      case 'high':
        return 3
      case '4':
      case 'critical':
        return 4
      default:
        return 2
    }
  }

  return 2
}

export function toProjectPriorityLabel(
  value: number | string | null | undefined,
): ProjectPriorityLabel {
  const num = normalizeProjectPriority(value)
  switch (num) {
    case 1:
      return 'Low'
    case 2:
      return 'Medium'
    case 3:
      return 'High'
    case 4:
      return 'Critical'
  }
}

export function getProjectPriorityBadge(
  value: number | string | null | undefined,
): { label: string; color: string } | null {
  if (value === undefined || value === null || value === '') return null
  const num = normalizeProjectPriority(value)
  switch (num) {
    case 1:
      return { label: 'Thấp', color: 'info' }
    case 2:
      return { label: 'Trung bình', color: 'warning' }
    case 3:
      return { label: 'Cao', color: 'danger' }
    case 4:
      return { label: 'Khẩn cấp', color: 'dark' }
  }
}

export function getProjectStatusLabel(status?: string | null): string {
  switch (String(status ?? '').trim().toLowerCase()) {
    case 'planning':
      return 'Đang lên kế hoạch'
    case 'active':
      return 'Đang hoạt động'
    case 'onhold':
    case 'on hold':
      return 'Tạm dừng'
    case 'completed':
      return 'Hoàn thành'
    case 'cancelled':
      return 'Đã hủy'
    default:
      return status || '—'
  }
}

export function getProjectStatusColor(status?: string | null): string {
  switch (String(status ?? '').trim().toLowerCase()) {
    case 'planning':
      return 'secondary'
    case 'active':
      return 'success'
    case 'onhold':
    case 'on hold':
      return 'warning'
    case 'completed':
      return 'info'
    case 'cancelled':
      return 'danger'
    default:
      return 'secondary'
  }
}

export function getSystemOrMemberRoleLabel(role?: string | null): string {
  const raw = String(role ?? '').trim()
  if (!raw) return 'Thành viên thực hiện'
  switch (raw.toLowerCase()) {
    case 'super_admin':
    case 'admin':
    case 'admins':
    case 'administrator':
      return 'Quản trị viên'
    case 'manager':
    case 'department_manager':
    case 'head':
      return 'Quản lý'
    case 'employee':
      return 'Nhân viên'
    case 'projectmanager':
    case 'project_manager':
    case 'pm':
      return 'Quản lý dự án'
    case 'viewer':
    case 'stakeholder':
      return 'Người theo dõi (Chỉ xem)'
    case 'member':
    case 'developer':
    case 'tester':
    case 'qa':
    case 'devops':
    case 'designer':
      return 'Thành viên thực hiện'
    default:
      return raw
  }
}

export function getTaskStatusLabel(status?: string | number | null): string {
  if (typeof status === 'number') {
    switch (status) {
      case 1:
        return 'Cần làm'
      case 2:
        return 'Đang thực hiện'
      case 3:
        return 'Chờ duyệt'
      case 4:
        return 'Hoàn thành'
      default:
        return `Trạng thái ${status}`
    }
  }
  switch (String(status ?? '').trim().toLowerCase()) {
    case 'todo':
    case '1':
      return 'Cần làm'
    case 'inprogress':
    case 'in progress':
    case '2':
      return 'Đang thực hiện'
    case 'review':
    case '3':
      return 'Chờ duyệt'
    case 'done':
    case '4':
      return 'Hoàn thành'
    default:
      return String(status || '—')
  }
}
