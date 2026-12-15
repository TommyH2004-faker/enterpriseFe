import React, { useState } from 'react'
import CIcon from '@coreui/icons-react'
import { cilActionUndo, cilPaperclip, cilPencil, cilSmile, cilTrash } from '@coreui/icons'
import { confirmToast } from 'src/utils/confirmToast'
import {
  ChatService,
  Message,
  MessageReactionType,
  MessageType,
  ReplyPreview,
} from 'src/services/chatService'

import AttachmentView from './AttachmentView'
import { formatTime, groupReactions, reactionOptions } from '../utils/utils'

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Tô sáng "@Tên" của những người được tag */
const renderContent = (content: string, names: string[]) => {
  const list = names.filter(Boolean).sort((a, b) => b.length - a.length)
  if (!list.length) return content
  const pattern = new RegExp(`(@(?:${list.map(escapeRegExp).join('|')}))`, 'g')
  return content
    .split(pattern)
    .map((part, i) =>
      i % 2 ? (
        <span key={i} className="msg-mention">
          {part}
        </span>
      ) : (
        part
      ),
    )
}

interface Props {
  message: Message
  isMine: boolean
  isFirstInGroup: boolean
  isLastInGroup: boolean
  showSender: boolean
  senderLabel: string
  avatarText: string
  currentUserId: string
  pickerOpen: boolean
  reacting: boolean
  service: ChatService
  nameOf: (userId: string) => string
  replyPreview: ReplyPreview | null
  onReply: () => void
  onEdit?: (content: string) => Promise<boolean>
  onDelete?: () => Promise<boolean>
  onJumpTo: (messageId: string) => void
  onTogglePicker: () => void
  onReact: (type: MessageReactionType) => void
}

