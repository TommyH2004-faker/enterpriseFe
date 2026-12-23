
// import React from 'react'
// import { Draggable } from '@hello-pangea/dnd'
// import { CBadge, CFormSelect } from '@coreui/react'
// import CIcon from '@coreui/icons-react'
// import {
//   cilCalendar,
//   cilCommentSquare,
//   cilLockLocked,
//   cilPaperclip,
//   cilUser,
//   cilWarning,
// } from '@coreui/icons'
// import { KanbanTask } from 'src/types/KanbanType/kanban'

// interface KanbanTaskCardProps {
//   task: KanbanTask
//   index: number
//   members?: Array<{
//     id: string
//     name: string
//     email?: string
//     [key: string]: any
//   }>
//   isDragDisabled?: boolean
//   isReviewColumn?: boolean
//   isDoneColumn?: boolean
//   allColumns?: Array<{ id: string; name: string }>
//   currentColumnId?: string
//   onQuickMove?: (task: KanbanTask, targetColumnId: string) => void
//   onClick: (task: KanbanTask) => void
// }

// /**
//  * Backend hiện tại:
//  *
//  * Low    = 1
//  * Medium = 2
//  * High   = 3
//  *
//  * API Kanban đang trả:
//  *
//  * "Low"
//  * "Medium"
//  * "High"
//  */
// const normalizePriority = (priority: string | number): string => {
//   switch (String(priority).toLowerCase().trim()) {
//     case '1':
//     case 'low':
//       return 'low'

//     case '2':
//     case 'medium':
//       return 'medium'

//     case '3':
//     case 'high':
//       return 'high'

//     default:
//       return 'low'
//   }
// }

// const priorityColor = (priority: string | number) => {
//   switch (normalizePriority(priority)) {
//     case 'low':
//       return 'secondary'

//     case 'medium':
//       return 'info'

//     case 'high':
//       return 'warning'

//     default:
//       return 'secondary'
//   }
// }

// const priorityLabel = (priority: string | number) => {
//   switch (normalizePriority(priority)) {
//     case 'low':
//       return 'Thấp'

//     case 'medium':
//       return 'Trung bình'

//     case 'high':
//       return 'Cao'

//     default:
//       return 'Thấp'
//   }
// }

// export const KanbanTaskCard: React.FC<KanbanTaskCardProps> = ({
//   task,
//   index,
//   members = [],
//   isDragDisabled = false,
//   isReviewColumn = false,
//   isDoneColumn = false,
//   allColumns = [],
//   currentColumnId = '',
//   onQuickMove,
//   onClick,
// }) => {
  

//   // 1. Kiểm tra trực tiếp string name
//   let assigneeName: string | null =
//     (task as any)?.assigneeName ||
//     (typeof (task as any)?.assignee === 'string'
//       ? (task as any).assignee
//       : null) ||
//     null

//   // 2. Kiểm tra mảng assignees object
//   if (
//     !assigneeName &&
//     Array.isArray(task.assignees) &&
//     task.assignees.length > 0
//   ) {
//     const first = task.assignees[0] as any

//     assigneeName =
//       first.fullName ||
//       first.name ||
//       first.userName ||
//       first.email ||
//       null
//   }

//   // 3. Tra cứu theo assigneeIds / employeeIds
//   if (!assigneeName && members && members.length > 0) {
//     const rawIds =
//       (task as any)?.assigneeIds ||
//       (task as any)?.employeeIds ||
//       (Array.isArray(task.assignees)
//         ? task.assignees.map(
//             (a: any) => a?.id || a?.userId,
//           )
//         : [])

//     if (Array.isArray(rawIds) && rawIds.length > 0) {
//       const firstId = String(rawIds[0]).toLowerCase()

//       const found = members.find(
//         (m) =>
//           String(m.id).toLowerCase() === firstId ||
//           String(m.userId || '').toLowerCase() === firstId ||
//           String(m.employeeId || '').toLowerCase() === firstId,
//       )

