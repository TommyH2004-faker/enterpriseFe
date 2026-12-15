import React from 'react'
import toast from 'react-hot-toast'

export interface ConfirmToastOptions {
  id?: string
  title: string
  description?: string
  confirmText?: string
  cancelText?: string
  variant?: 'primary' | 'warning' | 'danger' | 'info'
}

const ACCENT_COLORS: Record<NonNullable<ConfirmToastOptions['variant']>, string> = {
  primary: '#321FDB',
  info: '#3399ff',
  warning: '#e67e22',
  danger: '#dc3545',
}

let activeConfirmResolver: ((value: boolean) => void) | null = null
let activeConfirmToastId: string | null = null

/**
 * Hiển thị hộp xác nhận ngay trên hệ thống Toast (thay thế hoàn toàn hộp thoại trình duyệt window.confirm / "localhost says").
 */
export function confirmToast(
  optionsOrMessage: string | ConfirmToastOptions,
): Promise<boolean> {
  const opts: ConfirmToastOptions =
    typeof optionsOrMessage === 'string'
      ? { title: optionsOrMessage }
      : optionsOrMessage

  const {
    id = 'app-confirm-toast',
    title,
    description,
    confirmText = 'Xác nhận',
    cancelText = 'Hủy',
    variant = 'primary',
  } = opts

  // Nếu đang có một toast xác nhận trước đó chưa đóng, hủy nó trước để không chồng nhau
  if (activeConfirmResolver) {
    const prevResolve = activeConfirmResolver
    activeConfirmResolver = null
    if (activeConfirmToastId) {
      toast.dismiss(activeConfirmToastId)
      activeConfirmToastId = null
    }
    prevResolve(false)
  }

  const accent = ACCENT_COLORS[variant] || ACCENT_COLORS.primary

  return new Promise<boolean>((resolve) => {
    let settled = false
    const finish = (accepted: boolean, toastId: string) => {
      if (settled) return
      settled = true
      if (activeConfirmResolver === resolverRef) {
        activeConfirmResolver = null
        activeConfirmToastId = null
      }
      toast.dismiss(toastId)
      resolve(accepted)
    }

    const resolverRef = (val: boolean) => {
      if (settled) return
      settled = true
      resolve(val)
    }

    activeConfirmResolver = resolverRef
    activeConfirmToastId = id

    toast.custom(
      (t) => (
        <div
          role="alertdialog"
          aria-modal="false"
          style={{
            width: 'min(500px, calc(100vw - 32px))',
            background: '#ffffff',
            color: '#1e293b',
            borderRadius: '12px',
            border: '1px solid rgba(0, 0, 0, 0.08)',
            borderLeft: `4px solid ${accent}`,
            boxShadow: '0 14px 34px rgba(15, 23, 42, 0.18)',
            padding: '14px 16px',
            opacity: t.visible ? 1 : 0,
            transform: t.visible ? 'translateY(0)' : 'translateY(8px)',
            transition: 'opacity 0.16s ease, transform 0.16s ease',
            pointerEvents: 'auto',
          }}
        >
          <div style={{ fontWeight: 600, fontSize: '14.5px', lineHeight: 1.45 }}>
            {title}
          </div>
          {description && (
            <div
              style={{
                marginTop: '6px',
                fontSize: '13px',
                lineHeight: 1.5,
                color: '#475569',
              }}
            >
              {description}
            </div>
          )}
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '8px',
              marginTop: '12px',
            }}
          >
            <button
              type="button"
              onClick={() => finish(false, t.id)}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                background: '#f8fafc',
                color: '#334155',
                fontSize: '13px',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              {cancelText}
            </button>
            <button
              type="button"
              onClick={() => finish(true, t.id)}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                border: 'none',
                background: accent,
                color: '#ffffff',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {confirmText}
            </button>
          </div>
        </div>
      ),
      {
        id,
        duration: Infinity,
      },
    )
  })
}

export default confirmToast
