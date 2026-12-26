import React from 'react'
import { Droppable } from '@hello-pangea/dnd'
import { CBadge, CButton } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilPlus } from '@coreui/icons'
import { KanbanColumn, KanbanTask } from 'src/types/KanbanType/kanban'
import { KanbanTaskCard } from '../KanbanTaskCard'


interface KanbanColumnViewProps {
  column: KanbanColumn
  tasks: KanbanTask[]
  members?: Array<{ id: string; name: string; email?: string; [key: string]: any }>
  isProjectExpired?: boolean
  isProjectReadOnly?: boolean
  isProjectPlanning?: boolean
  isProjectManagerOrAdmin?: boolean
  isCurrentUserViewerOnly?: boolean
  currentUserMatchIds?: string[]
  allColumns?: Array<{ id: string; name: string }>
  onQuickMove?: (task: KanbanTask, targetColumnId: string) => void
  onTaskClick: (task: KanbanTask) => void
  onAddTask: (columnId: string) => void
}

const columnDotColors: Record<string, string> = {
  'col-todo': '#6c757d',
  'col-in-progress': '#f59e0b',
  'col-review': '#0ea5e9',
  'col-done': '#10b981',
}

export const KanbanColumnView: React.FC<KanbanColumnViewProps> = ({
  column,
  tasks,
  members = [],
  isProjectExpired = false,
  isProjectReadOnly = false,
  isProjectPlanning = false,
  isProjectManagerOrAdmin = false,
  isCurrentUserViewerOnly = false,
  currentUserMatchIds = [],
  allColumns = [],
  onQuickMove,
  onTaskClick,
  onAddTask,
}) => {
  const dotColor = column.color || columnDotColors[column.id] || '#4f46e5'
  const colType = String((column as any).columnType ?? '').toLowerCase()
  const colNameLower = column.name.toLowerCase()
  const isReviewColumn =
    colType === 'review' ||
    colType === '3' ||
    colNameLower.includes('review') ||
    colNameLower.includes('duyệt')
  const isDoneColumn =
    colType === 'done' ||
    colType === '4' ||
    colNameLower.includes('hoàn thành') ||
    colNameLower === 'done'
  const isInProgressColumn =
    colType === 'inprogress' ||
    colType === '2' ||
    colNameLower.includes('đang') ||
    colNameLower.includes('progress')
  const isTodoColumn = !isReviewColumn && !isDoneColumn && !isInProgressColumn
  const isDragLocked =
    isProjectReadOnly ||
    isCurrentUserViewerOnly ||
    (!isProjectManagerOrAdmin && isDoneColumn)
  const wipLimit = Number((column as any).wipLimit ?? 0)
  const isWipFull = wipLimit > 0 && tasks.length >= wipLimit
  const disableAdd =
    isProjectReadOnly ||
    isProjectExpired ||
    isCurrentUserViewerOnly ||
    isDoneColumn ||
    isWipFull

  const normalizedMyIds = new Set(currentUserMatchIds.map((id) => String(id).toLowerCase()))

  const canMoveTaskCard = (task: KanbanTask): boolean => {
    if (isDragLocked) return false
    if (isProjectManagerOrAdmin) return true

    const rawAssignees: string[] = []
    if (Array.isArray(task.assignees)) {
      for (const a of task.assignees as any[]) {
        const aid = a?.id || a?.userId || a?.employeeId
        if (aid) rawAssignees.push(String(aid).toLowerCase())
      }
    }
    if (Array.isArray((task as any).assigneeIds)) {
      for (const aid of (task as any).assigneeIds) {
        if (aid) rawAssignees.push(String(aid).toLowerCase())
      }
    }

    const hasAssignees = rawAssignees.length > 0
    const isAssignee = rawAssignees.some((aid) => normalizedMyIds.has(aid))
    if (isAssignee) return true

    const reporterId = String((task as any).reporterId ?? '').toLowerCase()
    const isReporter = Boolean(reporterId && normalizedMyIds.has(reporterId))
    return isReporter && !hasAssignees
  }

  return (
    <div
      className="rounded-3 p-2 bg-light d-flex flex-column"
      style={{
        width: 'clamp(268px, 82vw, 305px)',
        maxWidth: 'calc(100vw - 24px)',
        flexShrink: 0,
        backgroundColor: '#f1f3f5',
        border: '1px solid #e9ecef',
      }}
    >
      {/* Column Header */}
      <div className="d-flex justify-content-between align-items-center px-2 py-2 mb-1">
        <div className="d-flex align-items-center gap-2">
          <span
            className="rounded-circle"
            style={{ width: 10, height: 10, backgroundColor: dotColor }}
          />
          <strong className="text-dark small fw-bold">{column.name}</strong>
        </div>
        <CBadge
          color={isWipFull ? 'danger' : 'secondary'}
          className={`px-2 py-1 border ${isWipFull ? '' : 'bg-white text-secondary'}`}
          title={wipLimit > 0 ? `Giới hạn số công việc: ${tasks.length}/${wipLimit}` : undefined}
        >
          {wipLimit > 0 ? `${tasks.length}/${wipLimit}` : tasks.length}
        </CBadge>
      </div>

      {/* Droppable Task Container: không khóa câm isDropDisabled ngoài trạng thái chỉ đọc để onDragEnd hiện toast hướng dẫn rõ */}
      <Droppable droppableId={column.id} isDropDisabled={isProjectReadOnly}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className="p-1 flex-grow-1"
            style={{
              minHeight: 220,
              backgroundColor: snapshot.isDraggingOver ? 'rgba(50,31,219,0.06)' : 'transparent',
              borderRadius: 8,
              transition: 'background-color 0.15s ease',
            }}
          >
            {tasks.map((task, index) => {
              const canMoveThisTask = canMoveTaskCard(task)
              return (
                <KanbanTaskCard
                  key={task.id}
                  task={task}
                  index={index}
                  members={members}
                  isDragDisabled={!canMoveThisTask}
                  isReviewColumn={isReviewColumn}
                  isDoneColumn={isDoneColumn}
                  allColumns={allColumns}
                  currentColumnId={column.id}
                  onQuickMove={canMoveThisTask ? onQuickMove : undefined}
                  onClick={onTaskClick}
                />
              )
            })}
            {provided.placeholder}

            {/* Quick Add Task Button under the column */}
            {!isDoneColumn && (
              <CButton
                color="light"
                size="sm"
                disabled={disableAdd}
                title={
                  isProjectReadOnly
                    ? 'Dự án đang ở chế độ chỉ đọc'
                    : isProjectExpired
                      ? 'Dự án đã quá hạn — Quản lý dự án cần gia hạn dự án trước khi thêm công việc mới'
                      : isWipFull
                        ? `Cột đã đạt giới hạn tối đa (${wipLimit} công việc)`
                        : undefined
                }
                className="w-100 mt-2 text-secondary bg-white border-0 shadow-none d-flex align-items-center justify-content-center py-2 fw-medium"
                onClick={() => !disableAdd && onAddTask(column.id)}
              >
                <CIcon icon={cilPlus} className="me-1" size="sm" /> Thêm công việc
              </CButton>
            )}
          </div>
        )}
      </Droppable>
    </div>
  )
}
