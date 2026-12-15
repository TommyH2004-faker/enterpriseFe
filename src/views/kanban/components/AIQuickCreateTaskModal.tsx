import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  CAlert,
  CBadge,
  CButton,
  CFormCheck,
  CFormInput,
  CFormLabel,
  CFormSelect,
  CFormTextarea,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CSpinner,
} from '@coreui/react'
import { Bot, CheckSquare, Plus, Send, Sparkles, Trash2, Wand2 } from 'lucide-react'
import toast from 'react-hot-toast'
import aiAssistantService from 'src/services/aiAssistantService'
import { aiResultCache } from 'src/utils/aiResultCache'
import { KanbanColumn } from 'src/types/KanbanType/kanban'
import type { TaskLabelOption, TaskMemberOption } from './CreateTaskModal'
import { CreateTaskAssigneesField } from './create-task/CreateTaskAssigneesField'
import { CreateTaskLabelsField } from './create-task/CreateTaskLabelsField'
import { CreateTaskMetaFields } from './create-task/CreateTaskMetaFields'

interface ChatTurn {
  id: string
  role: 'user' | 'assistant'
  text: string
}

const isTodoColumn = (col: KanbanColumn): boolean => {
  const type = String(col.columnType ?? '').toLowerCase()
  return type === 'todo' || type === '1'
}

const isInitialCreateColumn = (col: KanbanColumn): boolean => {
  const type = String(col.columnType ?? '').toLowerCase()
  return isTodoColumn(col) || type === 'inprogress' || type === 'in_progress' || type === '2'
}

const SAMPLE_PROMPTS = [
  'Thiết kế giao diện báo cáo tiến độ tuần, mức độ ưu tiên cao',
  'Sửa lỗi hiển thị bộ lọc danh sách công việc trên màn hình điện thoại',
  'Xây dựng tài liệu hướng dẫn nghiệm thu và bàn giao tính năng mới',
]

interface AIQuickCreateTaskModalProps {
  visible: boolean
  projectName?: string
  projectId: string
  boardId: string
  columns: KanbanColumn[]
  projectStartDate?: string | null
  projectEndDate?: string | null
  isProjectPlanning?: boolean
  members?: TaskMemberOption[]
  labels?: TaskLabelOption[]
  isCurrentUserManager?: boolean
  onClose: () => void
  onCreateLabel?: (name: string, color: string) => Promise<void>
  onSubmit: (params: {
    projectId: string
    boardId: string
    columnId: string
    title: string
    description: string
    taskType: number
    priority: number
    startDate?: string | null
    dueDate?: string | null
    storyPoint: number
    estimateHour: number
    assigneeIds: string[]
    labelIds: string[]
    checklistItems?: string[]
  }) => Promise<void> | void
}

