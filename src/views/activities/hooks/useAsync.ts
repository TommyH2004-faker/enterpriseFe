import { useEffect, useRef, useState } from 'react'
import { getErrorMessage } from '../utils/logHelpers'


/** Gọi hàm async mỗi khi `deps` đổi; tự bỏ qua kết quả cũ (tránh race condition). */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[], enabled = true) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(enabled)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)
  const hasLoadedOnceRef = useRef(false)

  useEffect(() => {
    if (!enabled) {
      setData(null)
      setLoading(false)
      hasLoadedOnceRef.current = false
      return
    }
    let cancelled = false
    if (!hasLoadedOnceRef.current) {
      setLoading(true)
    }
    setError(null)

    fn()
      .then((result) => {
        if (!cancelled) {
          setData(result)
          hasLoadedOnceRef.current = true
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getErrorMessage(err))
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, enabled, tick])

  return { data, loading, error, reload: () => setTick((t) => t + 1) }
}
