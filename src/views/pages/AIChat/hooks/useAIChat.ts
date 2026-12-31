import { useCallback, useEffect, useRef, useState } from 'react'
import { usePersistentState } from './Usepersistentstate'
import { getAIChatActiveConversationKey, getFallbackClientScope } from 'src/api/Aichat.config'
import { AIChatScope, ChatMessage, Conversation } from 'src/types/Aichat'
import { aiChatApi, DEFAULT_TITLE, toAIChatError } from 'src/api/Aichatapi'
import { authStorage } from 'src/services/authStorage'

const AICHAT_SYNC_EVENT = 'aichat:sessions-sync'

interface Options {
  /** Chỉ gọi API sau khi người dùng mở widget hoặc trang AI Workspace */
  enabled: boolean
  /** Gọi khi có câu trả lời mới (để báo chấm đỏ nếu widget đang đóng) */
  onAnswer?: () => void
}

const truncate = (text: string, max: number) => {
  const clean = text.replace(/\s+/g, ' ').trim()
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean
}

const stripMarkdownPreview = (text: string, max = 110) => {
  const clean = text
    .replace(/\*\*|__|`/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean
}

/**
 * Toàn bộ logic AI Chat dùng chung cho cả Widget nổi và trang Trợ lý AI toàn màn hình (/ai-assistant).
 */
export function useAIChat({ enabled, onAnswer }: Options) {
  const instanceIdRef = useRef(crypto.randomUUID())
  const [currentUserId, setCurrentUserId] = useState<string>(() => authStorage.getCurrentUserId())
  const activeConvKey = getAIChatActiveConversationKey(currentUserId)

  const [activeId, setActiveId] = usePersistentState<string | null>(activeConvKey, null)
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [scope, setScope] = useState<AIChatScope>(() => getFallbackClientScope())
  const [loadingList, setLoadingList] = useState(false)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const activeRef = useRef(activeId)
  activeRef.current = activeId
  const onAnswerRef = useRef(onAnswer)
  onAnswerRef.current = onAnswer
  const listLoadedRef = useRef(false)
  const msgReqSeqRef = useRef(0)
  // Hội thoại vừa tạo trong lúc gửi: không tải lại tin nhắn để khỏi mất tin đang hiển thị
  const skipLoadRef = useRef<string | null>(null)

  const broadcastSync = useCallback((nextActiveId?: string | null) => {
    window.dispatchEvent(
      new CustomEvent(AICHAT_SYNC_EVENT, {
        detail: {
          source: instanceIdRef.current,
          activeId: nextActiveId,
        },
      }),
    )
  }, [])

  useEffect(() => {
    const syncAuthIdentity = () => {
      const nextUserId = authStorage.getCurrentUserId()
      setCurrentUserId((prev) => {
        if (prev !== nextUserId) {
          listLoadedRef.current = false
          skipLoadRef.current = null
          setConversations([])
          setMessages([])
          setScope(getFallbackClientScope())
          setError(null)
        }
        return nextUserId
      })
    }

    const handleLogout = () => {
      listLoadedRef.current = false
      skipLoadRef.current = null
      setCurrentUserId('')
      setActiveId(null)
      setConversations([])
      setMessages([])
      setScope(getFallbackClientScope())
      setError(null)
    }

    window.addEventListener('auth:token-updated', syncAuthIdentity)
    window.addEventListener('auth:logout', handleLogout)
    return () => {
      window.removeEventListener('auth:token-updated', syncAuthIdentity)
      window.removeEventListener('auth:logout', handleLogout)
    }
  }, [setActiveId])

  const loadConversations = useCallback(async (silent = false) => {
    if (!silent && !listLoadedRef.current) {
      setLoadingList(true)
    }
    try {
      const [convList, serverScope] = await Promise.all([
        aiChatApi.getConversations(),
        aiChatApi.getScope().catch(() => getFallbackClientScope()),
      ])
      setConversations(convList)
      setScope(serverScope)
      listLoadedRef.current = true
    } catch (e) {
      if (!silent) setError(toAIChatError(e).message)
    } finally {
      setLoadingList(false)
    }
  }, [])

  useEffect(() => {
    if (enabled && !listLoadedRef.current) {
      void loadConversations(false)
    }
  }, [enabled, loadConversations])

  // Đồng bộ giữa Widget nổi và trang /ai-assistant khi 1 bên cập nhật session
  useEffect(() => {
    if (!enabled) return
    const handleSync = (event: Event) => {
      const detail = (event as CustomEvent<{ source?: string; activeId?: string | null }>).detail
      if (detail?.source === instanceIdRef.current) return
      void loadConversations(true)
      if (detail && 'activeId' in detail && detail.activeId !== undefined) {
        setActiveId(detail.activeId)
      }
    }
    window.addEventListener(AICHAT_SYNC_EVENT, handleSync)
    return () => window.removeEventListener(AICHAT_SYNC_EVENT, handleSync)
  }, [enabled, loadConversations, setActiveId])

  useEffect(() => {
    if (!enabled) return
    setError(null)
    if (!activeId) {
      setMessages([])
      setLoadingMessages(false)
      return
    }
    if (skipLoadRef.current === activeId) {
      skipLoadRef.current = null
      return
    }

    const reqSeq = ++msgReqSeqRef.current
    setLoadingMessages(true)
    aiChatApi
      .getMessages(activeId)
      .then((list) => {
        if (reqSeq !== msgReqSeqRef.current) return
        setMessages(list)
      })
      .catch((e) => {
        if (reqSeq !== msgReqSeqRef.current) return
        const err = toAIChatError(e)
        if (err.status === 404 || err.status === 403) {
          setActiveId(null)
          setMessages([])
        } else {
          setError(err.message)
        }
      })
      .finally(() => {
        if (reqSeq === msgReqSeqRef.current) {
          setLoadingMessages(false)
        }
      })
  }, [enabled, activeId, setActiveId])

  const selectConversation = useCallback(
    (id: string) => {
      setError(null)
      setActiveId(id)
    },
    [setActiveId],
  )

  const startNewChat = useCallback(() => {
    msgReqSeqRef.current += 1
    setActiveId(null)
    setMessages([])
    setLoadingMessages(false)
    setError(null)
    broadcastSync(null)
  }, [setActiveId, broadcastSync])

  const sendMessage = useCallback(
    async (text: string) => {
      const content = text.trim()
      if (!content || sending) return

      setError(null)
      const tempId = `tmp-${crypto.randomUUID()}`
      setMessages((prev) => [
        ...prev,
        {
          id: tempId,
          role: 'user',
          content,
          sources: [],
          createdAt: new Date().toISOString(),
          status: 'sending',
        },
      ])
      setSending(true)

      let convId = activeRef.current
      try {
        if (!convId) {
          const created = await aiChatApi.createConversation()
          convId = created.id
          skipLoadRef.current = created.id
          activeRef.current = created.id
          setConversations((prev) => [
            { ...created, messageCount: 0, lastMessagePreview: null, lastMessageRole: null },
            ...prev,
          ])
          setActiveId(created.id)
        }

        const result = await aiChatApi.sendMessage(convId, content)

        if (activeRef.current === convId) {
          setMessages((prev) => [
            ...prev.map((m) => (m.id === tempId ? { ...m, status: 'sent' as const } : m)),
            {
              id: result.messageId,
              role: 'assistant',
              content: result.answer,
              sources: result.sources,
              answerType: result.answerType,
              createdAt: result.createdAt,
              status: 'sent',
            },
          ])
        }

        const sentId = convId
        setConversations((prev) => {
          const current = prev.find((c) => c.id === sentId)
          if (!current) return prev
          const resolvedTitle =
            result.conversationTitle ||
            (current.title === DEFAULT_TITLE ? truncate(content, 60) : current.title)
          return [
            {
              ...current,
              title: resolvedTitle,
              lastMessageAt: result.createdAt,
              messageCount: (current.messageCount ?? 0) + 2,
              lastMessagePreview: stripMarkdownPreview(result.answer, 110),
              lastMessageRole: 'assistant',
            },
            ...prev.filter((c) => c.id !== sentId),
          ]
        })
        broadcastSync(sentId)
        onAnswerRef.current?.()
      } catch (e) {
        setMessages((prev) =>
          prev.map((m) => (m.id === tempId ? { ...m, status: 'failed' as const } : m)),
        )
        setError(toAIChatError(e).message)
      } finally {
        setSending(false)
      }
    },
    [sending, setActiveId, broadcastSync],
  )

  const retryMessage = useCallback(
    (messageId: string) => {
      const failed = messages.find((m) => m.id === messageId)
      if (!failed) return
      setMessages((prev) => prev.filter((m) => m.id !== messageId))
      void sendMessage(failed.content)
    },
    [messages, sendMessage],
  )

  const renameConversation = useCallback(
    async (id: string, nextTitle: string): Promise<boolean> => {
      const trimmed = nextTitle.trim()
      if (!trimmed) return false
      try {
        const updated = await aiChatApi.renameConversation(id, trimmed)
        setConversations((prev) =>
          prev.map((c) => (c.id === id ? { ...c, title: updated.title } : c)),
        )
        broadcastSync()
        return true
      } catch (e) {
        setError(toAIChatError(e).message)
        return false
      }
    },
    [broadcastSync],
  )

  const deleteConversation = useCallback(
    async (id: string) => {
      try {
        await aiChatApi.deleteConversation(id)
        setConversations((prev) => prev.filter((c) => c.id !== id))
        if (activeRef.current === id) {
          startNewChat()
        } else {
          broadcastSync()
        }
      } catch (e) {
        setError(toAIChatError(e).message)
      }
    },
    [startNewChat, broadcastSync],
  )

  const activeConversation = conversations.find((c) => c.id === activeId) ?? null
  const activeTitle = activeConversation?.title

  return {
    activeId,
    activeTitle,
    activeConversation,
    conversations,
    messages,
    scope,
    loadingList,
    loadingMessages,
    sending,
    error,
    dismissError: () => setError(null),
    refreshConversations: () => loadConversations(true),
    selectConversation,
    startNewChat,
    sendMessage,
    retryMessage,
    renameConversation,
    deleteConversation,
  }
}

export type AIChatController = ReturnType<typeof useAIChat>
