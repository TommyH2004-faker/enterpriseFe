import { useMemo, useState } from 'react'
import { CSpinner } from '@coreui/react'
import { Check, MessageSquare, Pencil, Search, Trash2, X } from 'lucide-react'
import { confirmToast } from 'src/utils/confirmToast'
import { Conversation } from 'src/types/Aichat'
import { formatSidebarTime } from './chatformat'

interface Props {
  conversations: Conversation[]
  activeId: string | null
  loading: boolean
  onSelect: (id: string) => void
  onRename?: (id: string, title: string) => Promise<boolean>
  onDelete: (id: string) => void
}

type GroupBucket = 'Hôm nay' | 'Hôm qua' | '7 ngày trước' | 'Cũ hơn'

function resolveDateGroup(iso?: string | null): GroupBucket {
  if (!iso) return 'Cũ hơn'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Cũ hơn'

  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const itemStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const diffDays = Math.floor((todayStart - itemStart) / 86_400_000)

  if (diffDays <= 0) return 'Hôm nay'
  if (diffDays === 1) return 'Hôm qua'
  if (diffDays <= 7) return '7 ngày trước'
  return 'Cũ hơn'
}

const BUCKET_ORDER: GroupBucket[] = ['Hôm nay', 'Hôm qua', '7 ngày trước', 'Cũ hơn']

export default function ChatConversationList({
  conversations,
  activeId,
  loading,
  onSelect,
  onRename,
  onDelete,
}: Props) {
  const [search, setSearch] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftTitle, setDraftTitle] = useState('')
  const [savingRename, setSavingRename] = useState(false)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return conversations
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        (c.lastMessagePreview && c.lastMessagePreview.toLowerCase().includes(q)),
    )
  }, [conversations, search])

  const grouped = useMemo(() => {
    const map = new Map<GroupBucket, Conversation[]>()
    for (const c of filtered) {
      const bucket = resolveDateGroup(c.lastMessageAt ?? c.createdAt)
      const list = map.get(bucket) ?? []
      list.push(c)
      map.set(bucket, list)
    }
    return BUCKET_ORDER.filter((b) => (map.get(b)?.length ?? 0) > 0).map((label) => ({
      label,
      items: map.get(label)!,
    }))
  }, [filtered])

  const startEdit = (c: Conversation) => {
    setEditingId(c.id)
    setDraftTitle(c.title)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setDraftTitle('')
  }

  const submitEdit = async (id: string) => {
    const trimmed = draftTitle.trim()
    if (!trimmed || !onRename) {
      cancelEdit()
      return
    }
    setSavingRename(true)
    const ok = await onRename(id, trimmed)
    setSavingRename(false)
    if (ok) cancelEdit()
  }

  const handleDelete = async (c: Conversation) => {
    const confirmed = await confirmToast({
      title: `Xóa phiên "${c.title}"?`,
      description: 'Toàn bộ câu hỏi và câu trả lời trong phiên này sẽ bị xóa khỏi lịch sử.',
      confirmText: 'Xóa phiên',
      cancelText: 'Hủy',
      variant: 'danger',
    })
    if (confirmed) {
      onDelete(c.id)
    }
  }

  if (loading && conversations.length === 0) {
    return (
      <div className="aicw-state">
        <CSpinner size="sm" /> <span className="ms-2">Đang tải lịch sử phiên…</span>
      </div>
    )
  }

  return (
    <div className="aicw-history-wrap">
      {conversations.length > 0 && (
        <div className="aicw-history-search">
          <Search size={14} className="aicw-history-search__icon" />
          <input
            type="text"
            className="aicw-history-search__input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm phiên hoặc nội dung…"
            aria-label="Tìm lịch sử hội thoại"
          />
          {search && (
            <button
              type="button"
              className="aicw-history-search__clear"
              onClick={() => setSearch('')}
              aria-label="Xóa từ khóa tìm kiếm"
            >
              <X size={13} />
            </button>
          )}
        </div>
      )}

      {conversations.length === 0 ? (
        <div className="aicw-state aicw-state--empty">
          <MessageSquare size={26} className="mb-2 opacity-50" />
          <div className="fw-semibold mb-1">Chưa có phiên trò chuyện nào</div>
          <div className="small">Đặt câu hỏi đầu tiên để hệ thống tự lưu lịch sử phiên.</div>
        </div>
      ) : grouped.length === 0 ? (
        <div className="aicw-state">Không tìm thấy phiên nào khớp với “{search}”.</div>
      ) : (
        <div className="aicw-history-groups">
          {grouped.map((group) => (
            <div key={group.label} className="aicw-history-group">
              <div className="aicw-history-group__label">{group.label}</div>
              <ul className="aicw-history">
                {group.items.map((c) => {
                  const isActive = c.id === activeId
                  const isEditing = editingId === c.id
                  const rolePrefix =
                    c.lastMessageRole === 'user'
                      ? 'Bạn: '
                      : c.lastMessageRole === 'assistant'
                        ? 'AI: '
                        : ''

                  return (
                    <li
                      key={c.id}
                      className={`aicw-history__item${isActive ? ' is-active' : ''}`}
                    >
                      {isEditing ? (
                        <div className="aicw-history__edit">
                          <input
                            type="text"
                            className="aicw-history__edit-input"
                            value={draftTitle}
                            maxLength={120}
                            autoFocus
                            disabled={savingRename}
                            onChange={(e) => setDraftTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                void submitEdit(c.id)
                              } else if (e.key === 'Escape') {
                                cancelEdit()
                              }
                            }}
                          />
                          <button
                            type="button"
                            className="aicw-iconbtn aicw-iconbtn--sm text-success"
                            disabled={savingRename}
                            onClick={() => void submitEdit(c.id)}
                            title="Lưu tên mới"
                          >
                            <Check size={14} />
                          </button>
                          <button
                            type="button"
                            className="aicw-iconbtn aicw-iconbtn--sm"
                            disabled={savingRename}
                            onClick={cancelEdit}
                            title="Hủy"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="aicw-history__select"
                            onClick={() => onSelect(c.id)}
                            aria-current={isActive ? 'true' : undefined}
                          >
                            <span className="aicw-history__title" title={c.title}>
                              {c.title}
                            </span>
                            {c.lastMessagePreview && (
                              <span className="aicw-history__preview">
                                {rolePrefix}
                                {c.lastMessagePreview}
                              </span>
                            )}
                            <span className="aicw-history__meta">
                              <span>{formatSidebarTime(c.lastMessageAt ?? c.createdAt)}</span>
                              {typeof c.messageCount === 'number' && c.messageCount > 0 && (
                                <span className="aicw-history__count">
                                  · {c.messageCount} tin nhắn
                                </span>
                              )}
                            </span>
                          </button>

                          <div className="aicw-history__actions">
                            {onRename && (
                              <button
                                type="button"
                                className="aicw-iconbtn aicw-iconbtn--sm"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  startEdit(c)
                                }}
                                aria-label={`Đổi tên phiên ${c.title}`}
                                title="Đổi tên phiên"
                              >
                                <Pencil size={13} />
                              </button>
                            )}
                            <button
                              type="button"
                              className="aicw-iconbtn aicw-iconbtn--sm aicw-history__delete"
                              onClick={(e) => {
                                e.stopPropagation()
                                void handleDelete(c)
                              }}
                              aria-label={`Xóa phiên ${c.title}`}
                              title="Xóa phiên"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