//       if (found) {
//         assigneeName =
//           found.name ||
//           (found as any).fullName ||
//           null
//       }
//     }
//   }

//   const totalAssignees =
//     Array.isArray(task.assignees) && task.assignees.length > 0
//       ? task.assignees.length
//       : Array.isArray((task as any)?.assigneeIds)
//         ? (task as any).assigneeIds.length
//         : 0

//   const extraCount =
//     totalAssignees > 1
//       ? ` +${totalAssignees - 1}`
//       : ''

//   const displayLabel =
//     assigneeName
//       ? `${assigneeName}${extraCount}`
//       : 'Chưa giao'

//   const isFirstAssigneeFormerMember = Boolean(
//     Array.isArray(task.assignees) &&
//       task.assignees.length > 0 &&
//       (task.assignees[0] as any)?.isFormerMember,
//   )

//   const initial = assigneeName
//     ? assigneeName.trim().charAt(0).toUpperCase()
//     : null

//   return (
//     <Draggable
//       draggableId={task.id}
//       index={index}
//       isDragDisabled={isDragDisabled}
//     >
//       {(provided, snapshot) => (
//         <div
//           ref={provided.innerRef}
//           {...provided.draggableProps}
//           {...provided.dragHandleProps}
//           className="card border-0 shadow-sm mb-2 rounded-3 bg-white cursor-pointer"
//           style={{
//             ...provided.draggableProps.style,
//             opacity: snapshot.isDragging ? 0.9 : 1,
//             boxShadow: snapshot.isDragging
//               ? '0 12px 24px rgba(0,0,0,0.18)'
//               : '0 1px 3px rgba(0,0,0,0.08)',
//             transform: snapshot.isDragging
//               ? `${
//                   provided.draggableProps.style?.transform || ''
//                 } rotate(1.5deg)`
//               : provided.draggableProps.style?.transform,
//             transition:
//               'box-shadow 0.15s ease, opacity 0.15s ease',
//           }}
//           onClick={() => onClick(task)}
//         >
//           <div className="card-body p-3">

//             {/* Header: ID and Priority */}
//             <div className="d-flex justify-content-between align-items-center mb-2">
//               <span
//                 className="small text-muted font-monospace"
//                 style={{ fontSize: '11px' }}
//               >
//                 #{task.id ? task.id.slice(-6).toUpperCase() : ''}
//               </span>

//               <div className="d-flex align-items-center gap-1">
//                 {isDragDisabled && (
//                   <span
//                     className="text-muted d-inline-flex align-items-center"
//                     title={
//                       isReviewColumn
//                         ? 'Công việc đang chờ duyệt — cần Quản lý dự án phê duyệt hoặc yêu cầu sửa lại'
//                         : isDoneColumn
//                           ? 'Công việc đã hoàn thành — chỉ Quản lý dự án mới có thể mở lại'
//                           : 'Bảng công việc đang ở chế độ chỉ đọc'
//                     }
//                   >
//                     <CIcon icon={cilLockLocked} size="sm" />
//                   </span>
//                 )}
//                 {isReviewColumn && (
//                   <CBadge
//                     color="warning"
//                     className="px-2 py-1 text-dark"
//                     title="Công việc đang chờ Quản lý dự án / Quản trị viên kiểm duyệt"
//                   >
//                     Chờ duyệt
//                   </CBadge>
//                 )}
//                 <CBadge
//                   color={priorityColor(task.priority)}
//                   className="px-2 py-1"
//                 >
//                   {priorityLabel(task.priority)}
//                 </CBadge>
//               </div>
//             </div>

