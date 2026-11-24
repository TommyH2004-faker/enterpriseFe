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
  onTaskClick,
  onAddTask,
}) => {
  const dotColor = column.color || columnDotColors[column.id] || '#4f46e5'
  const colType = String((column as any).columnType ?? '').toLowerCase()
  const isDoneColumn = colType === 'done' || column.name.toLowerCase().includes('hoàn thành') || column.name.toLowerCase() === 'done'
  const wipLimit = Number((column as any).wipLimit ?? 0)
  const isWipFull = wipLimit > 0 && tasks.length >= wipLimit
  const disableAdd = isProjectExpired || isProjectReadOnly || isDoneColumn || isWipFull

  return (
    <div
      className="rounded-3 p-2 bg-light d-flex flex-column"
      style={{
        width: 300,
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
          title={wipLimit > 0 ? `Giới hạn WIP: ${tasks.length}/${wipLimit}` : undefined}
        >
          {wipLimit > 0 ? `${tasks.length}/${wipLimit}` : tasks.length}
        </CBadge>
      </div>

      {/* Droppable Task Container */}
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
            {tasks.map((task, index) => (
              <KanbanTaskCard
                key={task.id}
                task={task}
                index={index}
                members={members}
                onClick={onTaskClick}
              />
            ))}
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
                      ? 'Dự án đã quá hạn kết thúc — Tạm khóa tạo công việc'
                      : isWipFull
                        ? `Cột đã đạt giới hạn WIP (${wipLimit})`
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
