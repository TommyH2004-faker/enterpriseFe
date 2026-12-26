import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ChatService,
  Message,
  MessageReactionType,
  MessageType,
  ReplyPreview,
} from 'src/services/chatService'

import MessageItem from './MessageItem'
import { initialOf } from '../utils/utils'

interface Props {
  messages: Message[]
  currentUserId: string
  avatarText: string
  isGroup: boolean
  reactingId: string | null
  service: ChatService
  nameOf: (userId: string) => string
  onReact: (message: Message, type: MessageReactionType) => void
  onReply: (message: Message) => void
  onEdit?: (messageId: string, content: string) => Promise<boolean>
  onDelete?: (messageId: string) => Promise<boolean>
}

const dayKey = (value: string) => {
  const d = new Date(value)
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

/** "Hôm nay" / "Hôm qua" / dd/MM/yyyy */
const dayLabel = (value: string) => {
  const d = new Date(value)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (dayKey(value) === dayKey(today.toISOString())) return 'Hôm nay'
  if (dayKey(value) === dayKey(yesterday.toISOString())) return 'Hôm qua'
  return d.toLocaleDateString('vi-VN')
}

const MessageList: React.FC<Props> = ({
  messages,
  currentUserId,
  avatarText,
  isGroup,
  reactingId,
  service,
  nameOf,
  onReact,
  onReply,
  onEdit,
  onDelete,
}) => {
  const streamRef = useRef<HTMLElement>(null)
  const prevCountRef = useRef(0)
  const [pickerId, setPickerId] = useState<string | null>(null)
  const byId = useMemo(() => new Map(messages.map((m) => [m.id, m])), [messages])

  // Chỉ tự cuộn xuống đáy khi mới mở hội thoại hoặc người dùng đang ở gần đáy (không giật cuộn khi đang đọc tin cũ)
  useEffect(() => {
    const el = streamRef.current
    if (!el) return
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    const isInitialLoad = prevCountRef.current === 0 && messages.length > 0
    if (isInitialLoad || distanceFromBottom <= 140) {
      el.scrollTo({ top: el.scrollHeight, behavior: isInitialLoad ? 'auto' : 'smooth' })
    }
    prevCountRef.current = messages.length
  }, [messages.length])

  useEffect(() => {
    if (!pickerId) return
    const close = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('.msg-actions')) setPickerId(null)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [pickerId])

  const previewFor = (m: Message): ReplyPreview | null => {
    if (m.replyTo) return m.replyTo
    if (!m.replyToMessageId) return null
    const original = byId.get(m.replyToMessageId)
    return original
      ? {
          id: original.id,
          senderId: original.senderId,
          senderName: original.senderName,
          content: original.content,
          isDeleted: original.isDeleted,
        }
      : { id: m.replyToMessageId, senderId: '', content: null, isDeleted: false }
  }

  const jumpTo = (id: string) => {
    const stream = streamRef.current
    const el = stream?.querySelector<HTMLElement>(`[data-message-id="${id}"]`)
    if (!stream || !el) return
    stream.scrollTo({
      top: el.offsetTop - stream.clientHeight / 2 + el.clientHeight / 2,
      behavior: 'smooth',
    })
    el.classList.add('flash')
    window.setTimeout(() => el.classList.remove('flash'), 1500)
  }

  return (
    <section className="message-stream" ref={streamRef}>
      {messages.map((m, i) => {
        const prev = messages[i - 1]
        const next = messages[i + 1]
        const isMine = m.senderId === currentUserId
        const isFirst =
          !prev ||
          dayKey(prev.sentAt) !== dayKey(m.sentAt) ||
          prev.messageType === MessageType.System ||
          prev.senderId !== m.senderId
        const isLast =
          !next ||
          next.messageType === MessageType.System ||
          next.senderId !== m.senderId
        const senderLabel = m.senderName || nameOf(m.senderId)

        const newDay = !prev || dayKey(prev.sentAt) !== dayKey(m.sentAt)

        return (
          <React.Fragment key={m.id}>
          {newDay && <div className="msg-date-divider">{dayLabel(m.sentAt)}</div>}
          <MessageItem
            message={m}
            isMine={isMine}
            isFirstInGroup={isFirst}
            isLastInGroup={isLast}
            showSender={isGroup && !isMine && isFirst}
            senderLabel={senderLabel}
            avatarText={isGroup ? initialOf(senderLabel) : avatarText}
            currentUserId={currentUserId}
            pickerOpen={pickerId === m.id}
            reacting={reactingId === m.id}
            service={service}
            nameOf={nameOf}
            replyPreview={previewFor(m)}
            onReply={() => onReply(m)}
            onEdit={onEdit ? (content) => onEdit(m.id, content) : undefined}
            onDelete={onDelete ? () => onDelete(m.id) : undefined}
            onJumpTo={jumpTo}
            onTogglePicker={() => setPickerId((c) => (c === m.id ? null : m.id))}
            onReact={(type) => {
              setPickerId(null)
              onReact(m, type)
            }}
          />
          </React.Fragment>
        )
      })}
    </section>
  )
}

export default MessageList