//             {/* Labels (tối đa 3 nhãn rồi +N) */}
//             {Array.isArray(task.labels) && task.labels.length > 0 && (() => {
//               const validLabels = task.labels.filter((lbl) => Boolean(lbl?.name?.trim()))
//               if (validLabels.length === 0) return null
//               const visibleLabels = validLabels.slice(0, 3)
//               const remainingCount = validLabels.length - visibleLabels.length
//               return (
//                 <div className="d-flex flex-wrap align-items-center gap-1 mb-2">
//                   {visibleLabels.map((lbl) => {
//                     const hex = lbl.color && /^#[0-9a-fA-F]{3,8}$/.test(lbl.color.trim())
//                       ? lbl.color.trim()
//                       : '#0d6efd'
//                     return (
//                       <span
//                         key={lbl.id}
//                         className="d-inline-flex align-items-center gap-1 rounded-pill px-2 py-0 fw-semibold"
//                         style={{
//                           fontSize: '10px',
//                           lineHeight: '18px',
//                           color: hex,
//                           backgroundColor: `${hex}18`,
//                           border: `1px solid ${hex}44`,
//                           maxWidth: 110,
//                         }}
//                         title={lbl.name}
//                       >
//                         <span
//                           className="rounded-circle flex-shrink-0"
//                           style={{ width: 6, height: 6, backgroundColor: hex }}
//                         />
//                         <span className="text-truncate">{lbl.name}</span>
//                       </span>
//                     )
//                   })}
//                   {remainingCount > 0 && (
//                     <span
//                       className="rounded-pill px-2 py-0 bg-light text-secondary border fw-semibold"
//                       style={{ fontSize: '10px', lineHeight: '18px' }}
//                       title={validLabels.slice(3).map((l) => l.name).join(', ')}
//                     >
//                       +{remainingCount}
//                     </span>
//                   )}
//                 </div>
//               )
//             })()}

//             {/* Title */}
//             <h6
//               className="fw-bold text-dark mb-1"
//               style={{
//                 display: '-webkit-box',
//                 WebkitLineClamp: 2,
//                 WebkitBoxOrient: 'vertical',
//                 overflow: 'hidden',
//                 lineHeight: 1.4,
//               }}
//             >
//               Tên công việc :{task.title}
//             </h6>

//             {/* Description */}
//             {task.description && (
//               <p
//                 className="small text-muted mb-3"
//                 style={{
//                   display: '-webkit-box',
//                   WebkitLineClamp: 2,
//                   WebkitBoxOrient: 'vertical',
//                   overflow: 'hidden',
//                   lineHeight: 1.4,
//                 }}
//               >
//                 Mô tả: {task.description}
//               </p>
//             )}
//             {/* Người tạo task */}
//             <div className="d-flex align-items-center gap-2 mt-2">
//               <span className="text-muted small">
//                 Người tạo:
//               </span>

//               <span className="text-dark small fw-semibold">
//                 {task.reporterName || 'Không xác định'}
//               </span>
//             </div>
//             {/* Footer Metadata */}
//             <div className="d-flex justify-content-between align-items-center text-muted small pt-2 border-top mt-2">

//               {/* Assignee */}
//               <div
//                 className="d-flex align-items-center gap-1 text-truncate"
//                 style={{ maxWidth: 140 }}
//               >
//                 {initial ? (
//                   <div
//                     className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold"
//                     style={{
//                       width: 22,
//                       height: 22,
//                       fontSize: 10,
//                       flexShrink: 0,
//                     }}
//                     title={displayLabel}
//                   >
//                     {initial}
//                   </div>
//                 ) : (
//                   <CIcon
//                     icon={cilUser}
//                     size="sm"
//                     className="text-secondary"
//                   />
//                 )}

//                 <span className="small text-truncate fw-medium text-dark">
//                   {displayLabel}
//                 </span>
//                 {isFirstAssigneeFormerMember && (
//                   <CBadge
//                     color="secondary"
//                     className="px-1 py-0 fw-normal flex-shrink-0"
//                     style={{ fontSize: '9px' }}
//                     title="Thành viên này đã rời dự án (lưu lịch sử công việc đã hoàn thành)"
//                   >
//                     Đã rời dự án
//                   </CBadge>
//                 )}
//               </div>

