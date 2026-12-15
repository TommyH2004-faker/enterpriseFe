import React, { useEffect, useRef, useState } from 'react'
import { CButton, CFormCheck, CFormInput, CProgress } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilList, cilLockLocked, cilPlus, cilTrash } from '@coreui/icons'
import { ChecklistItemResponse, ChecklistResponse } from 'src/types/TaskDetailType/checklist'
import { confirmToast } from 'src/utils/confirmToast'

interface ChecklistSectionProps {
  checklists: ChecklistResponse[]
  saving: boolean
  readOnly?: boolean
  readOnlyMessage?: string
  onCreateChecklist: (title: string) => void
  onUpdateChecklist: (id: string, title: string) => void
  onDeleteChecklist: (id: string) => void
  onToggleChecklist: (id: string, completed: boolean) => void
  onCreateItem: (checklistId: string, content: string, orderIndex: number) => void
  onUpdateItem: (id: string, content: string) => void
  onDeleteItem: (id: string) => void
  onToggleItem: (id: string, completed: boolean) => void
  onReorderItem: (id: string, orderIndex: number) => void
}

const isImeComposing = (
  e: React.KeyboardEvent<HTMLInputElement>,
  composingRef: React.MutableRefObject<boolean>,
): boolean => Boolean(e.nativeEvent.isComposing || composingRef.current || e.keyCode === 229)

