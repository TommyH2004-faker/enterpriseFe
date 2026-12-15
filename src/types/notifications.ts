/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

import {
  cilBell,
  cilBriefcase,
  cilCheckCircle,
  cilClock,
  cilCommentSquare,
  cilInfo,
  cilPaperclip,
  cilTask,
  cilUserPlus,
} from '@coreui/icons'

/** Backend chỉ nhận 2 giá trị này (NormalizeKind: "mention" → mention, còn lại → general). */
export type NotificationKind = 'general' | 'mention'

export const NOTIFICATION_KINDS: readonly NotificationKind[] = ['general', 'mention'] as const

export type NotificationType =
  | 'Assignment'
  | 'Task'
  | 'Project'
  | 'Deadline'
  | 'Comment'
  | 'Mention'
  | (string & {}) // cho phép mở rộng từ BE nhưng vẫn giữ autocomplete

export interface NotificationDto {
  id: string // Guid
  type: NotificationType
  title: string
  content: string
  conversationId?: string | null
  messageId?: string | null
  taskId?: string | null
  projectId?: string | null
  boardId?: string | null
  notificationCode?: string | null
  senderName?: string | null
  createdAt: string // ISO 8601
  isRead: boolean
}

export interface NotificationPage {
  items: NotificationDto[]
  total: number
}

export interface SystemNotificationRecipientDto {
  userId: string
  isRead: boolean
  readAt: string | null
  deliveredAt: string
  isArchived: boolean
  isDeleted: boolean
}

export interface SystemNotificationDto {
  id: string
  type: string
  title: string
  content: string
  priority: string
  status: string
  createdBy: string | null
  senderName: string | null
  createdAt: string
  taskId: string | null
  conversationId: string | null
  messageId: string | null
  recipients: SystemNotificationRecipientDto[]
}

export interface SystemNotificationPage {
  items: SystemNotificationDto[]
  total: number
}

export interface UnreadCount {
  general: number
  mention: number
}

/** Khớp với kết quả HandleResult(...) của ApiController. */
export interface ApiResponse<T> {
  isSuccess: boolean
  statusCode: number
  message: string
  traceId: string
  data: T
  errors: unknown[]
}

/* ------------------------------------------------------------------ */
/* Events                                                              */
/* ------------------------------------------------------------------ */

export const NOTIFICATION_RECEIVED_EVENT = 'notification:received'
export const NOTIFICATION_RESYNC_EVENT = 'notification:resync'
export const NOTIFICATION_STATE_CHANGED_EVENT = 'notification:state-changed'

export interface NotificationStateChangedDetail {
  action: 'mark-read' | 'mark-all-read'
  notificationId?: string
  kind: NotificationKind
  source: 'header' | 'page'
}

