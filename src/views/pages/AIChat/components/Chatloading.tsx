import { Sparkles } from 'lucide-react'

export default function ChatLoading() {
  return (
    <div className="aicw-msg aicw-msg--assistant" role="status" aria-live="polite">
      <div className="aicw-msg__avatar" aria-hidden="true">
        <Sparkles size={15} />
      </div>
      <div className="aicw-msg__body">
        <div className="aicw-loading-bubble">
          <span className="aicw-loading__dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>Đang tra cứu dữ liệu và tổng hợp câu trả lời…</span>
        </div>
      </div>
    </div>
  )
}
