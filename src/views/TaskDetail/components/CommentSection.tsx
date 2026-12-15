import React, { useMemo, useRef, useState } from 'react'
import { CButton, CFormTextarea } from '@coreui/react'
import { ProjectMemberResponse } from 'src/services/projectService'
import { TaskCommentResponse } from 'src/types/TaskDetailType/comment'
import { authStorage } from 'src/services/authStorage'
import { confirmToast } from 'src/utils/confirmToast'

interface CommentSectionProps {
  comments: TaskCommentResponse[]
  projectMembers?: ProjectMemberResponse[]
  saving: boolean
  readOnly?: boolean
  onCreate: (content: string, parentCommentId?: string, mentionedEmployeeIds?: string[]) => void
  onUpdate: (id: string, content: string) => void
  onDelete: (id: string) => void
}

interface MentionCandidate {
  id: string
  name: string
  email: string
}

const getCurrentUserIds = (): Set<string> => {
  const ids = new Set<string>()
  const currentId = authStorage.getCurrentUserId()
  if (currentId) ids.add(currentId.toLowerCase())

  const token = authStorage.getAccessToken()
  if (!token) return ids

  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    const candidates = [
      payload.sub,
      payload.nameid,
      payload.userId,
      payload.user_id,
      payload.employeeId,
      payload.employee_id,
      payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'],
    ]
    for (const value of candidates) {
      if (typeof value === 'string' && value.length > 0) {
        ids.add(value.toLowerCase())
      }
    }
  } catch {
    // ignore malformed token payload
  }
  return ids
}

const normalizeVietnamese = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Kiểm tra xem tên thành viên được nhắc (@Tên) còn thực sự xuất hiện trong nội dung cuối cùng hay không.
 */
const extractFinalMentionIds = (
  finalContent: string,
  candidates: MentionCandidate[],
): string[] => {
  if (!finalContent || candidates.length === 0) return []
  const matchedIds = new Set<string>()

  // Sắp xếp tên dài trước để tránh khớp nhầm tiền tố tên ngắn
  const sorted = [...candidates].sort((a, b) => b.name.length - a.name.length)
  let remainingText = finalContent

  for (const candidate of sorted) {
    if (!candidate.name) continue
    const pattern = new RegExp(
      `(^|[\\s(])@${escapeRegExp(candidate.name)}(?=$|[\\s.,!?;:)\\]])`,
      'gi',
    )
    if (pattern.test(remainingText)) {
      matchedIds.add(candidate.id)
      // Thay thế phần đã khớp bằng khoảng trắng để không khớp chồng vào tên con ngắn hơn
      remainingText = remainingText.replace(pattern, '$1 ')
    }
  }

  return Array.from(matchedIds)
}

interface MentionTextareaProps {
  value: string
  onChange: (nextValue: string) => void
  candidates: MentionCandidate[]
  placeholder: string
  rows?: number
  className?: string
}

