import { useEffect, useState } from 'react'
import { authStorage } from 'src/services/authStorage'
import {
  ACTIVITY_BADGE_UPDATED_EVENT,
  activityLogQueryService,
  getActivityLastSeenAt,
} from 'src/services/activityLogQueryService'
import {
  PROJECT_REALTIME_CHANGED_EVENT,
  PROJECTS_LIST_CHANGED_EVENT,
} from 'src/hooks/useNotificationConnection'
import {
  NOTIFICATION_RECEIVED_EVENT,
  NOTIFICATION_RESYNC_EVENT,
} from 'src/types/notifications'

const POLL_MS = 30000

let currentCount = 0
let lastUserId = ''
let pollTimer: number | null = null
let debounceTimer: number | null = null
let inFlight = false
const subscribers = new Set<(count: number) => void>()

function emit(next: number) {
  currentCount = Math.max(0, next)
  subscribers.forEach((cb) => cb(currentCount))
}

async function fetchUnreadCount() {
  if (!authStorage.isAuthenticated()) {
    lastUserId = ''
    emit(0)
    return
  }

  const uid = authStorage.getCurrentUserId()
  if (uid !== lastUserId) {
    lastUserId = uid
    emit(0)
  }

  // Nếu đang mở ngay trang /activities thì trang tự xử lý đánh dấu đã xem
  if (window.location.pathname === '/activities') {
    emit(0)
    return
  }

  if (inFlight) return
  inFlight = true

  try {
    const since = getActivityLastSeenAt()
    const data = await activityLogQueryService.getUnreadCount(since)
    if (window.location.pathname === '/activities') {
      emit(0)
    } else {
      emit(data?.count ?? 0)
    }
  } catch {
    // Giữ số cũ nếu mạng chập chờn
  } finally {
    inFlight = false
  }
}

function scheduleRefresh(delayMs = 450) {
  if (debounceTimer !== null) {
    window.clearTimeout(debounceTimer)
  }
  debounceTimer = window.setTimeout(() => {
    debounceTimer = null
    void fetchUnreadCount()
  }, delayMs)
}

function handleBadgeUpdated(event: Event) {
  const detail = (event as CustomEvent<{ count?: number }>).detail
  if (typeof detail?.count === 'number') {
    emit(detail.count)
  } else {
    void fetchUnreadCount()
  }
}

function handleRealtimeActivity() {
  if (window.location.pathname === '/activities') return
  scheduleRefresh(450)
}

function handleResync() {
  void fetchUnreadCount()
}

function startListeners() {
  void fetchUnreadCount()
  pollTimer = window.setInterval(() => void fetchUnreadCount(), POLL_MS)
  window.addEventListener(ACTIVITY_BADGE_UPDATED_EVENT, handleBadgeUpdated)
  window.addEventListener(PROJECT_REALTIME_CHANGED_EVENT, handleRealtimeActivity)
  window.addEventListener(PROJECTS_LIST_CHANGED_EVENT, handleRealtimeActivity)
  window.addEventListener(NOTIFICATION_RECEIVED_EVENT, handleRealtimeActivity)
  window.addEventListener(NOTIFICATION_RESYNC_EVENT, handleResync)
}

function stopListeners() {
  if (pollTimer !== null) {
    window.clearInterval(pollTimer)
    pollTimer = null
  }
  if (debounceTimer !== null) {
    window.clearTimeout(debounceTimer)
    debounceTimer = null
  }
  window.removeEventListener(ACTIVITY_BADGE_UPDATED_EVENT, handleBadgeUpdated)
  window.removeEventListener(PROJECT_REALTIME_CHANGED_EVENT, handleRealtimeActivity)
  window.removeEventListener(PROJECTS_LIST_CHANGED_EVENT, handleRealtimeActivity)
  window.removeEventListener(NOTIFICATION_RECEIVED_EVENT, handleRealtimeActivity)
  window.removeEventListener(NOTIFICATION_RESYNC_EVENT, handleResync)
}

/**
 * Shared hook theo dõi số hoạt động mới (chưa xem) trên Sidebar & Header.
 * Dùng chung một bộ polling + SignalR listener để tránh gọi API trùng lặp.
 */
export function useActivityUnreadCount(): number {
  const [count, setCount] = useState<number>(currentCount)

  useEffect(() => {
    const isFirstSubscriber = subscribers.size === 0
    subscribers.add(setCount)
    setCount(currentCount)

    if (isFirstSubscriber) {
      startListeners()
    } else if (authStorage.getCurrentUserId() !== lastUserId) {
      void fetchUnreadCount()
    }

    return () => {
      subscribers.delete(setCount)
      if (subscribers.size === 0) {
        stopListeners()
      }
    }
  }, [])

  return count
}
