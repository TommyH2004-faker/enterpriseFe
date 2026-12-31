import { ArrowLeft, History, Maximize2, Minimize2, Plus, Sparkles, X } from 'lucide-react'
import { ChatView } from 'src/types/Aichat'

interface Props {
  title: string
  view: ChatView
  expanded?: boolean
  sessionCount: number
  onToggleHistory: () => void
  onNewChat: () => void
  onToggleExpand?: () => void
  onClose: () => void
}

export default function ChatHeader({
  title,
  view,
  expanded = false,
  sessionCount,
  onToggleHistory,
  onNewChat,
  onToggleExpand,
  onClose,
}: Props) {
  const inHistory = view === 'history'

  return (
    <header className="aicw-header">
      <button
        type="button"
        className={`aicw-iconbtn aicw-header__history-btn${expanded ? ' d-md-none' : ''}${
          inHistory ? ' is-active' : ''
        }`}
        onClick={onToggleHistory}
        aria-label={inHistory ? 'Quay lại hội thoại' : 'Xem lịch sử phiên'}
        title={inHistory ? 'Quay lại hội thoại' : `Lịch sử phiên (${sessionCount})`}
      >
        {inHistory ? <ArrowLeft size={16} /> : <History size={16} />}
        {!inHistory && sessionCount > 0 && (
          <span className="aicw-header__count-dot">
            {sessionCount > 99 ? '99+' : sessionCount}
          </span>
        )}
      </button>

      <div className="aicw-header__brand">
        <span className="aicw-header__dot-icon" aria-hidden="true">
          <Sparkles size={13} />
        </span>
        <span className="aicw-header__title" title={title}>
          {title}
        </span>
      </div>

      <div className="aicw-header__actions">
        <button
          type="button"
          className="aicw-iconbtn"
          onClick={onNewChat}
          aria-label="Cuộc trò chuyện mới"
          title="Cuộc trò chuyện mới"
        >
          <Plus size={16} />
        </button>

        {onToggleExpand && (
          <button
            type="button"
            className="aicw-iconbtn d-none d-md-inline-flex"
            onClick={onToggleExpand}
            aria-label={expanded ? 'Thu gọn khung chat' : 'Mở rộng khung chat 2 cột'}
            title={expanded ? 'Thu nhỏ khung chat' : 'Mở rộng khung chat (hiện cột lịch sử)'}
          >
            {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
        )}

        <button
          type="button"
          className="aicw-iconbtn"
          onClick={onClose}
          aria-label="Đóng"
          title="Đóng"
        >
          <X size={16} />
        </button>
      </div>
    </header>
  )
}
