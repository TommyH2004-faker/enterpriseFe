import toast from 'react-hot-toast'

/**
 * Hiển thị danh sách cảnh báo không chặn (warnings) từ Backend bằng toast màu vàng.
 */
export const showWarningToasts = (warnings?: string[] | null): void => {
  if (!Array.isArray(warnings) || warnings.length === 0) return

  warnings.forEach((msg, index) => {
    if (typeof msg !== 'string' || !msg.trim()) return
    toast(msg.trim(), {
      id: `warning-${index}-${msg.slice(0, 32)}`,
      icon: '⚠️',
      duration: 5500,
      style: {
        background: '#fff3cd',
        color: '#664d03',
        border: '1px solid #ffecb5',
      },
    })
  })
}