//               {/* Counters */}
//               <div className="d-flex align-items-center gap-2">

//                 {task.commentCount ? (
//                   <span className="d-inline-flex align-items-center text-secondary small">
//                     <CIcon
//                       icon={cilCommentSquare}
//                       className="me-1"
//                       size="sm"
//                     />
//                     {task.commentCount}
//                   </span>
//                 ) : null}

//                 {task.attachmentCount ? (
//                   <span className="d-inline-flex align-items-center text-secondary small">
//                     <CIcon
//                       icon={cilPaperclip}
//                       className="me-1"
//                       size="sm"
//                     />
//                     {task.attachmentCount}
//                   </span>
//                 ) : null}

//                 {task.dueDate ? (() => {
//                   const datePart = task.dueDate.slice(0, 10)
//                   const formattedDdMm = `${datePart.slice(8, 10)}/${datePart.slice(5, 7)}`
//                   const formattedFull = `${formattedDdMm}/${datePart.slice(0, 4)}`
//                   const isOverdue = !isDoneColumn && new Date(task.dueDate) < new Date()
//                   return (
//                     <span
//                       className={`d-inline-flex align-items-center small ${
//                         isOverdue ? 'text-danger fw-bold' : 'text-secondary'
//                       }`}
//                       title={
//                         isDoneColumn
//                           ? `Đã hoàn thành (hạn: ${formattedFull})`
//                           : isOverdue
//                             ? `Quá hạn: ${formattedFull}`
//                             : `Hạn chót: ${formattedFull}`
//                       }
//                     >
//                       <CIcon
//                         icon={isOverdue ? cilWarning : cilCalendar}
//                         size="sm"
//                         className="me-1"
//                       />
//                       {formattedDdMm}
//                     </span>
//                   )
//                 })() : null}

//               </div>
//             </div>

//             {onQuickMove && allColumns.length > 1 && (
//               <div
//                 className="d-md-none mt-2 pt-2 border-top"
//                 onClick={(e) => e.stopPropagation()}
//               >
//                 <CFormSelect
//                   size="sm"
//                   aria-label="Chuyển cột nhanh"
//                   disabled={isDragDisabled}
//                   value={currentColumnId}
//                   onChange={(e) => {
//                     const nextColId = e.target.value
//                     if (nextColId && nextColId !== currentColumnId) {
//                       onQuickMove(task, nextColId)
//                     }
//                   }}
//                 >
//                   {allColumns.map((col) => (
//                     <option key={col.id} value={col.id}>
//                       Chuyển tới: {col.name}
//                     </option>
//                   ))}
//                 </CFormSelect>
//               </div>
//             )}
//           </div>
//         </div>
//       )}
//     </Draggable>
//   )
// }



import React from 'react'
import { Draggable } from '@hello-pangea/dnd'
import { CBadge, CFormSelect } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import {
  cilCalendar,
  cilCommentSquare,
  cilLockLocked,
  cilPaperclip,
  cilUser,
  cilWarning,
} from '@coreui/icons'
import { KanbanTask } from 'src/types/KanbanType/kanban'
import { isDueDateOverdue } from 'src/utils/dateOverdue'

interface KanbanTaskCardProps {
  task: KanbanTask
  index: number
  members?: Array<{
    id: string
    name: string
    email?: string
    [key: string]: any
  }>
  isDragDisabled?: boolean
  isReviewColumn?: boolean
  isDoneColumn?: boolean
  allColumns?: Array<{ id: string; name: string }>
  currentColumnId?: string
  onQuickMove?: (task: KanbanTask, targetColumnId: string) => void
  onClick: (task: KanbanTask) => void
}

/**
 * Backend hiện tại:
 *
 * Low    = 1
 * Medium = 2
 * High   = 3
 *
 * API Kanban đang trả:
 *
 * "Low"
 * "Medium"
 * "High"
 */
