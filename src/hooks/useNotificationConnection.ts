import { createElement, useEffect } from 'react'
import { HubConnection, HubConnectionBuilder, HubConnectionState, LogLevel } from '@microsoft/signalr'
import { authStorage } from 'src/services/authStorage'
import { CHAT_HUB_URL } from 'src/config/env'
import { NOTIFICATION_RECEIVED_EVENT, NOTIFICATION_RESYNC_EVENT, NotificationDto } from 'src/types/notifications'

import toast from 'react-hot-toast'
import CIcon from '@coreui/icons-react'
import {
  cilBell,
  cilCommentSquare,
  cilTask,
  cilUserPlus,
} from '@coreui/icons'

export const PROJECT_REALTIME_CHANGED_EVENT = 'project:realtime-changed'
export const PROJECT_VIEWERS_CHANGED_EVENT = 'project:viewers-changed'
export const PROJECTS_LIST_CHANGED_EVENT = 'projects:list-changed'

export interface ProjectRealtimePayload {
  projectId: string
  eventType: string
  boardId?: string | null
  taskId?: string | null
  actorUserId?: string | null
  actorName?: string | null
  occurredAtUtc: string
}

export interface ProjectViewerDto {
  userId: string
  fullName: string
}

let sharedConnection: HubConnection | null = null
const activeProjectRooms = new Map<string, number>()
let projectsListSubscribers = 0

async function ensureConnected(conn: HubConnection): Promise<boolean> {
  if (conn.state === HubConnectionState.Connected) return true
  if (conn.state === HubConnectionState.Disconnected) {
    try {
      await conn.start()
      return true
    } catch {
      return false
    }
  }
  // Đang Connecting / Reconnecting: chờ ngắn tối đa 3 giây
  for (let i = 0; i < 15; i++) {
    await new Promise((r) => setTimeout(r, 200))
    if ((conn.state as HubConnectionState) === HubConnectionState.Connected) return true
  }
  return false
}

export async function subscribeProjectRoom(projectId: string): Promise<ProjectViewerDto[]> {
  if (!projectId) return []
  const count = activeProjectRooms.get(projectId) ?? 0
  activeProjectRooms.set(projectId, count + 1)

  if (!sharedConnection) return []
  const ok = await ensureConnected(sharedConnection)
  if (!ok) return []

  try {
    const viewers = await sharedConnection.invoke<ProjectViewerDto[]>('JoinProject', projectId)
    return Array.isArray(viewers) ? viewers : []
  } catch {
    return []
  }
}

export async function unsubscribeProjectRoom(projectId: string): Promise<void> {
  if (!projectId) return
  const count = activeProjectRooms.get(projectId) ?? 0
  if (count <= 1) {
    activeProjectRooms.delete(projectId)
    if (sharedConnection?.state === HubConnectionState.Connected) {
      try {
        await sharedConnection.invoke('LeaveProject', projectId)
      } catch {
        // Ignore disconnect race
      }
    }
  } else {
    activeProjectRooms.set(projectId, count - 1)
  }
}

export async function subscribeProjectsListRoom(): Promise<void> {
  projectsListSubscribers += 1
  if (projectsListSubscribers === 1 && sharedConnection) {
    const ok = await ensureConnected(sharedConnection)
    if (ok) {
      try {
        await sharedConnection.invoke('JoinProjectsList')
      } catch {
        // Ignore
      }
    }
  }
}

export async function unsubscribeProjectsListRoom(): Promise<void> {
  projectsListSubscribers = Math.max(0, projectsListSubscribers - 1)
  if (projectsListSubscribers === 0 && sharedConnection?.state === HubConnectionState.Connected) {
    try {
      await sharedConnection.invoke('LeaveProjectsList')
    } catch {
      // Ignore
    }
  }
}

const RECONNECT_DELAYS_MS = [0, 2000, 5000, 10000, 15000, 30000]

