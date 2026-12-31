import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import './components/Aichatwidget.css'
import { usePersistentState } from './hooks/Usepersistentstate'
import { aiChatConfig } from 'src/api/Aichat.config'

import { useAIChat } from './hooks/useAIChat'
import ChatPanel from './components/Chatpanel'
import ChatLauncher from './components/Chatlauncher'
import { ChatView } from 'src/types/Aichat'

/**
 * Widget AI Chat nổi ở góc phải dưới màn hình.
 * Gắn MỘT LẦN trong layout chính (sau khi đăng nhập) để giữ nguyên khi chuyển trang.
 * Tự động ẩn khi người dùng đang ở trang Trợ lý AI toàn màn hình (/ai-assistant).
 */
export default function AIChatPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const isOnFullWorkspace = location.pathname.startsWith('/ai-assistant')

  const [open, setOpen] = usePersistentState<boolean>(aiChatConfig.storageKeys.open, false)
  // Chỉ gọi API sau khi người dùng mở widget lần đầu
  const [hasOpened, setHasOpened] = useState(open)
  const [unread, setUnread] = useState(false)
  const [view, setView] = useState<ChatView>('chat')

  const openRef = useRef(open)
  openRef.current = open

  const chat = useAIChat({
    enabled: hasOpened && !isOnFullWorkspace,
    onAnswer: () => {
      if (!openRef.current) setUnread(true)
    },
  })

  const close = useCallback(() => setOpen(false), [setOpen])

  useEffect(() => {
    const handleLogout = () => {
      setOpen(false)
      setHasOpened(false)
      setUnread(false)
      setView('chat')
    }

    window.addEventListener('auth:logout', handleLogout)
    return () => window.removeEventListener('auth:logout', handleLogout)
  }, [setOpen])

  const toggle = () => {
    if (open) {
      setOpen(false)
      return
    }
    setOpen(true)
    setHasOpened(true)
    setUnread(false)
  }

  const handleExpandFullPage = () => {
    setOpen(false)
    const target = chat.activeId
      ? `/ai-assistant?c=${encodeURIComponent(chat.activeId)}`
      : '/ai-assistant'
    navigate(target)
  }

  // Trên màn hình nhỏ, khung chat phủ toàn màn hình nên cần đóng khi chuyển sang trang nguồn
  const handleNavigateSource = () => {
    if (window.matchMedia('(max-width: 575.98px)').matches) close()
  }

  if (isOnFullWorkspace) {
    return null
  }

  return (
    <>
      {hasOpened && (
        <ChatPanel
          chat={chat}
          open={open}
          view={view}
          onViewChange={setView}
          onExpandFullPage={handleExpandFullPage}
          onClose={close}
          onNavigateSource={handleNavigateSource}
        />
      )}
      <ChatLauncher open={open} unread={unread} busy={chat.sending} onClick={toggle} />
    </>
  )
}
