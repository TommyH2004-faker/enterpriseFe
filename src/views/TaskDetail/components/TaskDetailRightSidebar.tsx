import React from 'react'
import { CButton, CFormInput, CModal, CModalBody, CModalFooter, CModalHeader, CModalTitle, CSpinner } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilLockLocked, cilWarning } from '@coreui/icons'
import { TaskDetailResponse, UpdateTaskRequest } from 'src/types/task'
import { LabelSection } from './LabelSection'
import { TaskAssigneesSection, type TaskAssigneeOption } from './TaskAssigneesSection'
import { TaskMoveSection, type TaskMoveColumn } from './TaskMoveSection'
import { TaskWatcherSection } from './TaskWatcherSection'

const toDateOnly = (value?: string | null) => (value ? value.slice(0, 10) : '')
const getTodayLocalYmd = () => {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
const formatVnDate = (value?: string | null) => {
  const ymd = toDateOnly(value)
  if (!ymd) return '—'
  const [y, m, d] = ymd.split('-')
  return y && m && d ? `${d}/${m}/${y}` : ymd
}

interface TaskDetailRightSidebarProps {
  task: TaskDetailResponse
  draft: UpdateTaskRequest
  columns: TaskMoveColumn[]
  availableMembers: TaskAssigneeOption[]
  assigneeIds: string[]
  hasUnsavedAssignees?: boolean
  assigneeInitialized: boolean
  actionLoading: boolean
  canEditTaskFields: boolean
  canEditSchedule: boolean
  canManageAssignees?: boolean
  canMoveTask?: boolean
  isProjectManagerOrAdmin?: boolean
  isProjectReadOnly?: boolean
  isProjectPlanning?: boolean
  canCreateProjectLabel?: boolean
  canAssignLabels?: boolean
  canManageProjectLabels?: boolean
  projectLabels: any[]
  taskLabels: any[]
  onMove: (colId: string, pos: number) => void
  onPatchAndSave: (patch: Partial<UpdateTaskRequest>) => void
  onChangeAssigneeSelection: (ids: string[]) => void
  onSaveAssignees: () => Promise<void>
  onAssignLabel: (labelId: string) => void
  onRemoveLabel: (labelId: string) => void
  onCreateProjectLabel: (name: string, color: string, desc?: string) => void
  onUpdateLabel: (id: string, name: string, color: string, desc?: string) => void
  onDeleteLabel: (id: string) => void
  onFinish: () => void
}

export const TaskDetailRightSidebar: React.FC<TaskDetailRightSidebarProps> = ({
  task,
  draft,
  columns,
  availableMembers,
  assigneeIds,
  hasUnsavedAssignees,
  assigneeInitialized,
  actionLoading,
  canEditTaskFields,
  canEditSchedule,
  canManageAssignees,
  canMoveTask = true,
  isProjectManagerOrAdmin = false,
  isProjectReadOnly = false,
  isProjectPlanning = false,
  canCreateProjectLabel = true,
  canAssignLabels = true,
  canManageProjectLabels = false,
  projectLabels,
  taskLabels,
  onMove,
  onPatchAndSave,
  onChangeAssigneeSelection,
  onSaveAssignees,
  onAssignLabel,
  onRemoveLabel,
  onCreateProjectLabel,
  onUpdateLabel,
  onDeleteLabel,
  onFinish,
}) => {
  const todayLocalYmd = getTodayLocalYmd()
  const projectStartYmd = toDateOnly(task.projectStartDate)
  const projectEndYmd = toDateOnly(task.projectEndDate)
  const maxProjectDate = projectEndYmd || undefined
  const isProjectExpired = Boolean(projectEndYmd && projectEndYmd < todayLocalYmd)
  const draftStartYmd = toDateOnly(draft.startDate)
  const dueMinDate =
    [projectStartYmd, draftStartYmd].filter(Boolean).sort().pop() || undefined

  return (
    <div className="bg-light bg-opacity-50 p-3 rounded-3 border border-light d-flex flex-column gap-3">
      <TaskMoveSection
        columns={columns}
        currentColumnId={task.columnId}
        currentPosition={task.position}
        saving={actionLoading}
        isProjectManagerOrAdmin={isProjectManagerOrAdmin}
        isProjectReadOnly={isProjectReadOnly}
        isProjectPlanning={isProjectPlanning}
        canMove={canMoveTask}
        onMove={onMove}
      />

      <div>
        <div className="d-flex align-items-center justify-content-between mb-1">
          <label
            className="text-uppercase text-muted fw-bold small mb-0 d-block"
            style={{ fontSize: '11px' }}
          >
            Mức độ ưu tiên
          </label>
          {!canEditTaskFields && (
            <span
              className="text-muted small d-flex align-items-center gap-1"
              style={{ fontSize: '10px' }}
            >
              <CIcon icon={cilLockLocked} size="sm" /> Khóa
            </span>
          )}
        </div>

        <select
          className={`form-select bg-white border-0 shadow-sm fw-semibold text-dark ${
            !canEditTaskFields ? 'bg-light text-muted opacity-75' : ''
          }`}
          value={draft.priority ?? 1}
          disabled={!canEditTaskFields}
          onChange={(e) =>
            canEditTaskFields && onPatchAndSave({ priority: Number(e.target.value) })
          }
        >
          <option value={1}>Thấp</option>
          <option value={2}>Trung bình</option>
          <option value={3}>Cao</option>
        </select>
      </div>

      <TaskAssigneesSection
        members={availableMembers}
        taskAssignees={task.assignees}
        selectedIds={assigneeIds}
        initialized={assigneeInitialized}
        saving={actionLoading}
        canEdit={Boolean(canManageAssignees ?? task?.canManageAssignees ?? false) && !isProjectReadOnly}
        isCurrentUserManager={isProjectManagerOrAdmin}
        hasChanges={hasUnsavedAssignees}
        onChange={onChangeAssigneeSelection}
        onSave={onSaveAssignees}
      />

      <TaskWatcherSection taskId={task.id} />

      <div className="border-top pt-3">
        <div className="mb-2">
          <div className="d-flex align-items-center justify-content-between mb-1">
            <label
              className="text-uppercase text-muted fw-bold small mb-0"
              style={{ fontSize: '11px' }}
            >
              Ngày bắt đầu
            </label>
            {!canEditSchedule && (
              <span
                className="text-muted small d-flex align-items-center gap-1"
                style={{ fontSize: '10px' }}
              >
                <CIcon icon={cilLockLocked} size="sm" /> Khóa
              </span>
            )}
          </div>
          <CFormInput
            type="date"
            size="sm"
            value={toDateOnly(draft.startDate)}
            min={toDateOnly(task.projectStartDate)}
            max={maxProjectDate}
            disabled={!canEditSchedule}
            onChange={(e) =>
              onPatchAndSave({
                startDate: e.target.value ? `${e.target.value}T00:00:00Z` : null,
              })
            }
            className={`bg-white border-0 shadow-sm ${
              !canEditSchedule ? 'bg-light text-muted opacity-75' : ''
            }`}
            title={
              !canEditSchedule
                ? 'Chỉ Quản lý dự án hoặc Người giao việc mới có quyền thay đổi ngày bắt đầu'
                : undefined
            }
          />
        </div>

        <div>
          <div className="d-flex align-items-center justify-content-between mb-1">
            <label
              className="text-uppercase text-muted fw-bold small mb-0"
              style={{ fontSize: '11px' }}
            >
              Hạn kết thúc
            </label>
            {!canEditSchedule && (
              <span
                className="text-muted small d-flex align-items-center gap-1"
                style={{ fontSize: '10px' }}
              >
                <CIcon icon={cilLockLocked} size="sm" /> Khóa
              </span>
            )}
          </div>
          <CFormInput
            type="date"
            size="sm"
            value={toDateOnly(draft.dueDate)}
            min={dueMinDate}
            max={maxProjectDate}
            disabled={!canEditSchedule}
            onChange={(e) =>
              onPatchAndSave({
                dueDate: e.target.value ? `${e.target.value}T00:00:00Z` : null,
              })
            }
            className={`bg-white border-0 shadow-sm ${
              task.isOverdue ? 'border border-danger text-danger fw-semibold' : ''
            } ${!canEditSchedule ? 'bg-light text-muted opacity-75' : ''}`}
            title={
              !canEditSchedule
                ? 'Chỉ Quản lý dự án hoặc Người giao việc mới có quyền thay đổi hạn chót'
                : undefined
            }
          />
          {!canEditSchedule && (
            <div
              className="text-muted small mt-1 d-flex align-items-center gap-1"
              style={{ fontSize: '10px' }}
            >
              <CIcon icon={cilLockLocked} size="sm" />
              Thời hạn do Quản lý hoặc Người giao việc thiết lập.
            </div>
          )}
          {task.isOverdue && (
            <div
              className="text-danger small mt-1 d-flex align-items-center gap-1"
              style={{ fontSize: '11px' }}
            >
              <CIcon icon={cilWarning} size="sm" />
              Công việc đã quá hạn {task.daysOverdue} ngày.
            </div>
          )}
          {task.projectEndDate && (
            <div
              className={`small mt-1 ${isProjectExpired ? 'text-warning-emphasis fw-semibold' : 'text-muted'}`}
              style={{ fontSize: '10.5px' }}
            >
              {isProjectExpired
                ? `Dự án đã quá hạn ngày ${formatVnDate(task.projectEndDate)} — Quản lý dự án cần gia hạn dự án trước khi dời hạn muộn hơn.`
                : `Hạn chót dự án: ${formatVnDate(task.projectEndDate)}`}
            </div>
          )}
        </div>
      </div>

      <LabelSection
        projectLabels={projectLabels}
        taskLabels={taskLabels}
        saving={actionLoading}
        canCreate={canCreateProjectLabel}
        canAssign={canAssignLabels}
        canManageLabels={canManageProjectLabels}
        onAssign={onAssignLabel}
        onRemove={onRemoveLabel}
        onCreateProjectLabel={onCreateProjectLabel}
        onUpdateLabel={onUpdateLabel}
        onDeleteLabel={onDeleteLabel}
      />

      <div className="border-top pt-3 d-flex flex-column gap-2 mt-auto">
        <CButton
          color="primary"
          className="w-100 fw-semibold shadow-sm"
          disabled={actionLoading}
          onClick={onFinish}
        >
          {actionLoading ? <CSpinner size="sm" /> : 'Hoàn tất & Đóng'}
        </CButton>
      </div>
    </div>
  )
}

interface TaskRejectReviewModalProps {
  visible: boolean
  reason: string
  loading: boolean
  onChangeReason: (reason: string) => void
  onClose: () => void
  onConfirmReject: () => void
}

export const TaskRejectReviewModal: React.FC<TaskRejectReviewModalProps> = ({
  visible,
  reason,
  loading,
  onChangeReason,
  onClose,
  onConfirmReject,
}) => {
  return (
    <CModal visible={visible} onClose={() => !loading && onClose()} alignment="center">
      <CModalHeader>
        <CModalTitle className="text-danger fw-bold">Yêu cầu chỉnh sửa công việc</CModalTitle>
      </CModalHeader>
      <CModalBody>
        <p className="text-muted small mb-2">
          Vui lòng nhập lý do từ chối nghiệm thu để người thực hiện nắm rõ và tiếp tục hoàn thiện:
        </p>
        <textarea
          className="form-control"
          rows={4}
          value={reason}
          onChange={(e) => onChangeReason(e.target.value)}
          placeholder="Ví dụ: Chưa đạt tiêu chí nghiệm thu checklist số 2, cần bổ sung tài liệu..."
        />
      </CModalBody>
      <CModalFooter>
        <CButton color="secondary" variant="ghost" onClick={onClose} disabled={loading}>
          Hủy
        </CButton>
        <CButton
          color="danger"
          onClick={onConfirmReject}
          disabled={loading || reason.trim().length < 5}
        >
          {loading && <CSpinner size="sm" className="me-1" />}
          Xác nhận trả về Đang thực hiện
        </CButton>
      </CModalFooter>
    </CModal>
  )
}