export async function resolveFreshAccessToken(): Promise<string> {
  const token = authStorage.getAccessToken()
  if (!token) return ''

  const expiresAtRaw = authStorage.getAccessTokenExpiresAt()
  if (expiresAtRaw) {
    const expiresAtMs = new Date(expiresAtRaw).getTime()
    if (!Number.isNaN(expiresAtMs) && expiresAtMs - Date.now() <= 20_000) {
      try {
        return await authStorage.refreshAccessToken()
      } catch {
        return authStorage.getAccessToken() ?? ''
      }
    }
  }

  try {
    const payloadPart = token.split('.')[1]
    if (payloadPart) {
      const decoded = JSON.parse(atob(payloadPart.replace(/-/g, '+').replace(/_/g, '/'))) as {
        exp?: number
      }
      if (typeof decoded.exp === 'number' && decoded.exp * 1000 - Date.now() <= 20_000) {
        return await authStorage.refreshAccessToken()
      }
    }
  } catch {
    // Ignore decode/refresh fallback error
  }

  return token
}

function normalizeRealtimeNotification(raw: Record<string, unknown> | NotificationDto): NotificationDto | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const id = String(r.id ?? r.Id ?? '').trim()
  if (!id) return null

  return {
    id,
    type: String(r.type ?? r.Type ?? 'Task'),
    title: String(r.title ?? r.Title ?? 'Thông báo mới'),
    content: String(r.content ?? r.Content ?? ''),
    conversationId: (r.conversationId ?? r.ConversationId ?? null) as string | null,
    messageId: (r.messageId ?? r.MessageId ?? null) as string | null,
    taskId: (r.taskId ?? r.TaskId ?? null) as string | null,
    projectId: (r.projectId ?? r.ProjectId ?? null) as string | null,
    boardId: (r.boardId ?? r.BoardId ?? null) as string | null,
    notificationCode: (r.notificationCode ?? r.NotificationCode ?? null) as string | null,
    senderName: (r.senderName ?? r.SenderName ?? null) as string | null,
    createdAt: String(r.createdAt ?? r.CreatedAt ?? new Date().toISOString()),
    isRead: Boolean(r.isRead ?? r.IsRead ?? false),
  }
}

