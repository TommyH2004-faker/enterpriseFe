import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Check,
  MessageSquarePlus,
  PanelLeft,
  Pencil,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import './components/Aichatwidget.css'
import { useAIChat } from './hooks/useAIChat'
import ChatConversationList from './components/Chatconversationlist'
import ChatMessageList from './components/Chatmessagelist'
import ChatError from './components/Chaterror'
import ChatInput from './components/Chatinput'

export default function AIChatWorkspacePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [editingHeaderTitle, setEditingHeaderTitle] = useState(false)
  const [headerTitleDraft, setHeaderTitleDraft] = useState('')

  const chat = useAIChat({ enabled: true })

  // Hỗ trợ mở trực tiếp một phiên từ URL (?c=<conversationId>)
  useEffect(() => {
    const convFromUrl = searchParams.get('c')?.trim()
    if (convFromUrl && convFromUrl !== chat.activeId) {
      chat.selectConversation(convFromUrl)
    }
  }, [searchParams, chat.activeId, chat.selectConversation])

  const handleSelectSession = (id: string) => {
    chat.selectConversation(id)
    setEditingHeaderTitle(false)
    setSidebarOpen(false)
    setSearchParams({ c: id }, { replace: true })
  }

  const handleNewSession = () => {
    chat.startNewChat()
    setEditingHeaderTitle(false)
    setSidebarOpen(false)
    setSearchParams({}, { replace: true })
  }

  const startHeaderRename = () => {
    if (!chat.activeId) return
    setHeaderTitleDraft(chat.activeTitle || '')
    setEditingHeaderTitle(true)
  }

  const submitHeaderRename = async () => {
    if (!chat.activeId) {
      setEditingHeaderTitle(false)
      return
    }
    const ok = await chat.renameConversation(chat.activeId, headerTitleDraft)
    if (ok) setEditingHeaderTitle(false)
  }

  const messageCount = chat.messages.length

  return (
    <div className="aiws-shell">
      {/* Backdrop mobile cho sidebar drawer */}
      {sidebarOpen && (
        <div
          className="aiws-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Cột trái: Sidebar danh sách các phiên (Sessions) */}
      <aside className={`aiws-sidebar${sidebarOpen ? ' is-open' : ''}`} aria-label="Danh sách phiên AI">
        <div className="aiws-sidebar__top">
          <div className="aiws-sidebar__brand">
            <span className="aiws-brand-badge">
              <Sparkles size={15} />
            </span>
            <div className="min-w-0">
              <div className="aiws-brand-title">Trợ lý AI</div>
              <div className="aiws-brand-sub">{chat.conversations.length} phiên đã lưu</div>
            </div>
          </div>

          <button
            type="button"
            className="aicw-iconbtn d-lg-none"
            onClick={() => setSidebarOpen(false)}
            aria-label="Đóng danh sách phiên"
          >
            <X size={17} />
          </button>
        </div>

        <div className="aiws-sidebar__cta">
          <button
            type="button"
            className="aiws-new-btn"
            onClick={handleNewSession}
          >
            <MessageSquarePlus size={16} />
            <span>Cuộc trò chuyện mới</span>
          </button>
        </div>

        <div className="aiws-sidebar__list">
          <ChatConversationList
            conversations={chat.conversations}
            activeId={chat.activeId}
            loading={chat.loadingList}
            onSelect={handleSelectSession}
            onRename={chat.renameConversation}
            onDelete={chat.deleteConversation}
          />
        </div>

        <div className="aiws-sidebar__footer">
          <div className="aiws-scope-pill" title={chat.scope.scopeSummary}>
            <ShieldCheck size={14} className="flex-shrink-0 text-primary" />
            <div className="min-w-0">
              <div className="aiws-scope-pill__role">{chat.scope.roleLabel}</div>
              <div className="aiws-scope-pill__sub">Zero-Trust · Chỉ truy vấn trong quyền</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Cột phải: Nội dung câu hỏi & kết quả của phiên đang chọn */}
      <main className="aiws-main">
        <header className="aiws-topbar">
          <div className="aiws-topbar__left">
            <button
              type="button"
              className="aicw-iconbtn d-lg-none"
              onClick={() => setSidebarOpen(true)}
              aria-label="Mở danh sách phiên"
              title="Danh sách phiên hội thoại"
            >
              <PanelLeft size={18} />
            </button>

            {editingHeaderTitle && chat.activeId ? (
              <div className="aiws-topbar__rename">
                <input
                  type="text"
                  className="aicw-history__edit-input"
                  value={headerTitleDraft}
                  maxLength={120}
                  autoFocus
                  onChange={(e) => setHeaderTitleDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      void submitHeaderRename()
                    } else if (e.key === 'Escape') {
                      setEditingHeaderTitle(false)
                    }
                  }}
                />
                <button
                  type="button"
                  className="aicw-iconbtn text-success"
                  onClick={() => void submitHeaderRename()}
                  title="Lưu tiêu đề"
                >
                  <Check size={15} />
                </button>
                <button
                  type="button"
                  className="aicw-iconbtn"
                  onClick={() => setEditingHeaderTitle(false)}
                  title="Hủy"
                >
                  <X size={15} />
                </button>
              </div>
            ) : (
              <div className="aiws-topbar__title-group">
                <h1 className="aiws-topbar__title" title={chat.activeTitle || 'Cuộc trò chuyện mới'}>
                  {chat.activeTitle || 'Cuộc trò chuyện mới'}
                </h1>
                {chat.activeId && (
                  <button
                    type="button"
                    className="aicw-iconbtn aicw-iconbtn--sm"
                    onClick={startHeaderRename}
                    title="Đổi tên phiên này"
                    aria-label="Đổi tên phiên"
                  >
                    <Pencil size={13} />
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="aiws-topbar__right">
            {chat.activeId && messageCount > 0 && (
              <span className="aiws-msg-pill">{messageCount} tin nhắn</span>
            )}
            <button
              type="button"
              className="aiws-topbar__new-btn"
              onClick={handleNewSession}
              title="Bắt đầu phiên trò chuyện mới"
            >
              <MessageSquarePlus size={15} />
              <span className="d-none d-sm-inline">Phiên mới</span>
            </button>
          </div>
        </header>

        <div className="aiws-thread">
          <div className="aiws-thread__inner">
            <ChatMessageList
              messages={chat.messages}
              scope={chat.scope}
              loading={chat.loadingMessages}
              sending={chat.sending}
              onRetry={chat.retryMessage}
              onPickSuggestion={chat.sendMessage}
            />
          </div>
        </div>

        <div className="aiws-composer">
          <div className="aiws-composer__inner">
            {chat.error && <ChatError message={chat.error} onDismiss={chat.dismissError} />}
            <ChatInput
              active
              disabled={chat.sending || chat.loadingMessages}
              onSend={chat.sendMessage}
            />
          </div>
        </div>
      </main>
    </div>
  )
}
