import { useEffect, useRef, useState } from 'react'

function readStorageValue<T>(key: string, initial: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? initial : (JSON.parse(raw) as T)
  } catch {
    return initial
  }
}

/** useState có lưu vào localStorage (JSON) và tự đồng bộ lại khi tên key đổi theo tài khoản. */
export function usePersistentState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => readStorageValue(key, initial))
  const prevKeyRef = useRef(key)
  const initialRef = useRef(initial)
  initialRef.current = initial

  useEffect(() => {
    if (prevKeyRef.current !== key) {
      prevKeyRef.current = key
      setValue(readStorageValue(key, initialRef.current))
      return
    }

    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* bỏ qua */
    }
  }, [key, value])

  return [value, setValue] as const
}
