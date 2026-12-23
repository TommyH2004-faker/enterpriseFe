import { ApiResponse } from 'src/api/authApi'
import axiosClient from 'src/api/axiosClient'
import { authStorage } from 'src/services/authStorage'

import {
  ActivityLogFilterOptions,
  ActivityLogListItem,
  ActivityLogPageResult,
  ActivityLogStats,
  ActivityLogStatsParams,
  ActivityLogUnreadCount,
  GetActivityLogsParams,
} from 'src/types/activityLog'
import { endOfDayUtc, startOfDayUtc } from 'src/views/activities/utils/logHelpers'

const BASE_URL = '/api/v1'
const LAST_SEEN_KEY_PREFIX = 'etm_activity_last_seen:'

export const ACTIVITY_BADGE_UPDATED_EVENT = 'activity:badge-updated'

function getLastSeenStorageKey(): string | null {
  const userId = authStorage.getCurrentUserId()
  return userId ? `${LAST_SEEN_KEY_PREFIX}${userId}` : null
}

/** Lấy mốc thời gian cuối cùng user đã mở trang Hoạt động (ISO UTC), hoặc null nếu chưa từng mở. */
export function getActivityLastSeenAt(): string | null {
  const key = getLastSeenStorageKey()
  if (!key) return null
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

/** Đánh dấu user đã xem trang Hoạt động tới mốc hiện tại (hoặc mốc mới nhất từ server nếu lệch đồng hồ). */
export function markActivitiesSeen(latestServerIso?: string | null): string {
  const nowMs = Date.now()
  const serverMs = latestServerIso ? Date.parse(latestServerIso) : Number.NaN
  const effectiveIso =
    Number.isFinite(serverMs) && serverMs > nowMs
      ? new Date(serverMs).toISOString()
      : new Date(nowMs).toISOString()

  const key = getLastSeenStorageKey()
  if (key) {
    try {
      localStorage.setItem(key, effectiveIso)
    } catch {
      // ignore storage quota errors
    }
  }

  window.dispatchEvent(
    new CustomEvent(ACTIVITY_BADGE_UPDATED_EVENT, {
      detail: { count: 0, seenAt: effectiveIso },
    }),
  )

  return effectiveIso
}

export const activityLogQueryService = {
  async getActivityLogs(
    params: GetActivityLogsParams = {},
  ): Promise<ActivityLogPageResult<ActivityLogListItem>> {
    const response = await axiosClient.get<
      ApiResponse<ActivityLogPageResult<ActivityLogListItem>>
    >(`${BASE_URL}/activity-logs`, {
      params: {
        page: params.page ?? 1,
        pageSize: params.pageSize ?? 10,
        search: params.search || undefined,
        activityType: params.activityType || undefined,
        employeeId: params.employeeId || undefined,
        fromDate: startOfDayUtc(params.fromDate),
        toDate: endOfDayUtc(params.toDate),
        sortBy: params.sortBy ?? 'CreatedAt',
        sortDirection: params.sortDirection ?? 'desc',
      },
      skipAuthRedirect403: true,
    } as Record<string, unknown>)

    return response.data.data
  },

  async getActivityLogStats(
    params: ActivityLogStatsParams = {},
  ): Promise<ActivityLogStats> {
    const response = await axiosClient.get<ApiResponse<ActivityLogStats>>(
      `${BASE_URL}/activity-logs/stats`,
      {
        params: {
          fromDate: startOfDayUtc(params.fromDate),
          toDate: endOfDayUtc(params.toDate),
        },
      },
    )

    return response.data.data
  },

  async getActivityLogFilters(): Promise<ActivityLogFilterOptions> {
    const response = await axiosClient.get<
      ApiResponse<ActivityLogFilterOptions>
    >(`${BASE_URL}/activity-logs/filters`)

    return response.data.data
  },

  async getUnreadCount(since?: string | null): Promise<ActivityLogUnreadCount> {
    const response = await axiosClient.get<ApiResponse<ActivityLogUnreadCount>>(
      `${BASE_URL}/activity-logs/unread-count`,
      {
        params: since ? { since } : undefined,
        skipAuthRedirect403: true,
      } as Record<string, unknown>,
    )

    return response.data.data
  },
}

export default activityLogQueryService