export function useNotificationConnection() {
  useEffect(() => {
    let disposed = false
    let retryTimer: number | null = null
    let hasConnectedOnce = false

    const connection = new HubConnectionBuilder()
      .withUrl(CHAT_HUB_URL, {
        accessTokenFactory: () => resolveFreshAccessToken(),
        withCredentials: true,
      })
      .withAutomaticReconnect({
        nextRetryDelayInMilliseconds: (ctx) =>
          RECONNECT_DELAYS_MS[Math.min(ctx.previousRetryCount, RECONNECT_DELAYS_MS.length - 1)],
      })
      .configureLogging(LogLevel.Warning)
      .build()

    connection.keepAliveIntervalInMilliseconds = 15000
    connection.serverTimeoutInMilliseconds = 60000

    sharedConnection = connection

    connection.on('NotificationReceived', (raw: NotificationDto) => {
      const n = normalizeRealtimeNotification(raw)
      if (!n) return

      window.dispatchEvent(new CustomEvent(NOTIFICATION_RECEIVED_EVENT, { detail: n }))

      const notificationIcon =
        n.type === 'Assignment'
          ? cilUserPlus
          : n.type === 'Mention'
            ? cilBell
            : n.type === 'Comment'
              ? cilCommentSquare
              : cilTask

      toast(`${n.title || 'Thông báo mới'}: ${n.content || ''}`, {
        icon: createElement(CIcon, { icon: notificationIcon }),
        duration: 5000,
      })
    })

    // Đồng bộ số tin nhắn chưa đọc trên Header theo thời gian thực ở mọi trang
    const emitChatUnreadChanged = () => {
      window.dispatchEvent(new Event('chat:unread-changed'))
    }
    connection.on('UnreadChanged', emitChatUnreadChanged)
    connection.on('ConversationUpdated', emitChatUnreadChanged)
    connection.on('ConversationDeleted', emitChatUnreadChanged)
    connection.on('ConversationMemberRemoved', emitChatUnreadChanged)

    // Đồng bộ Realtime khi người khác sửa Project / Kanban / Task
    connection.on('ProjectRealtimeChanged', (payload: ProjectRealtimePayload) => {
      window.dispatchEvent(new CustomEvent(PROJECT_REALTIME_CHANGED_EVENT, { detail: payload }))
    })

    // Đồng bộ danh sách người đang cùng xem bảng dự án
    connection.on(
      'ProjectViewersChanged',
      (data: { projectId: string; viewers: ProjectViewerDto[] }) => {
        window.dispatchEvent(new CustomEvent(PROJECT_VIEWERS_CHANGED_EVENT, { detail: data }))
      },
    )

    // Lắng nghe trạng thái online/offline của người dùng để tránh cảnh báo SignalR
    connection.on('UserPresenceChanged', (payload: any) => {
      window.dispatchEvent(new CustomEvent('user:presence-changed', { detail: payload }))
    })

    // Đồng bộ trang danh sách dự án (/projects)
    connection.on('ProjectsListChanged', (data: unknown) => {
      window.dispatchEvent(new CustomEvent(PROJECTS_LIST_CHANGED_EVENT, { detail: data }))
    })

    const rejoinRooms = async () => {
      for (const projectId of activeProjectRooms.keys()) {
        try {
          const viewers = await connection.invoke<ProjectViewerDto[]>('JoinProject', projectId)
          if (Array.isArray(viewers)) {
            window.dispatchEvent(
              new CustomEvent(PROJECT_VIEWERS_CHANGED_EVENT, { detail: { projectId, viewers } }),
            )
          }
        } catch {
          // Ignore
        }
      }
      if (projectsListSubscribers > 0) {
        try {
          await connection.invoke('JoinProjectsList')
        } catch {
          // Ignore
        }
      }
    }

    const clearRetryTimer = () => {
      if (retryTimer !== null) {
        window.clearTimeout(retryTimer)
        retryTimer = null
      }
    }

    const startConnection = async () => {
      clearRetryTimer()
      if (disposed || !authStorage.isAuthenticated()) return
      if (connection.state !== HubConnectionState.Disconnected) return

      try {
        await connection.start()
        if (disposed) return
        if (hasConnectedOnce) {
          window.dispatchEvent(new Event(NOTIFICATION_RESYNC_EVENT))
          emitChatUnreadChanged()
        }
        hasConnectedOnce = true
        await rejoinRooms()
      } catch {
        if (!disposed && authStorage.isAuthenticated()) {
          retryTimer = window.setTimeout(() => {
            void startConnection()
          }, 5000)
        }
      }
    }

    // Nối lại sau khi mất mạng: bù thông báo đã lỡ & tự động vào lại các phòng Project đang mở
    connection.onreconnected(() => {
      window.dispatchEvent(new Event(NOTIFICATION_RESYNC_EVENT))
      emitChatUnreadChanged()
      void rejoinRooms()
    })

    connection.onclose(() => {
      if (!disposed && authStorage.isAuthenticated()) {
        retryTimer = window.setTimeout(() => {
          void startConnection()
        }, 5000)
      }
    })

    const handleTokenUpdated = () => {
      if (!disposed && connection.state === HubConnectionState.Disconnected) {
        void startConnection()
      }
    }

    const handleLogout = () => {
      clearRetryTimer()
      activeProjectRooms.clear()
      projectsListSubscribers = 0
      if (connection.state !== HubConnectionState.Disconnected) {
        void connection.stop()
      }
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (connection.state === HubConnectionState.Disconnected) {
          void startConnection()
        } else if (connection.state === HubConnectionState.Connected) {
          window.dispatchEvent(new Event(NOTIFICATION_RESYNC_EVENT))
          emitChatUnreadChanged()
        }
      }
    }

    window.addEventListener('auth:token-updated', handleTokenUpdated)
    window.addEventListener('auth:logout', handleLogout)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    void startConnection()

    return () => {
      disposed = true
      clearRetryTimer()
      window.removeEventListener('auth:token-updated', handleTokenUpdated)
      window.removeEventListener('auth:logout', handleLogout)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      if (sharedConnection === connection) {
        sharedConnection = null
      }
      if (connection.state !== HubConnectionState.Disconnected) {
        void connection.stop()
      }
    }
  }, [])
}