export const AIQuickCreateTaskModal: React.FC<AIQuickCreateTaskModalProps> = ({
  visible,
  projectName,
  projectId,
  boardId,
  columns = [],
  projectStartDate,
  projectEndDate,
  isProjectPlanning = false,
  members = [],
  labels = [],
  isCurrentUserManager = false,
  onClose,
  onCreateLabel,
  onSubmit,
}) => {
  const safeColumns = Array.isArray(columns) ? columns : []
  const safeMembers = Array.isArray(members) ? members : []
  const safeLabels = Array.isArray(labels) ? labels : []
  const createColumns = useMemo(
    () => safeColumns.filter((column) => isInitialCreateColumn(column)),
    [safeColumns],
  )
  const selectableCreateColumns = useMemo(
    () => (isProjectPlanning ? createColumns.filter(isTodoColumn) : createColumns),
    [createColumns, isProjectPlanning],
  )
  const today = useMemo(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  }, [])

  const [promptInput, setPromptInput] = useState('')
  const [analyzing, setAnalyzing] = useState(false)
  const [hasDraft, setHasDraft] = useState(false)
  const [chatHistory, setChatHistory] = useState<ChatTurn[]>([])

  // Editable task draft state (no StoryPoint / EstimateHour)
  const [columnId, setColumnId] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [taskType, setTaskType] = useState(1)
  const [priority, setPriority] = useState(2)
  const [startDate, setStartDate] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [assigneeIds, setAssigneeIds] = useState<string[]>([])
  const [labelIds, setLabelIds] = useState<string[]>([])
  const [checklistItems, setChecklistItems] = useState<string[]>([])
  const [attachChecklist, setAttachChecklist] = useState(true)
  const [newChecklistItem, setNewChecklistItem] = useState('')

  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const wasVisibleRef = useRef(false)
  const chatScrollRef = useRef<HTMLDivElement | null>(null)

  const draftCacheKey = `ai-quick-create:${projectId || 'none'}:${boardId || 'none'}`

  const resetDraftToFresh = (clearCache = false) => {
    if (clearCache) {
      aiResultCache.remove(draftCacheKey)
    }
    const todoCol = selectableCreateColumns.find(isTodoColumn) || selectableCreateColumns[0]
    setColumnId(todoCol?.id || '')
    setPromptInput('')
    setAnalyzing(false)
    setHasDraft(false)
    setTitle('')
    setDescription('')
    setTaskType(1)
    setPriority(2)
    setStartDate('')
    setDueDate('')
    setAssigneeIds([])
    setLabelIds([])
    setChecklistItems([])
    setAttachChecklist(true)
    setNewChecklistItem('')
    setError('')
    setChatHistory([
      {
        id: 'welcome',
        role: 'assistant',
        text: `Xin chào! Bạn muốn tạo công việc gì cho dự án${projectName ? ` "${projectName}"` : ''}? Hãy mô tả tự nhiên nội dung, độ ưu tiên, thời hạn hoặc tên thành viên phụ trách — mình sẽ điền sẵn toàn bộ thông tin để bạn tạo nhanh chỉ với 1 chạm.`,
      },
    ])
  }

  // Khi mở modal: khôi phục bản nháp AI gần nhất (nếu có) thay vì xóa trắng
  useEffect(() => {
    if (visible && !wasVisibleRef.current) {
      wasVisibleRef.current = true
      const cached = aiResultCache.get<{
        promptInput: string
        hasDraft: boolean
        chatHistory: ChatTurn[]
        columnId: string
        title: string
        description: string
        taskType: number
        priority: number
        startDate: string
        dueDate: string
        assigneeIds: string[]
        labelIds: string[]
        checklistItems: string[]
        attachChecklist: boolean
      }>(draftCacheKey)

      if (cached?.data && (cached.data.hasDraft || cached.data.title || cached.data.chatHistory?.length > 1)) {
        const d = cached.data
        const todoCol = selectableCreateColumns.find(isTodoColumn) || selectableCreateColumns[0]
        setColumnId(
          d.columnId && selectableCreateColumns.some((c) => c.id === d.columnId)
            ? d.columnId
            : todoCol?.id || '',
        )
        setPromptInput(d.promptInput || '')
        setAnalyzing(false)
        setHasDraft(Boolean(d.hasDraft))
        setTitle(d.title || '')
        setDescription(d.description || '')
        setTaskType(d.taskType || 1)
        setPriority(d.priority || 2)
        setStartDate(d.startDate || '')
        setDueDate(d.dueDate || '')
        setAssigneeIds(Array.isArray(d.assigneeIds) ? d.assigneeIds : [])
        setLabelIds(Array.isArray(d.labelIds) ? d.labelIds : [])
        setChecklistItems(Array.isArray(d.checklistItems) ? d.checklistItems : [])
        setAttachChecklist(d.attachChecklist !== false)
        setNewChecklistItem('')
        setError('')
        setChatHistory(Array.isArray(d.chatHistory) && d.chatHistory.length > 0 ? d.chatHistory : [])
      } else {
        resetDraftToFresh(false)
      }
    } else if (!visible && wasVisibleRef.current) {
      wasVisibleRef.current = false
    }
  }, [visible, projectName, selectableCreateColumns, draftCacheKey])

  // Tự động lưu bản nháp AI hiện tại vào sessionStorage để đóng ra quay lại không bị mất
  useEffect(() => {
    if (!visible) return
    if (!hasDraft && !title.trim() && chatHistory.length <= 1) return
    aiResultCache.set(draftCacheKey, {
      promptInput,
      hasDraft,
      chatHistory,
      columnId,
      title,
      description,
      taskType,
      priority,
      startDate,
      dueDate,
      assigneeIds,
      labelIds,
      checklistItems,
      attachChecklist,
    })
  }, [
    visible,
    draftCacheKey,
    promptInput,
    hasDraft,
    chatHistory,
    columnId,
    title,
    description,
    taskType,
    priority,
    startDate,
    dueDate,
    assigneeIds,
    labelIds,
    checklistItems,
    attachChecklist,
  ])

  // Bổ sung columnId mặc định nếu columns tải xong sau khi mở modal mà không ghi đè dữ liệu đang nhập
  useEffect(() => {
    if (!visible || selectableCreateColumns.length === 0) return
    const todoCol = selectableCreateColumns.find(isTodoColumn) || selectableCreateColumns[0]
    if (isProjectPlanning) {
      if (todoCol?.id && columnId !== todoCol.id) {
        setColumnId(todoCol.id)
      }
    } else if (!columnId || !selectableCreateColumns.some((c) => c.id === columnId)) {
      setColumnId(todoCol?.id || '')
    }
  }, [visible, selectableCreateColumns, isProjectPlanning, columnId])

  // Tự động cuộn khung chat xuống tin nhắn mới nhất của AI
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight
    }
  }, [chatHistory, analyzing])

  const handleAskAI = async (customPrompt?: string) => {
    const text = (customPrompt ?? promptInput).trim()
    if (!text || analyzing) return
    if (!projectId) {
      toast.error('Không xác định được dự án.')
      return
    }

    setError('')
    setPromptInput('')
    setChatHistory((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text },
    ])

    try {
      setAnalyzing(true)
      const rawRes: any = await aiAssistantService.draftProjectTask(projectId, {
        prompt: text,
        boardId: boardId || null,
        currentDraft: hasDraft
          ? {
              title,
              description,
              taskType,
              priority,
              columnId: columnId || null,
              startDate: startDate || null,
              dueDate: dueDate || null,
              assigneeIds,
              labelIds,
              checklistItems,
            }
          : null,
      })

      const draftRes = rawRes?.title ? rawRes : rawRes?.data ?? rawRes
      if (!draftRes || typeof draftRes !== 'object') {
        throw new Error('Phản hồi từ AI không hợp lệ.')
      }

      const todoCol = selectableCreateColumns.find(isTodoColumn) || selectableCreateColumns[0]
      let resolvedColId = columnId || todoCol?.id || ''
      if (isProjectPlanning) {
        resolvedColId = selectableCreateColumns.find(isTodoColumn)?.id || ''
      } else if (draftRes.columnId && selectableCreateColumns.some((c) => c.id === draftRes.columnId)) {
        resolvedColId = draftRes.columnId
      }
      setColumnId(resolvedColId)

      const nextTitle = (draftRes.title || text).trim()
      const nextDesc = draftRes.description || `Thực hiện công việc: ${text}`
      const nextType = Number(draftRes.taskType) || 1
      const nextPriority = Number(draftRes.priority) || 2
      const nextStart = draftRes.startDate ? String(draftRes.startDate).slice(0, 10) : ''
      const nextDue = draftRes.dueDate ? String(draftRes.dueDate).slice(0, 10) : ''
      const nextAssignees = Array.isArray(draftRes.assigneeIds) ? draftRes.assigneeIds : []
      const nextLabels = Array.isArray(draftRes.labelIds) ? draftRes.labelIds : []
      const nextChecklist = Array.isArray(draftRes.checklistItems) ? draftRes.checklistItems : []

      setTitle(nextTitle)
      setDescription(nextDesc)
      setTaskType(nextType)
      setPriority(nextPriority)
      setStartDate(nextStart)
      setDueDate(nextDue)
      setAssigneeIds(nextAssignees)
      setLabelIds(nextLabels)
      setChecklistItems(nextChecklist)
      setHasDraft(true)

      setChatHistory((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text:
            draftRes.reply ||
            'Mình đã điền sẵn toàn bộ thông tin công việc bên dưới. Bạn có thể bấm "Tạo công việc ngay" hoặc nhắn thêm để chỉnh sửa.',
        },
      ])
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error?.description ||
        err?.message ||
        'Không thể kết nối AI lúc này — mình đã điền tạm tiêu đề từ mô tả của bạn để bạn tạo nhanh.'
      if (err?.response?.status === 429) {
        setChatHistory((prev) => [
          ...prev,
          { id: `err-${Date.now()}`, role: 'assistant', text: msg },
        ])
        return
      }
      if (!title.trim()) {
        setTitle(text.length > 90 ? `${text.slice(0, 90)}...` : text)
      }
      if (!description.trim()) {
        setDescription(`Thực hiện yêu cầu: ${text}`)
      }
      setHasDraft(true)
      setChatHistory((prev) => [
        ...prev,
        { id: `err-${Date.now()}`, role: 'assistant', text: msg },
      ])
    } finally {
      setAnalyzing(false)
    }
  }

  const failValidation = (msg: string) => {
    setError(msg)
    toast.error(msg)
  }

  const submitCurrentDraft = async () => {
    setError('')

    const todoCol = selectableCreateColumns.find(isTodoColumn) || selectableCreateColumns[0]
    const effectiveColumnId = columnId || todoCol?.id || ''

    if (!projectId) return failValidation('Không xác định được dự án.')
    if (!boardId) return failValidation('Dự án chưa có bảng Kanban để thêm công việc.')
    if (!selectableCreateColumns.some((column) => column.id === effectiveColumnId)) {
      return failValidation('Bảng công việc cần có cột Cần làm hoặc Đang thực hiện để tạo công việc.')
    }
    if (!title.trim()) return failValidation('Vui lòng nhập tiêu đề hoặc bấm Gợi ý để AI điền thông tin.')
    if (startDate && dueDate && dueDate < startDate) {
      return failValidation('Hạn hoàn thành không được trước ngày bắt đầu.')
    }
    if (projectEndDate && dueDate && dueDate > projectEndDate.slice(0, 10)) {
      return failValidation(
        `Hạn hoàn thành (${dueDate}) không được vượt quá ngày kết thúc dự án (${projectEndDate.slice(0, 10)}).`,
      )
    }
    if (projectStartDate && startDate && startDate < projectStartDate.slice(0, 10)) {
      return failValidation(
        `Ngày bắt đầu (${startDate}) không thể sớm hơn ngày bắt đầu dự án (${projectStartDate.slice(0, 10)}).`,
      )
    }
    if (dueDate && dueDate < today) return failValidation('Hạn hoàn thành không được ở trong quá khứ.')
    if (startDate && startDate < today) return failValidation('Ngày bắt đầu không được ở trong quá khứ.')

    try {
      setSubmitting(true)
      await onSubmit({
        projectId,
        boardId,
        columnId: effectiveColumnId,
        title: title.trim(),
        description: description.trim(),
        taskType,
        priority,
        startDate: startDate || null,
        dueDate: dueDate || null,
        storyPoint: 0,
        estimateHour: 0,
        assigneeIds,
        labelIds,
        checklistItems: attachChecklist ? checklistItems.filter((x) => x.trim().length > 0) : [],
      })
      aiResultCache.remove(draftCacheKey)
      onClose()
    } catch (err: any) {
      const errorMsg =
        err?.response?.data?.message ||
        err?.message ||
        'Không thể tạo công việc.'
      setError(errorMsg)
      if (!err?._toastShown) {
        toast.error(errorMsg)
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault()
    // Nếu người dùng gõ ở ô chat rồi bấm nút Tạo ngay mà chưa bấm Gợi ý -> tự động gọi AI điền biểu mẫu trước
    if (!title.trim() && promptInput.trim()) {
      await handleAskAI()
      return
    }
    await submitCurrentDraft()
  }

  return (
    <CModal visible={visible} onClose={onClose} alignment="center" size="lg" backdrop="static">
      <CModalHeader>
        <CModalTitle className="d-flex align-items-center gap-2 fw-bold">
          <span
            className="rounded-2 bg-primary bg-opacity-10 text-primary d-inline-flex align-items-center justify-content-center"
            style={{ width: 32, height: 32 }}
          >
            <Wand2 size={18} />
          </span>
          <div>
            <div>AI Gợi ý &amp; Tạo công việc nhanh</div>
            <div className="small text-muted fw-normal" style={{ fontSize: '0.78rem' }}>
              Mô tả việc cần làm bằng ngôn ngữ tự nhiên — AI tự điền biểu mẫu và đề xuất các bước thực hiện
            </div>
          </div>
        </CModalTitle>
      </CModalHeader>

      <form onSubmit={handleCreateTask}>
        <CModalBody className="p-3 p-md-4" style={{ maxHeight: '76vh', overflowY: 'auto' }}>
          {/* 1. Conversational AI Prompt Panel */}
          <div className="rounded-3 border p-3 mb-3 bg-body-tertiary">
            <div
              ref={chatScrollRef}
              className="d-flex flex-column gap-2 mb-3"
              style={{ maxHeight: 190, overflowY: 'auto' }}
            >
              {chatHistory.map((turn, idx) => {
                const isLatestAssistantDraft =
                  turn.role === 'assistant' &&
                  turn.id !== 'welcome' &&
                  idx === chatHistory.length - 1 &&
                  Boolean(title.trim())

                return (
                  <div
                    key={turn.id}
                    className={`d-flex gap-2 align-items-start ${
                      turn.role === 'user' ? 'justify-content-end' : ''
                    }`}
                  >
                    {turn.role === 'assistant' && (
                      <span
                        className="rounded-circle bg-primary text-white d-inline-flex align-items-center justify-content-center flex-shrink-0 mt-1"
                        style={{ width: 24, height: 24 }}
                      >
                        <Bot size={14} />
                      </span>
                    )}
                    <div
                      className={`px-3 py-2 rounded-3 small ${
                        turn.role === 'user'
                          ? 'bg-primary text-white'
                          : 'bg-white border text-dark'
                      }`}
                      style={{ maxWidth: '88%', lineHeight: 1.45 }}
                    >
                      <div>{turn.text}</div>
                      {isLatestAssistantDraft && (
                        <div className="mt-2 pt-2 border-top d-flex align-items-center justify-content-between gap-2 flex-wrap">
                          <span className="text-success fw-semibold" style={{ fontSize: '0.75rem' }}>
                            Tiêu đề: {title}
                          </span>
                          <CButton
                            type="button"
                            size="sm"
                            color="success"
                            className="text-white fw-semibold py-1 px-2 d-inline-flex align-items-center gap-1"
                            disabled={submitting || analyzing || selectableCreateColumns.length === 0}
                            onClick={() => void submitCurrentDraft()}
                          >
                            <Wand2 size={13} />
                            <span>Áp dụng &amp; Tạo ngay</span>
                          </CButton>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}

              {analyzing && (
                <div className="d-flex align-items-center gap-2 small text-primary ps-1">
                  <CSpinner size="sm" />
                  <span>AI đang phân tích và điền thông tin công việc...</span>
                </div>
              )}
            </div>

            {!hasDraft && !analyzing && (
              <div className="mb-2">
                <div className="small text-muted mb-1 fw-medium">Gợi ý thử nhanh:</div>
                <div className="d-flex flex-wrap gap-1">
                  {SAMPLE_PROMPTS.map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      className="btn btn-sm btn-light border text-start small py-1 px-2"
                      style={{ fontSize: '0.75rem' }}
                      onClick={() => void handleAskAI(sample)}
                    >
                      <Sparkles size={12} className="text-primary me-1" />
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="d-flex gap-2">
              <CFormInput
                value={promptInput}
                disabled={analyzing || submitting}
                onChange={(e) => setPromptInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    void handleAskAI()
                  }
                }}
                placeholder={
                  hasDraft
                    ? 'Nhắn thêm để AI điều chỉnh (VD: Đổi ưu tiên lên Cao, giao cho...)'
                    : 'Nhập công việc bạn muốn làm (VD: Tạo API xuất báo cáo Excel ưu tiên cao)...'
                }
              />
              <CButton
                type="button"
                color="primary"
                disabled={!promptInput.trim() || analyzing || submitting}
                className="d-inline-flex align-items-center gap-1 text-nowrap px-3 fw-semibold"
                onClick={() => void handleAskAI()}
              >
                <Send size={15} />
                <span>{hasDraft ? 'Cập nhật' : 'Gợi ý'}</span>
              </CButton>
            </div>
          </div>

          {error && (
            <CAlert color="danger" className="py-2 px-3 small fw-semibold mb-3">
              {error}
            </CAlert>
          )}

          {/* 2. Editable Task Fields Preview */}
          <div className="d-flex align-items-center justify-content-between mb-2">
            <span className="fw-bold text-dark small text-uppercase" style={{ letterSpacing: '0.04em' }}>
              Thông tin công việc sẽ tạo
            </span>
            {hasDraft && (
              <CBadge color="success" shape="rounded-pill" className="bg-opacity-10 text-success border border-success border-opacity-25">
                Đã điền bởi AI — Có thể chỉnh sửa trực tiếp
              </CBadge>
            )}
          </div>

          <div className="p-3 rounded-3 border bg-white">
            <div className="mb-3">
              <CFormLabel className="fw-semibold text-dark">Thuộc cột quy trình *</CFormLabel>
              <CFormSelect
                value={columnId}
                onChange={(e) => setColumnId(e.target.value)}
                className="bg-light"
                disabled={selectableCreateColumns.length === 0 || isProjectPlanning}
              >
                {selectableCreateColumns.length === 0 ? (
                  <option value="">Không có cột Cần làm hoặc Đang thực hiện</option>
                ) : (
                  selectableCreateColumns.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.name} {isTodoColumn(col) ? '(Mặc định - Cần làm)' : ''}
                    </option>
                  ))
                )}
              </CFormSelect>
            </div>

            <div className="mb-3">
              <CFormLabel className="fw-semibold text-dark">Tiêu đề công việc *</CFormLabel>
              <CFormInput
                placeholder="Tiêu đề công việc..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="mb-3">
              <CFormLabel className="fw-semibold text-dark">Mô tả công việc</CFormLabel>
              <CFormTextarea
                rows={3}
                placeholder="Chi tiết yêu cầu và mục tiêu cần hoàn thành..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <CreateTaskMetaFields
              taskType={taskType}
              onChangeTaskType={setTaskType}
              priority={priority}
              onChangePriority={setPriority}
              startDate={startDate}
              onChangeStartDate={setStartDate}
              dueDate={dueDate}
              onChangeDueDate={setDueDate}
              projectStartDate={projectStartDate}
              projectEndDate={projectEndDate}
              today={today}
            />

            <CreateTaskAssigneesField
              members={safeMembers}
              selectedIds={assigneeIds}
              isCurrentUserManager={isCurrentUserManager}
              onToggleMember={(memberId) =>
                setAssigneeIds((cur) =>
                  cur.includes(memberId) ? cur.filter((id) => id !== memberId) : [...cur, memberId],
                )
              }
            />

            <CreateTaskLabelsField
              labels={safeLabels}
              selectedIds={labelIds}
              onToggleLabel={(labelId) =>
                setLabelIds((cur) =>
                  cur.includes(labelId) ? cur.filter((id) => id !== labelId) : [...cur, labelId],
                )
              }
              onCreateLabel={onCreateLabel}
            />

            {/* Optional AI Checklist Preview */}
            <div className="mt-3 pt-3 border-top">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <CFormCheck
                  id="ai-attach-checklist"
                  checked={attachChecklist}
                  onChange={(e) => setAttachChecklist(e.target.checked)}
                  label={
                    <span className="fw-semibold text-dark d-inline-flex align-items-center gap-1">
                      <CheckSquare size={15} className="text-primary" />
                      Tự động đính kèm Checklist các bước thực hiện ({checklistItems.length})
                    </span>
                  }
                />
              </div>

              {attachChecklist && (
                <div className="ps-2">
                  {checklistItems.length > 0 && (
                    <div className="d-flex flex-column gap-1 mb-2">
                      {checklistItems.map((item, idx) => (
                        <div
                          key={`${idx}-${item}`}
                          className="d-flex align-items-center justify-content-between gap-2 px-2 py-1 rounded bg-light border small"
                        >
                          <span className="text-dark">
                            {idx + 1}. {item}
                          </span>
                          <button
                            type="button"
                            className="btn btn-sm text-danger p-0 border-0"
                            title="Xóa bước này"
                            onClick={() =>
                              setChecklistItems((prev) => prev.filter((_, i) => i !== idx))
                            }
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="d-flex gap-2">
                    <CFormInput
                      size="sm"
                      placeholder="Thêm bước thực hiện vào checklist..."
                      value={newChecklistItem}
                      onChange={(e) => setNewChecklistItem(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          if (newChecklistItem.trim()) {
                            setChecklistItems((prev) => [...prev, newChecklistItem.trim()])
                            setNewChecklistItem('')
                          }
                        }
                      }}
                    />
                    <CButton
                      type="button"
                      size="sm"
                      color="secondary"
                      variant="outline"
                      disabled={!newChecklistItem.trim()}
                      onClick={() => {
                        if (newChecklistItem.trim()) {
                          setChecklistItems((prev) => [...prev, newChecklistItem.trim()])
                          setNewChecklistItem('')
                        }
                      }}
                    >
                      <Plus size={14} />
                    </CButton>
                  </div>
                </div>
              )}
            </div>
          </div>
        </CModalBody>

        <CModalFooter className="d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div>
            {(hasDraft || title.trim() || chatHistory.length > 1) && (
              <CButton
                color="secondary"
                variant="ghost"
                size="sm"
                type="button"
                disabled={submitting || analyzing}
                onClick={() => resetDraftToFresh(true)}
              >
                Xóa nháp &amp; Bắt đầu mới
              </CButton>
            )}
          </div>
          <div className="d-flex align-items-center gap-2">
            <CButton color="light" className="border px-3" onClick={onClose} type="button" disabled={submitting}>
              Đóng
            </CButton>
            <CButton
              color="primary"
              className="px-4 fw-semibold d-inline-flex align-items-center gap-2"
              type="submit"
              disabled={selectableCreateColumns.length === 0 || submitting || analyzing || (!title.trim() && !promptInput.trim())}
            >
              {submitting ? (
                <>
                  <CSpinner size="sm" />
                  <span>Đang tạo...</span>
                </>
              ) : !title.trim() && promptInput.trim() ? (
                <>
                  <Sparkles size={16} />
                  <span>Phân tích &amp; Điền thông tin</span>
                </>
              ) : (
                <>
                  <Wand2 size={16} />
                  <span>Tạo công việc ngay</span>
                </>
              )}
            </CButton>
          </div>
        </CModalFooter>
      </form>
    </CModal>
  )
}

export default AIQuickCreateTaskModal
