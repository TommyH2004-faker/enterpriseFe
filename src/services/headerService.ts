
// src/services/headerService.ts

import axiosClient from 'src/api/axiosClient'
import { authStorage } from './authStorage'
import type { ApiResponse } from 'src/api/authApi'
import type { ConversationListItem } from './chatService'

export interface NotificationData {
  updates: number
  messages: number
  tasks: number
  comments: number
}

let inFlightNotificationCount: Promise<NotificationData> | null = null
let cachedNotificationCount: { data: NotificationData; at: number } | null = null
const HEADER_COUNT_CACHE_TTL_MS = 3000

if (typeof window !== 'undefined') {
  window.addEventListener('auth:logout', () => {
    inFlightNotificationCount = null
    cachedNotificationCount = null
  })
  window.addEventListener('chat:unread-changed', () => {
    cachedNotificationCount = null
  })
}

export const headerService = {
  /**
   * Lấy số tin nhắn chưa đọc (gộp các request gọi đồng thời từ Header và Dropdown)
   */
  getNotificationCount: async (): Promise<NotificationData> => {
    if (
      cachedNotificationCount &&
      Date.now() - cachedNotificationCount.at < HEADER_COUNT_CACHE_TTL_MS
    ) {
      return cachedNotificationCount.data
    }
    if (inFlightNotificationCount) {
      return inFlightNotificationCount
    }

    inFlightNotificationCount = axiosClient
      .get<
        ApiResponse<ConversationListItem[]> & {
          value?: ConversationListItem[]
        }
      >('/api/v1/conversations')
      .then((response) => {
        const payload = response.data.data ?? response.data.value ?? []

        const messages = Array.isArray(payload)
          ? payload.reduce(
              (total, conversation) =>
                total + (conversation.unreadCount || 0),
              0,
            )
          : 0

        const result: NotificationData = {
          updates: 0,
          messages,
          tasks: 0,
          comments: 0,
        }
        cachedNotificationCount = { data: result, at: Date.now() }
        return result
      })
      .finally(() => {
        inFlightNotificationCount = null
      })

    return inFlightNotificationCount
  },

/**
 * Lấy tổng số dự án
 */
getProjectCount: async (): Promise<number> => {
  const response = await axiosClient.get<{
    isSuccess: boolean
    statusCode: number
    message: string
    traceId: string
    data: number
    errors: string[]
  }>('/api/v1/projects/count')

  return response.data.data
},

  /**
   * Logout user
   */
  logout: async (): Promise<void> => {
    await authStorage.logout()
  },
}
