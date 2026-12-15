import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  CAlert,
  CButton,
  CFormInput,
  CFormLabel,
  CFormSelect,
  CFormTextarea,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
} from '@coreui/react'
import toast from 'react-hot-toast'
import { KanbanColumn } from 'src/types/KanbanType/kanban'
import { CreateTaskAssigneesField } from './create-task/CreateTaskAssigneesField'
import { CreateTaskLabelsField } from './create-task/CreateTaskLabelsField'
import { CreateTaskMetaFields } from './create-task/CreateTaskMetaFields'

export interface TaskMemberOption {
  id: string
  userId?: string
  employeeId?: string
  name: string
  email: string
  role?: string
  projectRole?: string
  isProjectManager?: boolean
  isDepartmentManager?: boolean
}

export interface TaskLabelOption {
  id: string
  name: string
  color?: string
}

const isTodoColumn = (col: KanbanColumn): boolean => {
  const type = String(col.columnType ?? '').toLowerCase()
  return type === 'todo' || type === '1'
}

const isInitialCreateColumn = (col: KanbanColumn): boolean => {
  const type = String(col.columnType ?? '').toLowerCase()
  return isTodoColumn(col) || type === 'inprogress' || type === 'in_progress' || type === '2'
}

interface CreateTaskModalProps {
  visible: boolean
  columns: KanbanColumn[]
  defaultColumnId?: string
  projectId: string
  boardId: string
  projectStartDate?: string | null
  projectEndDate?: string | null
  isProjectPlanning?: boolean
  members?: TaskMemberOption[]
  labels?: TaskLabelOption[]
  isCurrentUserManager?: boolean
  allowProjectSwitch?: boolean
  projects?: Array<{ id: string; name: string }>
  boards?: Array<{ id: string; name: string }>
  onProjectChange?: (projectId: string) => void
  onBoardChange?: (boardId: string) => void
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
  }) => Promise<void> | void
}