const normalizePriority = (priority: string | number): string => {
  switch (String(priority).toLowerCase().trim()) {
    case '1':
    case 'low':
      return 'low'

    case '2':
    case 'medium':
      return 'medium'

    case '3':
    case 'high':
      return 'high'

    default:
      return 'low'
  }
}

const priorityColor = (priority: string | number) => {
  switch (normalizePriority(priority)) {
    case 'low':
      return 'secondary'

    case 'medium':
      return 'info'

    case 'high':
      return 'warning'

    default:
      return 'secondary'
  }
}

const priorityLabel = (priority: string | number) => {
  switch (normalizePriority(priority)) {
    case 'low':
      return 'Thấp'

    case 'medium':
      return 'Trung bình'

    case 'high':
      return 'Cao'

    default:
      return 'Thấp'
  }
}

export const KanbanTaskCard: React.FC<KanbanTaskCardProps> = ({
  task,
  index,
  members = [],
  isDragDisabled = false,
  isReviewColumn = false,
  isDoneColumn = false,
  allColumns = [],
  currentColumnId = '',
  onQuickMove,
  onClick,
}) => {
  

  // 1. Kiểm tra trực tiếp string name
  let assigneeName: string | null =
    (task as any)?.assigneeName ||
    (typeof (task as any)?.assignee === 'string'
      ? (task as any).assignee
      : null) ||
    null

  // 2. Kiểm tra mảng assignees object
  if (
    !assigneeName &&
    Array.isArray(task.assignees) &&
    task.assignees.length > 0
  ) {
    const first = task.assignees[0] as any

    assigneeName =
      first.fullName ||
      first.name ||
      first.userName ||
      first.email ||
      null
  }

  // 3. Tra cứu theo assigneeIds / employeeIds
  if (!assigneeName && members && members.length > 0) {
    const rawIds =
      (task as any)?.assigneeIds ||
      (task as any)?.employeeIds ||
      (Array.isArray(task.assignees)
        ? task.assignees.map(
            (a: any) => a?.id || a?.userId,
          )
        : [])

    if (Array.isArray(rawIds) && rawIds.length > 0) {
      const firstId = String(rawIds[0]).toLowerCase()

      const found = members.find(
        (m) =>
          String(m.id).toLowerCase() === firstId ||
          String(m.userId || '').toLowerCase() === firstId ||
          String(m.employeeId || '').toLowerCase() === firstId,
      )

      if (found) {
        assigneeName =
          found.name ||
          (found as any).fullName ||
          null
      }
    }
  }

  const totalAssignees =
    Array.isArray(task.assignees) && task.assignees.length > 0
      ? task.assignees.length
      : Array.isArray((task as any)?.assigneeIds)
        ? (task as any).assigneeIds.length
        : 0

  const extraCount =
    totalAssignees > 1
      ? ` +${totalAssignees - 1}`
      : ''

  const displayLabel =
    assigneeName
      ? `${assigneeName}${extraCount}`
      : 'Chưa giao'

  const isFirstAssigneeFormerMember = Boolean(
    Array.isArray(task.assignees) &&
      task.assignees.length > 0 &&
      (task.assignees[0] as any)?.isFormerMember,
  )

  const initial = assigneeName
    ? assigneeName.trim().charAt(0).toUpperCase()
    : null

  return (
    <Draggable
      draggableId={task.id}
      index={index}
      isDragDisabled={isDragDisabled}
    >
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className="card border-0 shadow-sm mb-2 rounded-3 bg-white cursor-pointer"
          style={{
            ...provided.draggableProps.style,
            opacity: snapshot.isDragging ? 0.9 : 1,
            boxShadow: snapshot.isDragging
              ? '0 12px 24px rgba(0,0,0,0.18)'
              : '0 1px 3px rgba(0,0,0,0.08)',
            transform: snapshot.isDragging
              ? `${
                  provided.draggableProps.style?.transform || ''
                } rotate(1.5deg)`
              : provided.draggableProps.style?.transform,
            transition:
              'box-shadow 0.15s ease, opacity 0.15s ease',
          }}
          onClick={() => onClick(task)}
        >
          <div className="card-body p-3">

            {/* Header: ID and Priority */}
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span
                className="small text-muted font-monospace"
                style={{ fontSize: '11px' }}
              >
                Mã: #{task.id ? task.id.slice(-6).toUpperCase() : ''}
              </span>

              <div className="d-flex align-items-center gap-1">
                {isDragDisabled && (
                  <span
                    className="text-muted d-inline-flex align-items-center"
                    title={
                      isReviewColumn
                        ? 'Công việc đang chờ duyệt — cần Quản lý dự án phê duyệt hoặc yêu cầu sửa lại'
                        : isDoneColumn
                          ? 'Công việc đã hoàn thành — chỉ Quản lý dự án mới có thể mở lại'
                          : 'Bảng công việc đang ở chế độ chỉ đọc'
                    }
                  >
                    <CIcon icon={cilLockLocked} size="sm" />
                  </span>
                )}
                {isReviewColumn && (
                  <CBadge
                    color="warning"
                    className="px-2 py-1 text-dark"
                    title="Công việc đang chờ Quản lý dự án / Quản trị viên kiểm duyệt"
                  >
                    Chờ duyệt
                  </CBadge>
                )}
                <CBadge
                  color={priorityColor(task.priority)}
                  className="px-2 py-1"
                >
                  Ưu tiên: {priorityLabel(task.priority)}
                </CBadge>
              </div>
            </div>

            {/* Title */}
            <h6
              className="fw-bold text-dark mb-1"
              style={{
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
                lineHeight: 1.4,
              }}
              title={task.title}
            >
              {task.title}
            </h6>

            {/* Labels: hiển thị gọn bên dưới tiêu đề */}
            {Array.isArray(task.labels) && task.labels.length > 0 && (() => {
              const validLabels = task.labels.filter((lbl) => Boolean(lbl?.name?.trim()))
              if (validLabels.length === 0) return null

              const visibleLabels = validLabels.slice(0, 3)
              const remainingCount = validLabels.length - visibleLabels.length

              return (
                <div className="d-flex flex-wrap align-items-center gap-1 mt-2 mb-2">
                  {visibleLabels.map((lbl) => {
                    const hex =
                      lbl.color && /^#[0-9a-fA-F]{3,8}$/.test(lbl.color.trim())
                        ? lbl.color.trim()
                        : '#0d6efd'

                    return (
                      <span
                        key={lbl.id}
                        className="d-inline-flex align-items-center rounded-pill px-2 py-1 fw-medium"
                        style={{
                          fontSize: '10px',
                          lineHeight: 1.2,
                          color: hex,
                          backgroundColor: `${hex}14`,
                          maxWidth: 120,
                          whiteSpace: 'nowrap',
                        }}
                        title={lbl.name}
                      >
                        <span className="text-truncate">{lbl.name}</span>
                      </span>
                    )
                  })}

                  {remainingCount > 0 && (
                    <span
                      className="rounded-pill px-2 py-1 bg-light text-secondary fw-medium"
                      style={{ fontSize: '10px', lineHeight: 1.2 }}
                      title={validLabels.slice(3).map((label) => label.name).join(', ')}
                    >
                      +{remainingCount}
                    </span>
                  )}
                </div>
              )
            })()}


            {/* Description */}
            {task.description && (
              <p
                className="small text-muted mb-3"
                style={{
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  lineHeight: 1.4,
                }}
              >
                Mô tả: {task.description}
              </p>
            )}
            {/* Người tạo task */}
            <div className="d-flex align-items-center gap-2 mt-2">
              <span className="text-muted small">
                Người tạo:
              </span>

              <span className="text-dark small fw-semibold">
                {task.reporterName || 'Không xác định'}
              </span>
            </div>
            {/* Footer Metadata */}
            <div className="d-flex justify-content-between align-items-center text-muted small pt-2 border-top mt-2">

              {/* Assignee */}
              <div
                className="d-flex align-items-center gap-1 text-truncate"
                style={{ maxWidth: 155 }}
                title={`Người thực hiện: ${displayLabel}`}
              >
                {initial ? (
                  <div
                    className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold"
                    style={{
                      width: 22,
                      height: 22,
                      fontSize: 10,
                      flexShrink: 0,
                    }}
                    title={displayLabel}
                  >
                    {initial}
                  </div>
                ) : (
                  <CIcon
                    icon={cilUser}
                    size="sm"
                    className="text-secondary"
                  />
                )}

                <span className="small text-truncate fw-medium text-dark">
                  {displayLabel}
                </span>
                {isFirstAssigneeFormerMember && (
                  <CBadge
                    color="secondary"
                    className="px-1 py-0 fw-normal flex-shrink-0"
                    style={{ fontSize: '9px' }}
                    title="Thành viên này đã rời dự án (lưu lịch sử công việc đã hoàn thành)"
                  >
                    Đã rời dự án
                  </CBadge>
                )}
              </div>

              {/* Counters */}
              <div className="d-flex align-items-center gap-2">

                {task.commentCount ? (
                  <span
                    className="d-inline-flex align-items-center text-secondary small"
                    title={`${task.commentCount} bình luận`}
                  >
                    <CIcon
                      icon={cilCommentSquare}
                      className="me-1"
                      size="sm"
                    />
                    {task.commentCount}
                  </span>
                ) : null}

                {task.attachmentCount ? (
                  <span
                    className="d-inline-flex align-items-center text-secondary small"
                    title={`${task.attachmentCount} tệp đính kèm`}
                  >
                    <CIcon
                      icon={cilPaperclip}
                      className="me-1"
                      size="sm"
                    />
                    {task.attachmentCount}
                  </span>
                ) : null}

                {task.dueDate ? (() => {
                  const datePart = task.dueDate.slice(0, 10)
                  const formattedDdMm = `${datePart.slice(8, 10)}/${datePart.slice(5, 7)}`
                  const formattedFull = `${formattedDdMm}/${datePart.slice(0, 4)}`
                  const isOverdue = isDueDateOverdue(task.dueDate, isDoneColumn)
                  return (
                    <span
                      className={`d-inline-flex align-items-center small ${
                        isOverdue ? 'text-danger fw-bold' : 'text-secondary'
                      }`}
                      title={
                        isDoneColumn
                          ? `Đã hoàn thành (hạn: ${formattedFull})`
                          : isOverdue
                            ? `Quá hạn: ${formattedFull}`
                            : `Hạn chót: ${formattedFull}`
                      }
                    >
                      <CIcon
                        icon={isOverdue ? cilWarning : cilCalendar}
                        size="sm"
                        className="me-1"
                      />
                      {isOverdue ? `Quá hạn ${formattedDdMm}` : `Hạn ${formattedDdMm}`}
                    </span>
                  )
                })() : null}

              </div>
            </div>

            {onQuickMove && allColumns.length > 1 && (
              <div
                className="d-md-none mt-2 pt-2 border-top"
                onClick={(e) => e.stopPropagation()}
              >
                <CFormSelect
                  size="sm"
                  aria-label="Chuyển cột nhanh"
                  disabled={isDragDisabled}
                  value={currentColumnId}
                  onChange={(e) => {
                    const nextColId = e.target.value
                    if (nextColId && nextColId !== currentColumnId) {
                      onQuickMove(task, nextColId)
                    }
                  }}
                >
                  {allColumns.map((col) => (
                    <option key={col.id} value={col.id}>
                      Chuyển tới: {col.name}
                    </option>
                  ))}
                </CFormSelect>
              </div>
            )}
          </div>
        </div>
      )}
    </Draggable>
  )
}