const MentionTextarea: React.FC<MentionTextareaProps> = ({
  value,
  onChange,
  candidates,
  placeholder,
  rows = 2,
  className,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const composingRef = useRef(false)
  const [mentionState, setMentionState] = useState<{
    open: boolean
    query: string
    triggerStart: number
    cursorPos: number
  }>({
    open: false,
    query: '',
    triggerStart: -1,
    cursorPos: 0,
  })
  const [activeIndex, setActiveIndex] = useState(0)

  const filteredCandidates = useMemo(() => {
    if (!mentionState.open || candidates.length === 0) return []
    const q = normalizeVietnamese(mentionState.query.trim())
    if (!q) return candidates.slice(0, 8)

    return candidates
      .filter((member) => {
        const normName = normalizeVietnamese(member.name)
        const normEmail = normalizeVietnamese(member.email)
        return normName.includes(q) || normEmail.includes(q)
      })
      .slice(0, 8)
  }, [candidates, mentionState.open, mentionState.query])

  const detectMentionTrigger = (text: string, caret: number) => {
    if (candidates.length === 0) {
      setMentionState((prev) => (prev.open ? { ...prev, open: false } : prev))
      return
    }

    const beforeCaret = text.slice(0, caret)
    const match = /(^|[\s(])@([^@\n]{0,40})$/.exec(beforeCaret)
    if (!match) {
      setMentionState((prev) => (prev.open ? { ...prev, open: false } : prev))
      return
    }

    const rawQuery = match[2]
    // Nếu người dùng đã gõ khoảng trắng mà không còn khớp bất kỳ thành viên nào thì đóng gợi ý
    if (rawQuery.includes(' ')) {
      const q = normalizeVietnamese(rawQuery.trim())
      const hasAnyMatch = candidates.some(
        (m) => normalizeVietnamese(m.name).includes(q) || normalizeVietnamese(m.email).includes(q),
      )
      if (!hasAnyMatch) {
        setMentionState((prev) => (prev.open ? { ...prev, open: false } : prev))
        return
      }
    }

    const atIndex = match.index + match[1].length
    setMentionState({
      open: true,
      query: rawQuery,
      triggerStart: atIndex,
      cursorPos: caret,
    })
    setActiveIndex(0)
  }

  const applyMentionSelection = (candidate: MentionCandidate) => {
    if (mentionState.triggerStart < 0) return
    const before = value.slice(0, mentionState.triggerStart)
    const after = value.slice(mentionState.cursorPos)
    const inserted = `@${candidate.name} `
    const nextValue = `${before}${inserted}${after}`
    const nextCaret = before.length + inserted.length

    onChange(nextValue)
    setMentionState({ open: false, query: '', triggerStart: -1, cursorPos: nextCaret })

    window.requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus()
        textareaRef.current.setSelectionRange(nextCaret, nextCaret)
      }
    })
  }

  const showDropdown = mentionState.open && filteredCandidates.length > 0

  return (
    <div className="position-relative">
      <CFormTextarea
        ref={textareaRef}
        rows={rows}
        className={className}
        placeholder={placeholder}
        value={value}
        onCompositionStart={() => {
          composingRef.current = true
        }}
        onCompositionEnd={(e) => {
          composingRef.current = false
          const target = e.currentTarget
          detectMentionTrigger(target.value, target.selectionStart ?? target.value.length)
        }}
        onChange={(e) => {
          const nextText = e.target.value
          const caret = e.target.selectionStart ?? nextText.length
          onChange(nextText)
          detectMentionTrigger(nextText, caret)
        }}
        onClick={(e) => {
          const target = e.currentTarget
          detectMentionTrigger(target.value, target.selectionStart ?? target.value.length)
        }}
        onBlur={() => {
          window.setTimeout(() => {
            setMentionState((prev) => (prev.open ? { ...prev, open: false } : prev))
          }, 150)
        }}
        onKeyDown={(e) => {
          const isComposing = Boolean(
            e.nativeEvent.isComposing || composingRef.current || e.keyCode === 229,
          )
          if (isComposing || !showDropdown) return

          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setActiveIndex((idx) => (idx + 1) % filteredCandidates.length)
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setActiveIndex(
              (idx) => (idx - 1 + filteredCandidates.length) % filteredCandidates.length,
            )
          } else if (e.key === 'Enter' || e.key === 'Tab') {
            e.preventDefault()
            const chosen = filteredCandidates[activeIndex] ?? filteredCandidates[0]
            if (chosen) {
              applyMentionSelection(chosen)
            }
          } else if (e.key === 'Escape') {
            e.preventDefault()
            e.stopPropagation()
            setMentionState((prev) => ({ ...prev, open: false }))
          }
        }}
      />

      {showDropdown && (
        <div
          className="position-absolute start-0 bg-body border rounded-3 shadow-sm py-1 mt-1 w-100"
          style={{ zIndex: 1060, maxHeight: 210, overflowY: 'auto' }}
          role="listbox"
        >
          {filteredCandidates.map((member, index) => {
            const isActive = index === activeIndex
            return (
              <button
                key={member.id}
                type="button"
                role="option"
                aria-selected={isActive}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(e) => {
                  e.preventDefault()
                  applyMentionSelection(member)
                }}
                className={`w-100 text-start border-0 px-3 py-2 d-flex align-items-center justify-content-between small ${
                  isActive ? 'bg-primary bg-opacity-10 text-primary fw-semibold' : 'bg-transparent text-body'
                }`}
              >
                <span className="text-truncate">{member.name}</span>
                {member.email && (
                  <span className="text-body-secondary ms-2 text-truncate" style={{ fontSize: '11px' }}>
                    {member.email}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export const CommentSection: React.FC<CommentSectionProps> = ({
  comments,
  projectMembers = [],
  saving,
  readOnly = false,
  onCreate,
  onUpdate,
  onDelete,
}) => {
  const [content, setContent] = useState('')
  const [replyingTo, setReplyingTo] = useState<string | null>(null)
  const [replyContent, setReplyContent] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingContent, setEditingContent] = useState('')
  const currentUserIds = useMemo(getCurrentUserIds, [])

  const currentUserInitials = useMemo(() => {
    const matchedMember = projectMembers.find((m) =>
      [m.id, m.employeeId, (m as any).userId]
        .filter(Boolean)
        .some((id) => currentUserIds.has(String(id).toLowerCase())),
    )
    let rawName = matchedMember?.name || (matchedMember as any)?.fullName || ''
    if (!rawName) {
      const token = authStorage.getAccessToken()
      if (token) {
        try {
          const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
          rawName =
            payload.fullName ||
            payload.name ||
            payload.unique_name ||
            payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] ||
            payload.email ||
            ''
        } catch {
          // ignore malformed token
        }
      }
    }
    const clean = String(rawName).trim()
    if (!clean) return 'Tôi'
    const parts = clean.split(/\s+/).filter(Boolean)
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    }
    return clean.slice(0, 2).toUpperCase()
  }, [projectMembers, currentUserIds])

  const canManage = (comment: TaskCommentResponse) =>
    currentUserIds.has(comment.employeeId.toLowerCase())

  // Danh sách thành viên dự án đang active để gợi ý @mention (loại trừ chính người dùng hiện tại)
  const mentionCandidates = useMemo<MentionCandidate[]>(() => {
    const map = new Map<string, MentionCandidate>()

    for (const raw of projectMembers) {
      const m = raw as any
      if (m.isActive === false) continue

      const allMemberIds = [m.id, m.userId, m.employeeId]
        .filter((v): v is string => typeof v === 'string' && v.length > 0)
        .map((v) => v.toLowerCase())

      if (allMemberIds.some((id) => currentUserIds.has(id))) {
        continue
      }

      const canonicalId: string = m.employeeId || m.id || m.userId || ''
      const displayName: string = (m.name || m.fullName || m.email || '').trim()
      if (!canonicalId || !displayName) continue

      const key = canonicalId.toLowerCase()
      if (!map.has(key)) {
        map.set(key, {
          id: canonicalId,
          name: displayName,
          email: (m.email || '').trim(),
        })
      }
    }

    return Array.from(map.values())
  }, [currentUserIds, projectMembers])

  // Tập tên thành viên để làm nổi bật @Tên trong các bình luận đã đăng
  const highlightMentionRegex = useMemo(() => {
    const names = new Set<string>()
    for (const m of projectMembers) {
      const displayName = ((m as any).name || (m as any).fullName || '').trim()
      if (displayName) names.add(displayName)
    }
    for (const c of comments) {
      const author = (c.employeeName || '').trim()
      if (author) names.add(author)
    }

    const sortedNames = Array.from(names).sort((a, b) => b.length - a.length)
    if (sortedNames.length === 0) return null

    const alternation = sortedNames.map(escapeRegExp).join('|')
    return new RegExp(`(@(?:${alternation}))(?=$|[\\s.,!?;:)\\]])`, 'gi')
  }, [comments, projectMembers])

  const renderFormattedContent = (text: string) => {
    if (!text || !highlightMentionRegex) return text
    const parts = text.split(highlightMentionRegex)
    if (parts.length <= 1) return text

    return parts.map((part, idx) => {
      if (part.startsWith('@') && idx % 2 === 1) {
        return (
          <span
            key={idx}
            className="text-primary fw-semibold bg-primary bg-opacity-10 px-1 rounded"
          >
            {part}
          </span>
        )
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>
    })
  }

  const handleSubmitMainComment = () => {
    const trimmed = content.trim()
    if (!trimmed) return
    const mentionedIds = extractFinalMentionIds(trimmed, mentionCandidates)
    onCreate(trimmed, undefined, mentionedIds)
    setContent('')
  }

  const handleSubmitReply = (parentId: string) => {
    const trimmed = replyContent.trim()
    if (!trimmed) return
    const mentionedIds = extractFinalMentionIds(trimmed, mentionCandidates)
    onCreate(trimmed, parentId, mentionedIds)
    setReplyContent('')
    setReplyingTo(null)
  }

  const parentIdOf = (comment: TaskCommentResponse) => comment.parentCommentId || null
  const roots = comments.filter((comment) => !parentIdOf(comment))
  const repliesByParentId = useMemo(() => {
    const grouped = new Map<string, TaskCommentResponse[]>()

    comments.forEach((comment) => {
      const parentId = parentIdOf(comment)
      if (!parentId) return

      const key = parentId.toLowerCase()
      const replies = grouped.get(key) ?? []
      replies.push(comment)
      grouped.set(key, replies)
    })

    return grouped
  }, [comments])

  const renderComment = (comment: TaskCommentResponse, depth = 0, parent?: TaskCommentResponse) => (
    <div
      key={comment.id}
      className={`d-flex gap-3 ${depth > 0 ? 'mt-3' : ''}`}
      style={depth > 0 ? { marginLeft: `${Math.min(depth, 4) * 24}px` } : undefined}
    >
      <div
        className="rounded-circle bg-secondary text-white d-flex align-items-center justify-content-center fw-bold"
        style={{ width: 36, height: 36, flexShrink: 0 }}
      >
        {comment.employeeName?.trim().charAt(0).toUpperCase() || '?'}
      </div>

      <div className="flex-grow-1 min-w-0">
        <div className="d-flex gap-2 align-items-baseline mb-1">
          <span className="fw-bold fs-6">{comment.employeeName}</span>
          <span className="small text-body-secondary">
            {new Date(comment.createdAt).toLocaleString('vi-VN')}
            {comment.isEdited && ' (đã sửa)'}
          </span>
        </div>

        {depth > 0 && parent && (
          <div className="border-start border-3 border-primary-subtle bg-light-subtle rounded-end px-3 py-2 mb-2 small">
            <div className="fw-semibold text-body-secondary">
              Đang trả lời {parent.employeeName || 'bình luận'}
            </div>
            <div className="text-body-secondary text-truncate">{parent.content}</div>
          </div>
        )}

        {editingId === comment.id ? (
          <div className="mt-2">
            <CFormTextarea
              rows={2}
              value={editingContent}
              onChange={(e) => setEditingContent(e.target.value)}
            />
            <div className="d-flex gap-2 mt-2">
              <CButton
                size="sm"
                color="primary"
                disabled={saving || !editingContent.trim()}
                onClick={() => {
                  onUpdate(comment.id, editingContent.trim())
                  setEditingId(null)
                }}
              >
                Lưu
              </CButton>
              <CButton size="sm" color="secondary" variant="ghost" onClick={() => setEditingId(null)}>
                Hủy
              </CButton>
            </div>
          </div>
        ) : (
          <>
            <div className="p-3 bg-light rounded-3 text-body" style={{ whiteSpace: 'pre-wrap' }}>
              {renderFormattedContent(comment.content)}
            </div>
            <div className="d-flex gap-3 mt-1">
              {!readOnly && (
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 text-decoration-none text-body-secondary"
                  onClick={() => {
                    setReplyingTo(replyingTo === comment.id ? null : comment.id)
                    setReplyContent('')
                  }}
                >
                  Trả lời
                </button>
              )}
              {!readOnly && canManage(comment) && (
                <>
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none text-body-secondary"
                    onClick={() => {
                      if (replyingTo === comment.id) {
                        setReplyingTo(null)
                      }
                      setEditingId(comment.id)
                      setEditingContent(comment.content)
                    }}
                  >
                    Sửa
                  </button>
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none text-body-secondary"
                    onClick={async () => {
                      const confirmed = await confirmToast({
                        title: 'Xóa bình luận?',
                        description: 'Bình luận này sẽ bị xóa khỏi công việc.',
                        confirmText: 'Xóa bình luận',
                        cancelText: 'Hủy',
                        variant: 'danger',
                      })
                      if (confirmed) {
                        onDelete(comment.id)
                      }
                    }}
                  >
                    Xóa
                  </button>
                </>
              )}
            </div>
            {replyingTo === comment.id && (
              <div className="mt-2">
                <MentionTextarea
                  rows={2}
                  placeholder="Trả lời bình luận... (gõ @ để nhắc tên thành viên)"
                  value={replyContent}
                  onChange={setReplyContent}
                  candidates={mentionCandidates}
                />
                <div className="d-flex gap-2 mt-2">
                  <CButton
                    size="sm"
                    color="primary"
                    disabled={saving || !replyContent.trim()}
                    onClick={() => handleSubmitReply(comment.id)}
                  >
                    Gửi trả lời
                  </CButton>
                  <CButton
                    size="sm"
                    color="secondary"
                    variant="ghost"
                    onClick={() => {
                      setReplyingTo(null)
                      setReplyContent('')
                    }}
                  >
                    Hủy
                  </CButton>
                </div>
              </div>
            )}
            {(repliesByParentId.get(comment.id.toLowerCase()) ?? []).length > 0 && (
              <div className="border-start border-2 border-light-subtle ps-3">
                {(repliesByParentId.get(comment.id.toLowerCase()) ?? []).map((reply) =>
                  renderComment(reply, depth + 1, comment),
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )

  return (
    <section>
      <h6 className="fw-bold mb-3">Bình luận</h6>
      {readOnly ? (
        <div className="small text-muted mb-3 bg-light rounded p-2 px-3 border">
          Bạn hiện không có quyền thêm bình luận trong công việc này.
        </div>
      ) : (
        <div className="d-flex gap-3 mb-4">
          <div
            className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold"
            style={{ width: 36, height: 36, flexShrink: 0, fontSize: '12px' }}
          >
            {currentUserInitials}
          </div>
          <div className="flex-grow-1">
            <MentionTextarea
              rows={2}
              className="bg-light border-0"
              placeholder="Thêm bình luận... (gõ @ để nhắc tên thành viên)"
              value={content}
              onChange={setContent}
              candidates={mentionCandidates}
            />
            {content.trim() && (
              <CButton
                size="sm"
                color="primary"
                className="mt-2"
                disabled={saving}
                onClick={handleSubmitMainComment}
              >
                Lưu bình luận
              </CButton>
            )}
          </div>
        </div>
      )}

      <div
        className="d-flex flex-column gap-4 pe-2"
        style={{ maxHeight: 420, overflowY: 'auto', overflowX: 'hidden' }}
      >
        {roots.map((comment) => renderComment(comment))}
        {comments.length === 0 && <span className="small text-muted">Chưa có bình luận.</span>}
      </div>
    </section>
  )
}