export const CreateTaskModal: React.FC<CreateTaskModalProps> = ({
  visible,
  columns = [],
  defaultColumnId,
  projectId,
  boardId,
  projectStartDate,
  projectEndDate,
  isProjectPlanning = false,
  members = [],
  labels = [],
  isCurrentUserManager = false,
  allowProjectSwitch = false,
  projects = [],
  boards = [],
  onProjectChange,
  onBoardChange,
  onClose,
  onCreateLabel,
  onSubmit,
}) => {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState(1)
  const [taskType, setTaskType] = useState(1)
  const [columnId, setColumnId] = useState('')
  const [startDate, setStartDate] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [assigneeIds, setAssigneeIds] = useState<string[]>([])
  const [labelIds, setLabelIds] = useState<string[]>([])
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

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
  const wasVisibleRef = useRef(false)

  useEffect(() => {
    if (visible && !wasVisibleRef.current) {
      wasVisibleRef.current = true
      const todoCol = createColumns.find(isTodoColumn) || createColumns[0]
      if (isProjectPlanning) {
        setColumnId(selectableCreateColumns.find(isTodoColumn)?.id || '')
      } else {
        const preferred = selectableCreateColumns.find((c) => c.id === defaultColumnId)
        setColumnId(preferred?.id || todoCol?.id || '')
      }
      setTitle('')
      setDescription('')
      setPriority(1)
      setTaskType(1)
      setStartDate('')
      setDueDate('')
      setAssigneeIds([])
      setLabelIds([])
      setError('')
    } else if (!visible && wasVisibleRef.current) {
      wasVisibleRef.current = false
    }
  }, [visible, defaultColumnId, createColumns, selectableCreateColumns, isProjectPlanning])

  const handleAssigneeChange = (memberId: string) => {
    setAssigneeIds((current) =>
      current.includes(memberId) ? current.filter((id) => id !== memberId) : [...current, memberId],
    )
  }

  const handleLabelToggle = (labelId: string) => {
    setLabelIds((current) =>
      current.includes(labelId) ? current.filter((id) => id !== labelId) : [...current, labelId],
    )
  }

  const failValidation = (msg: string) => {
    setError(msg)
    toast.error(msg)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!projectId) return failValidation('Vui lòng chọn dự án.')
    if (!boardId) return failValidation('Vui lòng chọn bảng công việc.')
    if (!selectableCreateColumns.some((column) => column.id === columnId)) {
      return failValidation('Vui lòng chọn cột Cần làm hoặc Đang thực hiện để tạo công việc.')
    }
    if (!title.trim()) return failValidation('Vui lòng nhập tiêu đề công việc.')
    if (startDate && dueDate && dueDate < startDate) {
      return failValidation('Hạn hoàn thành không được trước ngày bắt đầu.')
    }
    if (projectEndDate && dueDate && dueDate > projectEndDate.slice(0, 10)) {
      return failValidation(
        `Hạn hoàn thành (${dueDate}) không được vượt quá ngày kết thúc của dự án (${projectEndDate.slice(0, 10)}). Công việc không thể kéo dài hơn dự án.`,
      )
    }
    if (projectStartDate && startDate && startDate < projectStartDate.slice(0, 10)) {
      return failValidation(
        `Ngày bắt đầu (${startDate}) không thể sớm hơn ngày bắt đầu của dự án (${projectStartDate.slice(0, 10)}).`,
      )
    }
    if (dueDate && dueDate < today) return failValidation('Hạn hoàn thành không được ở trong quá khứ.')
    if (startDate && startDate < today) return failValidation('Ngày bắt đầu không được ở trong quá khứ.')

    try {
      setSubmitting(true)
      await onSubmit({
        projectId,
        boardId,
        columnId,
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
      })
    } catch (err: any) {
      const errorMsg =
        err?.response?.data?.message ||
        err?.message ||
        'Không thể tạo công việc. Vui lòng kiểm tra lại thời gian hoặc thông tin đã nhập.'
      setError(errorMsg)
      if (!err?._toastShown) {
        toast.error(errorMsg, { id: `create-task-err-${errorMsg}` })
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <CModal visible={visible} onClose={onClose} alignment="center" size="lg">
      <CModalHeader>
        <CModalTitle className="fw-bold">Thêm công việc mới</CModalTitle>
      </CModalHeader>

      <form onSubmit={handleSubmit}>
        <CModalBody className="p-4">
          {error && (
            <CAlert color="danger" className="d-flex align-items-center mb-3 py-2 px-3">
              <div className="fw-semibold small">{error}</div>
            </CAlert>
          )}

          {allowProjectSwitch && (
            <div className="row g-3 mb-3">
              <div className="col-md-6">
                <CFormLabel className="fw-semibold text-dark">Thuộc dự án *</CFormLabel>
                <CFormSelect
                  value={projectId}
                  onChange={(e) => onProjectChange?.(e.target.value)}
                  className="bg-light"
                >
                  <option value="">-- Chọn dự án --</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </CFormSelect>
              </div>
              <div className="col-md-6">
                <CFormLabel className="fw-semibold text-dark">Thuộc bảng công việc *</CFormLabel>
                <CFormSelect
                  value={boardId}
                  onChange={(e) => onBoardChange?.(e.target.value)}
                  className="bg-light"
                  disabled={!projectId || boards.length === 0}
                >
                  <option value="">{boards.length === 0 ? 'Chưa có bảng công việc' : '-- Chọn bảng --'}</option>
                  {boards.map((board) => (
                    <option key={board.id} value={board.id}>
                      {board.name}
                    </option>
                  ))}
                </CFormSelect>
              </div>
            </div>
          )}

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
            <div className="text-muted small mt-1">
              {isProjectPlanning
                ? 'Dự án đang ở giai đoạn Lên kế hoạch nên công việc mới được chuẩn bị ở cột Cần làm.'
                : 'Công việc mới chỉ được tạo ở cột Cần làm hoặc Đang thực hiện; các cột Chờ duyệt và Hoàn thành dùng sau khi tạo.'}
            </div>
          </div>

          <div className="mb-3">
            <CFormLabel className="fw-semibold text-dark">Tiêu đề công việc *</CFormLabel>
            <CFormInput
              placeholder="VD: Thiết kế giao diện trang chủ..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
          </div>

          <div className="mb-3">
            <CFormLabel className="fw-semibold text-dark">Mô tả công việc</CFormLabel>
            <CFormTextarea
              rows={3}
              placeholder="Chi tiết yêu cầu, phạm vi và mục tiêu hoàn thành..."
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
            onToggleMember={handleAssigneeChange}
          />

          <CreateTaskLabelsField
            labels={safeLabels}
            selectedIds={labelIds}
            onToggleLabel={handleLabelToggle}
            onCreateLabel={onCreateLabel}
          />
        </CModalBody>

        <CModalFooter>
          <CButton color="light" className="border px-3" onClick={onClose} type="button">
            Hủy
          </CButton>
          <CButton
            color="primary"
            className="px-4 fw-semibold"
            type="submit"
            disabled={safeColumns.length === 0 || submitting}
          >
            {submitting ? 'Đang tạo...' : 'Tạo công việc'}
          </CButton>
        </CModalFooter>
      </form>
    </CModal>
  )
}

export default CreateTaskModal
