import { useState } from 'react'
import { AlertTriangle, Bot, Check, Copy, Database, Lock, RotateCcw, User } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

import ChatSourceList from './Chatsourcelist'
import { formatMessageTime } from './chatformat'
import { ChatMessage } from 'src/types/Aichat'

interface Props {
  message: ChatMessage
  onRetry?: (messageId: string) => void
  onNavigateSource?: () => void
}

export default function ChatMessageItem({
  message,
  onRetry,
  onNavigateSource,
}: Props) {
  const [copied, setCopied] = useState(false)
  const isUser = message.role === 'user'
  const failed = message.status === 'failed'
  const answerType = (message.answerType || '').toLowerCase()
  const isRestricted = answerType === 'restricted'
  const isOutOfScope = answerType === 'out_of_scope'
  const isDataBacked = answerType === 'sql' || answerType === 'hybrid' || answerType === 'vector'

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* ignore */
    }
  }

  return (
    <div className={`aicw-msg aicw-msg--${message.role}`}>
      <div className="aicw-msg__avatar" aria-hidden="true">
        {isUser ? <User size={14} /> : <Bot size={15} />}
      </div>

      <div className="aicw-msg__body">
        {!isUser && (isRestricted || isOutOfScope || isDataBacked) && (
          <div className="mb-1">
            {isRestricted && (
              <span className="aicw-msg__badge aicw-msg__badge--warning">
                <Lock size={11} /> Giới hạn theo phân quyền vai trò
              </span>
            )}
            {isOutOfScope && (
              <span className="aicw-msg__badge aicw-msg__badge--muted">
                <AlertTriangle size={11} /> Ngoài phạm vi nghiệp vụ
              </span>
            )}
            {isDataBacked && (
              <span className="aicw-msg__badge aicw-msg__badge--data">
                <Database size={11} /> Dữ liệu theo quyền tài khoản
              </span>
            )}
          </div>
        )}

        <div
          className={`aicw-msg__bubble${failed ? ' is-failed' : ''}${
            isRestricted ? ' is-restricted' : ''
          }`}
        >
          {isUser ? (
            <p className="aicw-msg__text">{message.content}</p>
          ) : (
            <div className="aicw-md">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  a: ({ node: _node, ...props }) => (
                    <a
                      {...props}
                      target="_blank"
                      rel="noreferrer noopener"
                    />
                  ),
                  table: ({ node: _node, ...props }) => (
                    <div className="aicw-md__table">
                      <table {...props} />
                    </div>
                  ),
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {!isUser && (
          <ChatSourceList
            sources={message.sources}
            onNavigate={onNavigateSource}
          />
        )}

        <div className="aicw-msg__meta">
          {message.status === 'sending' && <span>Đang gửi…</span>}

          {failed && (
            <>
              <span className="aicw-msg__failed">Chưa gửi được</span>

              {onRetry && (
                <button
                  type="button"
                  className="aicw-msg__retry d-inline-flex align-items-center gap-1"
                  onClick={() => onRetry(message.id)}
                >
                  <RotateCcw size={12} />
                  Gửi lại
                </button>
              )}
            </>
          )}

          {!failed && message.status !== 'sending' && (
            <>
              <span>{formatMessageTime(message.createdAt)}</span>
              {!isUser && message.content && (
                <button
                  type="button"
                  className="aicw-msg__copy"
                  onClick={() => void handleCopy()}
                  title="Sao chép câu trả lời"
                >
                  {copied ? <Check size={12} /> : <Copy size={12} />}
                  <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