const MessageItem: React.FC<Props> = ({
  message,
  isMine,
  isFirstInGroup,
  isLastInGroup,
  showSender,
  senderLabel,
  avatarText,
  currentUserId,
  pickerOpen,
  reacting,
  service,
  nameOf,
  replyPreview,
  onReply,
  onEdit,
  onDelete,
  onJumpTo,
  onTogglePicker,
  onReact,
}) => {
  const [editing, setEditing] = useState(false)
  const [editText, setEditText] = useState(message.content ?? '')
  const [savingEdit, setSavingEdit] = useState(false)

  const handleSaveEdit = async () => {
    if (!onEdit || !editText.trim()) return
    setSavingEdit(true)
    const ok = await onEdit(editText)
    setSavingEdit(false)
    if (ok) setEditing(false)
  }

  const handleConfirmDelete = async () => {
    if (!onDelete) return
    const confirmed = await confirmToast({
      title: 'Thu hồi tin nhắn?',
      description: 'Nội dung tin nhắn này sẽ bị xóa với mọi người trong cuộc trò chuyện.',
      confirmText: 'Thu hồi',
      cancelText: 'Hủy',
      variant: 'danger',
    })
    if (confirmed) {
      await onDelete()
    }
  }
  const groups = groupReactions(message, currentUserId)
  const myType = (message.reactions ?? []).find((r) => r.userId === currentUserId)?.reactionType
  const mentionNames = (message.mentions ?? []).map((m) => m.fullName ?? nameOf(m.userId))
  const attachments = message.isDeleted ? [] : message.attachments ?? []

  if (message.messageType === MessageType.System) {
    return (
      <div data-message-id={message.id} className="msg-system-row">
        <span className="msg-system-pill">{message.content}</span>
      </div>
    )
  }

  return (
    <article
      data-message-id={message.id}
      className={[
        'msg',
        isMine ? 'mine' : '',
        isFirstInGroup ? 'first' : '',
        isLastInGroup ? 'last' : '',
        groups.length ? 'has-reactions' : '',
      ].join(' ')}
    >
      {showSender && <span className="msg-sender">{senderLabel}</span>}

      {!isMine && (
        <span className={`msg-avatar ${isLastInGroup ? '' : 'ghost'}`}>
          {isLastInGroup ? avatarText : ''}
        </span>
      )}

      <div className="msg-line">
        <div
          className={`msg-bubble ${message.isDeleted ? 'deleted' : ''}`}
          title={`${formatTime(message.sentAt)}${message.editedAt ? ' · đã chỉnh sửa' : ''}`}
        >
          {!message.isDeleted && replyPreview && (
            <button
              type="button"
              className="msg-reply-quote"
              onClick={() => onJumpTo(replyPreview.id)}
            >
              <strong>
                {replyPreview.senderName ||
                  (replyPreview.senderId ? nameOf(replyPreview.senderId) : 'Tin nhắn gốc')}
              </strong>
              <span className="msg-reply-quote-text">
                {replyPreview.isDeleted ? (
                  'Tin nhắn đã bị thu hồi'
                ) : replyPreview.content ? (
                  replyPreview.content
                ) : (
                  <>
                    <CIcon icon={cilPaperclip} size="sm" className="me-1" />
                    Tệp đính kèm
                  </>
                )}
              </span>
            </button>
          )}

          {attachments.length > 0 && (
            <div className="msg-attachments">
              {attachments.map((a) => (
                <AttachmentView key={a.id} attachment={a} service={service} />
              ))}
            </div>
          )}

          {message.isDeleted ? (
            'Tin nhắn đã bị thu hồi'
          ) : editing ? (
            <div className="d-flex flex-column gap-2" style={{ minWidth: '220px' }}>
              <textarea
                className="form-control form-control-sm"
                rows={2}
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    void handleSaveEdit()
                  } else if (e.key === 'Escape') {
                    setEditing(false)
                    setEditText(message.content ?? '')
                  }
                }}
                autoFocus
              />
              <div className="d-flex justify-content-end gap-1">
                <button
                  type="button"
                  className="btn btn-sm btn-light border py-0 px-2"
                  disabled={savingEdit}
                  onClick={() => {
                    setEditing(false)
                    setEditText(message.content ?? '')
                  }}
                >
                  Hủy
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-primary py-0 px-2"
                  disabled={savingEdit || !editText.trim()}
                  onClick={() => void handleSaveEdit()}
                >
                  Lưu
                </button>
              </div>
            </div>
          ) : message.content ? (
            renderContent(message.content, mentionNames)
          ) : null}

          {groups.length > 0 && (
            <div className="msg-reactions">
              {groups.map((g) => (
                <button
                  key={g.type}
                  type="button"
                  className={`reaction-summary ${g.reactedByMe ? 'mine' : ''}`}
                  title={g.reactedByMe ? 'Bỏ cảm xúc' : 'Thả cảm xúc'}
                  onClick={() => onReact(g.type)}
                >
                  {g.emoji}
                  {g.count > 1 && <span>{g.count}</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        {!message.isDeleted && (
          <div className={`msg-actions ${pickerOpen ? 'open' : ''}`}>
            <button
              type="button"
              className="reaction-trigger-button"
              title="Thả cảm xúc"
              aria-label="Thả cảm xúc"
              onClick={onTogglePicker}
            >
              <CIcon icon={cilSmile} size="sm" />
            </button>
            <button
              type="button"
              className="reaction-trigger-button"
              title="Trả lời"
              aria-label="Trả lời"
              onClick={onReply}
            >
              <CIcon icon={cilActionUndo} size="sm" />
            </button>
            {isMine && message.content && onEdit && (
              <button
                type="button"
                className="reaction-trigger-button"
                title="Chỉnh sửa tin nhắn"
                aria-label="Chỉnh sửa tin nhắn"
                onClick={() => {
                  setEditText(message.content ?? '')
                  setEditing(true)
                }}
              >
                <CIcon icon={cilPencil} size="sm" />
              </button>
            )}
            {isMine && onDelete && (
              <button
                type="button"
                className="reaction-trigger-button text-danger"
                title="Thu hồi tin nhắn"
                aria-label="Thu hồi tin nhắn"
                onClick={() => void handleConfirmDelete()}
              >
                <CIcon icon={cilTrash} size="sm" />
              </button>
            )}

            {pickerOpen && (
              <div className="reaction-picker">
                {reactionOptions.map((r) => (
                  <button
                    key={r.type}
                    type="button"
                    className={`reaction-option ${myType === r.type ? 'selected' : ''}`}
                    title={r.label}
                    aria-label={r.label}
                    disabled={reacting}
                    onClick={() => onReact(r.type)}
                  >
                    {r.emoji}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {isLastInGroup && (
        <time className="msg-time">
          {formatTime(message.sentAt)}
          {message.editedAt ? ' · đã chỉnh sửa' : ''}
        </time>
      )}
    </article>
  )
}

export default MessageItem
