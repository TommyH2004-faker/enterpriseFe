import React, { useEffect, useState } from 'react'

export interface TaskMoveColumn {
  id: string
  name: string
  columnType?: string | number
}

interface TaskMoveSectionProps {
  columns: TaskMoveColumn[]
  currentColumnId: string
  currentPosition: number
  saving: boolean
  isProjectManagerOrAdmin?: boolean
  isProjectReadOnly?: boolean
  isProjectPlanning?: boolean
  canMove?: boolean
  onMove: (columnId: string, position: number) => void
}

const classifyColumn = (col?: TaskMoveColumn): 'todo' | 'inprogress' | 'review' | 'done' => {
  const t = String(col?.columnType ?? '').toLowerCase()
  const n = String(col?.name ?? '').toLowerCase()
  if (t === 'done' || t === '4' || n.includes('hoàn thành') || n === 'done') return 'done'
  if (t === 'review' || t === '3' || n.includes('review') || n.includes('duyệt')) return 'review'
  if (t === 'inprogress' || t === '2' || n.includes('đang') || n.includes('progress')) return 'inprogress'
  return 'todo'
}

export const TaskMoveSection: React.FC<TaskMoveSectionProps> = ({
  columns,
  currentColumnId,
  currentPosition,
  saving,
  isProjectManagerOrAdmin = false,
  isProjectReadOnly = false,
  isProjectPlanning = false,
  canMove = true,
  onMove,
}) => {
  const [columnId, setColumnId] = useState(currentColumnId)
  useEffect(() => {
    setColumnId(currentColumnId)
  }, [currentColumnId])

  const currentCol = columns.find((c) => c.id === currentColumnId)
  const currentKind = classifyColumn(currentCol)

  // Khóa nếu không có quyền di chuyển việc này; Employee bị khóa ở Done (Todo/InProgress/Review kéo qua lại tự do)
  const isSelectLocked =
    saving ||
    isProjectReadOnly ||
    !canMove ||
    (!isProjectManagerOrAdmin && currentKind === 'done')

  const isTargetDisabled = (col: TaskMoveColumn): boolean => {
    if (col.id === currentColumnId) return false
    const targetKind = classifyColumn(col)

    // Không cho nhảy cóc thẳng lên Done khi chưa ở Review
    if (targetKind === 'done' && currentKind !== 'review') return true

    if (!isProjectManagerOrAdmin) {
      if (targetKind === 'done') return true
      if (currentKind === 'done') return true
    } else {
      // PM/Admin tại Done: Reopen chỉ về InProgress
      if (currentKind === 'done' && targetKind !== 'inprogress') return true
    }

    return false
  }

  return (
    <div>
      <label className="text-uppercase text-muted fw-bold small mb-1 d-block" style={{ fontSize: '11px' }}>
        Trạng thái hiện tại
      </label>
      <select
        value={columnId}
        onChange={(e) => {
          setColumnId(e.target.value)
          onMove(e.target.value, currentPosition)
        }}
        disabled={isSelectLocked}
        className="form-select bg-white border-0 shadow-sm fw-semibold text-dark"
      >
        {columns.map((col) => (
          <option key={col.id} value={col.id} disabled={isTargetDisabled(col)}>
            {col.name}
          </option>
        ))}
      </select>
      {!isProjectReadOnly && !canMove && (
        <div className="text-muted small mt-1" style={{ fontSize: '11px' }}>
          Chỉ người được giao thực hiện, Quản lý dự án hoặc Quản trị viên mới được đổi trạng thái công việc này.
        </div>
      )}
      {canMove && !isProjectManagerOrAdmin && currentKind === 'done' && (
        <div className="text-muted small mt-1" style={{ fontSize: '11px' }}>
          Công việc đã hoàn thành và bị khóa chuyển trạng thái.
        </div>
      )}
    </div>
  )
}