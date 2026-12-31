import { ArrowUp } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { aiChatConfig } from 'src/api/Aichat.config'

interface Props {
  disabled?: boolean
  /** true khi khung chat đang mở và hiển thị: tự focus vào ô nhập */
  active: boolean
  placeholder?: string
  onSend: (text: string) => void
}

export default function ChatInput({
  disabled,
  active,
  placeholder = 'Hỏi Trợ lý AI về dự án, công việc, tiến độ…',
  onSend,
}: Props) {
  const [value, setValue] = useState('')
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (active) ref.current?.focus()
  }, [active])

  // Tự giãn chiều cao theo nội dung (tối đa 140px)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`
  }, [value])

  const canSend = !disabled && value.trim().length > 0

  const submit = () => {
    if (!canSend) return
    onSend(value)
    setValue('')
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Bỏ qua khi đang gõ tiếng Việt bằng bộ gõ (Telex/VNI) để Enter không gửi nhầm
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      submit()
    }
  }

  return (
    <div className="aicw-input">
      <div className="aicw-input__box">
        <textarea
          ref={ref}
          className="aicw-input__field"
          rows={1}
          value={value}
          maxLength={aiChatConfig.maxMessageLength}
          placeholder={placeholder}
          aria-label="Câu hỏi"
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
        />
        <button
          type="button"
          className={`aicw-input__send${canSend ? ' is-ready' : ''}`}
          disabled={!canSend}
          onClick={submit}
          aria-label="Gửi câu hỏi"
          title="Gửi câu hỏi (Enter)"
        >
          <ArrowUp size={17} strokeWidth={2.4} />
        </button>
      </div>
      <div className="aicw-input__hint">
        <span>Enter để gửi · Shift + Enter xuống dòng</span>
        {value.length > aiChatConfig.maxMessageLength * 0.75 && (
          <span>
            {value.length}/{aiChatConfig.maxMessageLength}
          </span>
        )}
      </div>
    </div>
  )
}