export const ChecklistSection: React.FC<ChecklistSectionProps> = (props) => {
  const [newChecklistTitle, setNewChecklistTitle] = useState('')
  const [newItems, setNewItems] = useState<Record<string, string>>({})
  const [showAddChecklist, setShowAddChecklist] = useState<Record<string, boolean>>({})

  // State cục bộ cho nội dung từng mục kiểm tra (chỉ lưu khi onBlur / Enter)
  const [itemDrafts, setItemDrafts] = useState<Record<string, string>>({})
  const [focusedItemId, setFocusedItemId] = useState<string | null>(null)
  const focusedItemIdRef = useRef<string | null>(null)
  const skipItemBlurSaveRef = useRef<string | null>(null)
  const itemComposingRef = useRef(false)

  // State đổi tên nhóm Checklist tại chỗ
  const [editingChecklistId, setEditingChecklistId] = useState<string | null>(null)
  const [checklistTitleDraft, setChecklistTitleDraft] = useState('')
  const skipChecklistBlurSaveRef = useRef<string | null>(null)
  const titleComposingRef = useRef(false)

  // Cờ IME cho ô thêm mục mới & tạo checklist mới
  const addItemComposingRef = useRef(false)
  const createChecklistComposingRef = useRef(false)

  const isReadOnly = Boolean(props.readOnly)

  // Đồng bộ dữ liệu mới từ server / SignalR nhưng KHÔNG ghi đè ô đang được focus gõ dở
  useEffect(() => {
    setItemDrafts((prev) => {
      const next: Record<string, string> = {}
      const activeFocusedId = focusedItemIdRef.current

      for (const checklist of props.checklists) {
        for (const item of checklist.items) {
          if (activeFocusedId === item.id && Object.prototype.hasOwnProperty.call(prev, item.id)) {
            next[item.id] = prev[item.id]
          } else {
            next[item.id] = item.content
          }
        }
      }
      return next
    })
  }, [props.checklists])

  // Nếu chuyển sang trạng thái khóa giữa chừng thì thoát chế độ sửa tên nhóm
  useEffect(() => {
    if (isReadOnly && editingChecklistId) {
      setEditingChecklistId(null)
      setChecklistTitleDraft('')
    }
  }, [isReadOnly, editingChecklistId])

  const handleCommitItem = (item: ChecklistItemResponse) => {
    if (focusedItemIdRef.current === item.id) {
      focusedItemIdRef.current = null
    }
    setFocusedItemId((curr) => (curr === item.id ? null : curr))

    if (skipItemBlurSaveRef.current === item.id) {
      skipItemBlurSaveRef.current = null
      return
    }

    if (isReadOnly) {
      setItemDrafts((prev) => ({ ...prev, [item.id]: item.content }))
      return
    }

    const rawDraft = itemDrafts[item.id] ?? item.content
    const trimmed = rawDraft.trim()
    const originalTrimmed = item.content.trim()

    // Nếu rỗng hoặc không thay đổi thì trả về giá trị gốc, không gọi API
    if (!trimmed || trimmed === originalTrimmed) {
      setItemDrafts((prev) => ({ ...prev, [item.id]: item.content }))
      return
    }

    setItemDrafts((prev) => ({ ...prev, [item.id]: trimmed }))
    props.onUpdateItem(item.id, trimmed)
  }

  const startEditChecklistTitle = (checklist: ChecklistResponse) => {
    if (isReadOnly) return
    setEditingChecklistId(checklist.id)
    setChecklistTitleDraft(checklist.title)
  }

  const handleCommitChecklistTitle = (checklist: ChecklistResponse) => {
    if (skipChecklistBlurSaveRef.current === checklist.id) {
      skipChecklistBlurSaveRef.current = null
      setEditingChecklistId(null)
      setChecklistTitleDraft('')
      return
    }

    const trimmed = checklistTitleDraft.trim()
    const originalTrimmed = checklist.title.trim()

    setEditingChecklistId(null)
    setChecklistTitleDraft('')

    if (isReadOnly || !trimmed || trimmed === originalTrimmed) {
      return
    }

    props.onUpdateChecklist(checklist.id, trimmed)
  }

  return (
    <div className="mb-4">
      {isReadOnly && (
        <div className="alert alert-secondary py-2 px-3 small d-flex align-items-center gap-2 mb-3 border-0">
          <CIcon icon={cilLockLocked} size="sm" className="text-secondary flex-shrink-0" />
          <span>
            {props.readOnlyMessage ||
              'Công việc đã hoàn thành. Vui lòng mở lại công việc trước khi chỉnh sửa Checklist.'}
          </span>
        </div>
      )}

      <div className="d-flex flex-column gap-4">
        {props.checklists.map((checklist) => {
          const newItem = newItems[checklist.id] ?? ''
          const isShowAdd = showAddChecklist[checklist.id] || false
          const completedCount = checklist.items.filter((c) => c.isCompleted).length
          const checklistPercentage =
            checklist.items.length > 0
              ? Math.round((completedCount / checklist.items.length) * 100)
              : 0
          const isEditingTitle = !isReadOnly && editingChecklistId === checklist.id

          return (
            <div key={checklist.id}>
              <div className="d-flex justify-content-between align-items-center mb-2 gap-2">
                <div className="d-flex align-items-center flex-grow-1 min-w-0">
                  <CIcon icon={cilList} className="me-2 text-primary flex-shrink-0" />
                  {isEditingTitle ? (
                    <CFormInput
                      size="sm"
                      value={checklistTitleDraft}
                      autoFocus
                      onCompositionStart={() => {
                        titleComposingRef.current = true
                      }}
                      onCompositionEnd={() => {
                        titleComposingRef.current = false
                      }}
                      onChange={(e) => setChecklistTitleDraft(e.target.value)}
                      onBlur={() => handleCommitChecklistTitle(checklist)}
                      onKeyDown={(e) => {
                        if (isImeComposing(e, titleComposingRef)) return
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          e.currentTarget.blur()
                        } else if (e.key === 'Escape') {
                          e.preventDefault()
                          e.stopPropagation()
                          skipChecklistBlurSaveRef.current = checklist.id
                          e.currentTarget.blur()
                        }
                      }}
                      className="fw-bold text-dark"
                    />
                  ) : (
                    <h6
                      className={`fw-bold mb-0 text-dark text-truncate ${
                        isReadOnly ? '' : 'cursor-pointer rounded px-1 hover-bg-light'
                      }`}
                      title={isReadOnly ? undefined : 'Nhấp để đổi tên nhóm checklist'}
                      onClick={() => startEditChecklistTitle(checklist)}
                    >
                      {checklist.title}
                    </h6>
                  )}
                </div>

                <div className="d-flex align-items-center gap-3 flex-shrink-0">
                  <span className="small text-muted fw-semibold">{checklistPercentage}%</span>
                  {!isReadOnly && (
                    <CIcon
                      icon={cilTrash}
                      className="text-muted cursor-pointer hover-text-danger"
                      size="sm"
                      onClick={async () => {
                        const confirmed = await confirmToast({
                          title: `Xóa nhóm "${checklist.title}"?`,
                          description: 'Toàn bộ các mục kiểm tra trong nhóm này sẽ bị xóa.',
                          confirmText: 'Xóa nhóm',
                          cancelText: 'Hủy',
                          variant: 'danger',
                        })
                        if (confirmed) {
                          props.onDeleteChecklist(checklist.id)
                        }
                      }}
                    />
                  )}
                </div>
              </div>

              <div className="d-flex align-items-center mb-3 gap-2">
                <CProgress
                  value={checklistPercentage}
                  color={checklistPercentage === 100 ? 'success' : 'primary'}
                  className="rounded-pill flex-grow-1"
                  style={{ height: 6 }}
                />
              </div>

              <div className="list-group list-group-flush mb-2 border rounded-3 bg-white p-2">
                {checklist.items
                  .slice()
                  .sort((a, b) => a.orderIndex - b.orderIndex)
                  .map((item) => {
                    const displayValue =
                      focusedItemId === item.id
                        ? (itemDrafts[item.id] ?? item.content)
                        : (itemDrafts[item.id] ?? item.content)

                    return (
                      <div
                        key={item.id}
                        className="list-group-item d-flex align-items-center bg-transparent px-2 border-0 py-2 hover-bg-light rounded"
                      >
                        <CFormCheck
                          id={item.id}
                          checked={item.isCompleted}
                          disabled={isReadOnly || props.saving}
                          onChange={(e) => {
                            if (!isReadOnly) {
                              props.onToggleItem(item.id, e.target.checked)
                            }
                          }}
                          className={`me-2 mt-0 shadow-none ${isReadOnly ? '' : 'cursor-pointer'}`}
                        />
                        <input
                          type="text"
                          readOnly={isReadOnly}
                          className={`flex-grow-1 small border-0 bg-transparent outline-none ${
                            item.isCompleted ? 'text-decoration-line-through text-muted' : 'text-dark'
                          }`}
                          value={displayValue}
                          onFocus={() => {
                            if (isReadOnly) return
                            focusedItemIdRef.current = item.id
                            setFocusedItemId(item.id)
                            setItemDrafts((prev) => ({
                              ...prev,
                              [item.id]: prev[item.id] ?? item.content,
                            }))
                          }}
                          onCompositionStart={() => {
                            itemComposingRef.current = true
                          }}
                          onCompositionEnd={() => {
                            itemComposingRef.current = false
                          }}
                          onChange={(e) => {
                            if (isReadOnly) return
                            const val = e.target.value
                            setItemDrafts((prev) => ({ ...prev, [item.id]: val }))
                          }}
                          onBlur={() => handleCommitItem(item)}
                          onKeyDown={(e) => {
                            if (isReadOnly || isImeComposing(e, itemComposingRef)) return
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              e.currentTarget.blur()
                            } else if (e.key === 'Escape') {
                              e.preventDefault()
                              e.stopPropagation()
                              skipItemBlurSaveRef.current = item.id
                              setItemDrafts((prev) => ({ ...prev, [item.id]: item.content }))
                              e.currentTarget.blur()
                            }
                          }}
                        />
                        {!isReadOnly && (
                          <CIcon
                            icon={cilTrash}
                            className="text-muted cursor-pointer hover-text-danger ms-2 flex-shrink-0"
                            size="sm"
                            onClick={async () => {
                              const confirmed = await confirmToast({
                                title: 'Xóa mục kiểm tra?',
                                description: `Mục "${item.content}" sẽ bị xóa khỏi danh sách.`,
                                confirmText: 'Xóa',
                                cancelText: 'Hủy',
                                variant: 'danger',
                              })
                              if (confirmed) {
                                props.onDeleteItem(item.id)
                              }
                            }}
                          />
                        )}
                      </div>
                    )
                  })}
                {checklist.items.length === 0 && (
                  <div className="text-muted small p-2 text-center">Chưa có mục nào.</div>
                )}
              </div>

              {!isReadOnly &&
                (isShowAdd ? (
                  <div className="p-2 border rounded-3 bg-light">
                    <CFormInput
                      size="sm"
                      placeholder="Nhập nội dung việc cần kiểm tra..."
                      value={newItem}
                      onCompositionStart={() => {
                        addItemComposingRef.current = true
                      }}
                      onCompositionEnd={() => {
                        addItemComposingRef.current = false
                      }}
                      onChange={(e) => setNewItems((c) => ({ ...c, [checklist.id]: e.target.value }))}
                      onKeyDown={(e) => {
                        if (isImeComposing(e, addItemComposingRef)) return
                        if (e.key === 'Enter' && newItem.trim()) {
                          e.preventDefault()
                          props.onCreateItem(checklist.id, newItem.trim(), checklist.items.length)
                          setNewItems((c) => ({ ...c, [checklist.id]: '' }))
                        } else if (e.key === 'Escape') {
                          e.preventDefault()
                          e.stopPropagation()
                          setShowAddChecklist((c) => ({ ...c, [checklist.id]: false }))
                        }
                      }}
                      className="mb-2 border-0 shadow-sm"
                      autoFocus
                    />
                    <div className="d-flex gap-2">
                      <CButton
                        color="primary"
                        size="sm"
                        onClick={() => {
                          if (newItem.trim()) {
                            props.onCreateItem(checklist.id, newItem.trim(), checklist.items.length)
                            setNewItems((c) => ({ ...c, [checklist.id]: '' }))
                          }
                        }}
                      >
                        Thêm
                      </CButton>
                      <CButton
                        color="light"
                        size="sm"
                        className="border"
                        onClick={() => setShowAddChecklist((c) => ({ ...c, [checklist.id]: false }))}
                      >
                        Hủy
                      </CButton>
                    </div>
                  </div>
                ) : (
                  <CButton
                    color="light"
                    size="sm"
                    className="border fw-medium text-secondary"
                    onClick={() => setShowAddChecklist((c) => ({ ...c, [checklist.id]: true }))}
                  >
                    <CIcon icon={cilPlus} className="me-1" size="sm" /> Thêm mục kiểm tra
                  </CButton>
                ))}
            </div>
          )
        })}

        {!isReadOnly && (
          <div className="d-flex gap-2 mt-2 pt-3 border-top border-light">
            <CFormInput
              size="sm"
              placeholder="Tên checklist mới..."
              value={newChecklistTitle}
              onCompositionStart={() => {
                createChecklistComposingRef.current = true
              }}
              onCompositionEnd={() => {
                createChecklistComposingRef.current = false
              }}
              onChange={(e) => setNewChecklistTitle(e.target.value)}
              onKeyDown={(e) => {
                if (isImeComposing(e, createChecklistComposingRef)) return
                if (e.key === 'Enter' && newChecklistTitle.trim()) {
                  e.preventDefault()
                  props.onCreateChecklist(newChecklistTitle.trim())
                  setNewChecklistTitle('')
                }
              }}
            />
            <CButton
              color="secondary"
              variant="outline"
              size="sm"
              disabled={props.saving}
              className="text-nowrap"
              onClick={() => {
                if (newChecklistTitle.trim()) {
                  props.onCreateChecklist(newChecklistTitle.trim())
                  setNewChecklistTitle('')
                }
              }}
            >
              Tạo Checklist
            </CButton>
          </div>
        )}
      </div>
    </div>
  )
}
