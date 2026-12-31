import type { KeyboardEvent } from 'react'
import { MessageSquarePlus } from 'lucide-react'
import { AIChatController } from '../hooks/useAIChat'
import { ChatView } from 'src/types/Aichat'
import { aiChatConfig } from 'src/api/Aichat.config'
import ChatHeader from './Chatheader'
import ChatConversationList from './Chatconversationlist'
import ChatMessageList from './Chatmessagelist'
import ChatError from './Chaterror'
import ChatInput from './Chatinput'

interface Props {
  chat: AIChatController
  open: boolean
  expanded?: boolean
  view: ChatView
  onViewChange: (view: ChatView) => void
  onToggleExpand?: () => void
  onClose: () => void
  onNavigateSource?: () => void
}

export default function ChatPanel({
  chat,
  open,
  expanded = false,
  view,
  onViewChange,
  onToggleExpand,
  onClose,
  onNavigateSource,
}: Props) {
  const inHistory = view === 'history'

  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Escape') onClose()
  }

  const handleToggleHistory = () => {
    if (!inHistory) {
      void chat.refreshConversations()
    }
    onViewChange(inHistory ? 'chat' : 'history')
  }

  const handleStartNew = () => {
    chat.startNewChat()
    onViewChange('chat')
  }

  return (
    <section
      className={`aicw-panel${open ? ' is-open' : ''}${expanded ? ' is-expanded' : ''}`}
      role="dialog"
      aria-label={aiChatConfig.title}
      onKeyDown={handleKeyDown}
    >
      <ChatHeader
        title={inHistory && !expanded ? 'Lịch sử phiên AI' : chat.activeTitle ?? aiChatConfig.title}
        view={view}
        expanded={expanded}
        sessionCount={chat.conversations.length}
        onToggleHistory={handleToggleHistory}
        onNewChat={handleStartNew}
        onToggleExpand={onToggleExpand}
        onClose={onClose}
      />

      <div className="aicw-main-row">
        {/* Cột lịch sử phiên cố định bên trái khi widget ở chế độ mở rộng (trên màn hình >= md) */}
        {expanded && (
          <aside className="aicw-side-history d-none d-md-flex" aria-label="Lịch sử phiên">
            <div className="aicw-side-history__top">
              <button
                type="button"
                className="aicw-side-history__new"
                onClick={handleStartNew}
              >
                <MessageSquarePlus size={15} />
                <span>Cuộc trò chuyện mới</span>
              </button>
            </div>
            <div className="aicw-side-history__scroll">
              <ChatConversationList
                conversations={chat.conversations}
                activeId={chat.activeId}
                loading={chat.loadingList}
                onSelect={(id) => {
                  chat.selectConversation(id)
                  onViewChange('chat')
                }}
                onRename={chat.renameConversation}
                onDelete={chat.deleteConversation}
              />
            </div>
          </aside>
        )}

        {/* Chế độ lịch sử đơn cột (khi thu gọn hoặc trên màn hình nhỏ) */}
        {inHistory && (
          <div className={`aicw-body${expanded ? ' d-md-none' : ''}`}>
            <ChatConversationList
              conversations={chat.conversations}
              activeId={chat.activeId}
              loading={chat.loadingList}
              onSelect={(id) => {
                chat.selectConversation(id)
                onViewChange('chat')
              }}
              onRename={chat.renameConversation}
              onDelete={chat.deleteConversation}
            />
          </div>
        )}

        <div
          className={
            inHistory && !expanded
              ? 'd-none'
              : inHistory && expanded
                ? 'd-none d-md-flex aicw-chat-area'
                : 'aicw-chat-area'
          }
        >
          <ChatMessageList
            messages={chat.messages}
            scope={chat.scope}
            loading={chat.loadingMessages}
            sending={chat.sending}
            onRetry={chat.retryMessage}
            onPickSuggestion={chat.sendMessage}
            onNavigateSource={onNavigateSource}
          />
          {chat.error && <ChatError message={chat.error} onDismiss={chat.dismissError} />}
          <ChatInput
            active={open && (!inHistory || expanded)}
            disabled={chat.sending || chat.loadingMessages}
            onSend={chat.sendMessage}
          />
        </div>
      </div>
    </section>
  )
}