export function emitNotificationStateChanged(detail: NotificationStateChangedDetail) {
  window.dispatchEvent(new CustomEvent<NotificationStateChangedDetail>(NOTIFICATION_STATE_CHANGED_EVENT, { detail }))
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** Phải giống logic BE: chỉ 'Mention' thuộc tab mention, còn lại là general. */
export const kindOf = (n: Pick<NotificationDto, 'type' | 'notificationCode'>): NotificationKind => {
  if (n.type === 'Mention') return 'mention'
  const code = n.notificationCode?.toUpperCase()
  if (code === 'TASK_MENTIONED' || code === 'TASK_REPLY_MENTIONED' || code === 'CHAT_MENTIONED') {
    return 'mention'
  }
  return 'general'
}

/**
 * Xác định đích điều hướng an toàn theo React Router hiện có:
 * - PROJECT_MEMBER_REMOVED → không vào dự án đã mất quyền, điều hướng về /notifications
 * - TASK_DELETED → không vào task đã xóa; nếu có projectId hợp lệ thì về /projects/:projectId/kanban, ngược lại về /notifications
 * - Có taskId → /tasks/:taskId
 * - Có projectId → /projects/:projectId
 * - Có conversationId → /messages?conversationId=...&messageId=...
 * - Không có metadata hợp lệ → null
 */
export function resolveNotificationTarget(
  n: Pick<NotificationDto, 'taskId' | 'projectId' | 'conversationId' | 'messageId' | 'notificationCode'>,
): string | null {
  const code = n.notificationCode?.trim().toUpperCase()

  if (code === 'PROJECT_MEMBER_REMOVED') {
    return '/notifications'
  }

  if (code === 'TASK_DELETED') {
    const projectId = n.projectId?.trim()
    return projectId ? `/projects/${projectId}/kanban` : '/notifications'
  }

  const taskId = n.taskId?.trim()
  if (taskId) {
    return `/tasks/${taskId}`
  }

  const projectId = n.projectId?.trim()
  if (projectId) {
    return `/projects/${projectId}`
  }

  const conversationId = n.conversationId?.trim()
  if (conversationId) {
    const query = new URLSearchParams({ conversationId })
    const messageId = n.messageId?.trim()
    if (messageId) query.set('messageId', messageId)
    return `/messages?${query.toString()}`
  }

  return null
}

export interface NotificationTypeMeta {
  label: string
  color: string
  badgeColor: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'light' | 'dark'
  icon: string | string[]
  description: string
}

export const getNotificationTypeMeta = (
  type: NotificationType,
  notificationCode?: string | null,
): NotificationTypeMeta => {
  const code = notificationCode?.toUpperCase()

  if (code === 'TASK_SUBMITTED_FOR_REVIEW') {
    return {
      label: 'Chờ duyệt',
      color: '#f59e0b',
      badgeColor: 'warning',
      icon: cilCheckCircle,
      description: 'Công việc đã được gửi sang bước Kiểm duyệt',
    }
  }

  if (code === 'TASK_REOPENED') {
    return {
      label: 'Mở lại',
      color: '#0ea5e9',
      badgeColor: 'info',
      icon: cilTask,
      description: 'Công việc đã hoàn thành được mở lại về Đang thực hiện',
    }
  }

  if (code === 'TASK_CHECKLIST_COMPLETED' || code === 'TASK_CHECKLIST_REOPENED') {
    return {
      label: 'Checklist',
      color: '#0d9488',
      badgeColor: 'success',
      icon: cilCheckCircle,
      description: 'Cập nhật mục kiểm tra công việc',
    }
  }

  if (code === 'TASK_ATTACHMENT_ADDED') {
    return {
      label: 'Tệp đính kèm',
      color: '#6366f1',
      badgeColor: 'info',
      icon: cilPaperclip,
      description: 'Tệp đính kèm mới trên công việc',
    }
  }

  switch (type) {
    case 'Assignment':
      return { label: 'Phân công', color: '#3b82f6', badgeColor: 'primary', icon: cilUserPlus, description: 'Phân công hoặc gỡ công việc' }
    case 'Task':
      return { label: 'Công việc', color: '#06b6d4', badgeColor: 'info', icon: cilTask, description: 'Cập nhật công việc' }
    case 'Project':
      return { label: 'Dự án', color: '#4f46e5', badgeColor: 'primary', icon: cilBriefcase, description: 'Cập nhật dự án và thành viên' }
    case 'Deadline':
      return { label: 'Hạn chót', color: '#ef4444', badgeColor: 'danger', icon: cilClock, description: 'Nhắc hạn công việc và dự án' }
    case 'Comment':
      return { label: 'Bình luận', color: '#10b981', badgeColor: 'success', icon: cilCommentSquare, description: 'Bình luận hoặc phản hồi mới' }
    case 'Mention':
      return { label: 'Nhắc tên', color: '#f59e0b', badgeColor: 'warning', icon: cilBell, description: 'Bạn được nhắc đến' }
    default:
      return { label: 'Thông báo', color: '#6b7280', badgeColor: 'secondary', icon: cilInfo, description: 'Thông báo' }
  }
}
