import { authStorage } from 'src/services/authStorage'

const DEFAULT_TTL_MS = 30 * 60 * 1000 // 30 phút

export interface CachedAiEntry<T> {
  data: T
  savedAt: number
}

const buildStorageKey = (cacheKey: string): string => {
  const userId = (authStorage.getCurrentUserId() || 'anonymous').toLowerCase()
  return `mhwork:ai_cache:${userId}:${cacheKey}`
}

export const aiResultCache = {
  get<T>(cacheKey: string, ttlMs: number = DEFAULT_TTL_MS): CachedAiEntry<T> | null {
    try {
      const raw = sessionStorage.getItem(buildStorageKey(cacheKey))
      if (!raw) return null
      const parsed = JSON.parse(raw) as CachedAiEntry<T>
      if (!parsed || typeof parsed.savedAt !== 'number') return null
      if (Date.now() - parsed.savedAt > ttlMs) {
        sessionStorage.removeItem(buildStorageKey(cacheKey))
        return null
      }
      return parsed
    } catch {
      return null
    }
  },

  set<T>(cacheKey: string, data: T): CachedAiEntry<T> {
    const entry: CachedAiEntry<T> = { data, savedAt: Date.now() }
    try {
      sessionStorage.setItem(buildStorageKey(cacheKey), JSON.stringify(entry))
    } catch {
      // Bỏ qua nếu sessionStorage đầy hoặc bị chặn
    }
    return entry
  },

  remove(cacheKey: string): void {
    try {
      sessionStorage.removeItem(buildStorageKey(cacheKey))
    } catch {
      // ignore
    }
  },
}

export const formatCachedTime = (savedAt?: number | null): string => {
  if (!savedAt) return ''
  const d = new Date(savedAt)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
}
