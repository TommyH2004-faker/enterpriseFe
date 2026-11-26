
import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CBadge, CButton, CCol, CFormInput, CModal, CModalBody, CModalFooter, CModalHeader, CModalTitle, CRow, CSpinner } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilTask, cilFolder, cilViewColumn, cilArrowRight, cilWarning, cilCheckCircle, cilLockLocked } from '@coreui/icons'
import toast from 'react-hot-toast'
import taskService from 'src/services/taskService'
import { authStorage } from 'src/services/authStorage'

import { useTaskDetail } from '../hooks/useTaskDetail'
import {
  PROJECT_REALTIME_CHANGED_EVENT,
  ProjectRealtimePayload,
} from 'src/hooks/useNotificationConnection'
import { ActivitySection } from './ActivitySection'
import { AttachmentSection } from './AttachmentSection'
import { ChecklistSection } from './ChecklistSection'
import { CommentSection } from './CommentSection'
import { LabelSection } from './LabelSection'
import { TaskAssigneesSection, type TaskAssigneeOption } from './TaskAssigneesSection'
import { TaskDetailOverview } from './TaskDetailOverview'
import { TaskWatcherSection } from './TaskWatcherSection'
import ToastAlert from 'src/components/ToastAlert'
import { TaskMoveSection, type TaskMoveColumn } from './TaskMoveSection'
import { TaskAIAssistantModal } from './TaskAIAssistantModal'
import { UpdateTaskRequest } from 'src/types/task'

export interface TaskDetailModalProps {
  visible: boolean
  taskId: string | null
  projectId: string
  columns: TaskMoveColumn[]
  members: TaskAssigneeOption[]
  initialAssigneeIds?: string[]
  onClose: () => void
  onNavigateToKanban?: () => void
  onChanged?: () => void | Promise<void>
}

const EMPTY_DRAFT: UpdateTaskRequest = {
  title: '',
  description: '',
  priority: 1,
  startDate: null,
  dueDate: null,
}

const normalizePriority = (priority: string | number): number => {
  switch (String(priority).toLowerCase()) {
    case '1':
    case 'low':
      return 1
    case '2':
    case 'medium':
      return 2
    case '3':
    case 'high':
      return 3
    default:
      return 1
  }
}

const toDateOnly = (value?: string | null) => (value ? value.slice(0, 10) : '')

const sameIds = (a: string[], b: string[]) =>
  [...a].sort().join(',') === [...b].sort().join(',')

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({
  visible, taskId, projectId, columns, members, initialAssigneeIds, onClose, onNavigateToKanban, onChanged,
}) => {
  const navigate = useNavigate()
  const {
    task, checklists, comments, attachments, projectLabels, taskLabels, projectMembers, activities,
    assigneeIds, assigneeInitialized, loading, actionLoading, error,
    silentRefresh,
    updateTask, updateAssignees, updateAssigneeSelection, moveTask,
    createChecklist, updateChecklist, deleteChecklist, completeChecklist,
    createChecklistItem, updateChecklistItem, deleteChecklistItem, completeChecklistItem, changeChecklistItemOrder,
    createComment, updateComment, deleteComment, uploadAttachment, deleteAttachment,
    createProjectLabel, updateLabel, deleteLabel, assignTaskLabel, removeTaskLabel,
  } = useTaskDetail({
    taskId: visible ? taskId : null,
    projectId: visible ? projectId : null,
    initialAssigneeIds,
    onChanged,
  })

  const availableMembers = React.useMemo(() => {
    if (members && members.length > 0) return members
    return (projectMembers || []).map((m: any) => ({
      id: m.id || m.userId || m.employeeId,
      name: m.name || m.fullName || m.email || 'Thành viên',
    }))
  }, [members, projectMembers])

  const [draft, setDraft] = useState<UpdateTaskRequest>(EMPTY_DRAFT)
  const [approvalLoading, setApprovalLoading] = useState(false)
  const [rejectModalVisible, setRejectModalVisible] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [aiModalVisible, setAiModalVisible] = useState(false)

  // Danh sách assignee đã lưu ở server (dùng để biết có thay đổi chưa lưu hay không)
  const savedAssigneeIds = useRef<string[]>([])

  // Nạp draft khi task thay đổi
  useEffect(() => {
    if (!task) return
    setDraft({
      title: task.title,
      description: task.description,
      priority: normalizePriority(task.priority),
      startDate: task.startDate,
      dueDate: task.dueDate,
    })
  }, [task])

  // Ghi nhận danh sách assignee gốc khi vừa nạp xong
  useEffect(() => {
    if (assigneeInitialized) {
      savedAssigneeIds.current = [...assigneeIds]
    }
    // Chỉ chạy khi nạp xong / đổi task, không chạy khi người dùng đang chọn
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assigneeInitialized, task?.id])

  // Reset khi đóng modal
  useEffect(() => {
    if (!visible) {
      savedAssigneeIds.current = []
    }
  }, [visible])

  // Đồng bộ Realtime ngay trong cửa sổ chi tiết khi đồng nghiệp bình luận / sửa checklist / sửa task
  useEffect(() => {
    if (!visible || !taskId || !projectId) return
    let timer: number | null = null

    const handleRealtime = (e: Event) => {
      const detail = (e as CustomEvent<ProjectRealtimePayload>).detail
      if (!detail || detail.projectId?.toLowerCase() !== projectId.toLowerCase()) return
      if (detail.taskId && detail.taskId.toLowerCase() !== taskId.toLowerCase()) return

      if (timer) window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        void silentRefresh()
      }, 200)
    }

    window.addEventListener(PROJECT_REALTIME_CHANGED_EVENT, handleRealtime)
    return () => {
      if (timer) window.clearTimeout(timer)
      window.removeEventListener(PROJECT_REALTIME_CHANGED_EVENT, handleRealtime)
    }
  }, [visible, taskId, projectId, silentRefresh])

  const isAssigneeDirty = () =>
    assigneeInitialized && !sameIds(assigneeIds, savedAssigneeIds.current)

  /** Lưu thông tin task từ một draft cụ thể (luôn dùng giá trị mới nhất, không dùng state cũ). */
  const saveTask = async (source: UpdateTaskRequest): Promise<boolean> => {
    const title = source.title?.trim() ?? ''
    if (!title) {
      toast.error('Tiêu đề không được để trống.')
      return false
    }

    if (source.startDate && source.dueDate && source.dueDate < source.startDate) {
      toast.error('Hạn kết thúc phải sau ngày bắt đầu.')
      return false
    }

    try {
      await updateTask({
        title,
        description: source.description,
        priority: source.priority ?? 1,
        startDate: source.startDate ?? null,
        dueDate: source.dueDate ?? null,
      })
      return true
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ||
          err?.response?.data?.error?.description ||
          'Không thể cập nhật công việc.',
      )
      return false
    }
  }

  const handleSaveAssignees = async (): Promise<boolean> => {
    try {
      await updateAssignees()
      savedAssigneeIds.current = [...assigneeIds]
      toast.success('Đã cập nhật người thực hiện thành công')
      return true
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể cập nhật người thực hiện.')
      return false
    }
  }

  const canEditTaskFields = task?.canManageSchedule ?? task?.canManageAssignees ?? false
  const canEditSchedule = canEditTaskFields

  const currentUserId = authStorage.getCurrentUserId()?.toLowerCase() ?? ''
  const isCurrentUserAssignee =
    Boolean(currentUserId) &&
    assigneeIds.some((id) => id.toLowerCase() === currentUserId)
  const isCurrentUserAdmin = authStorage.isAdmin()
  const isCurrentUserReporter =
    Boolean(currentUserId) &&
    Boolean(task?.reporterId) &&
    task!.reporterId.toLowerCase() === currentUserId

  // Đồng bộ quy tắc chống tự duyệt: Reporter đồng thời là Assignee (không phải Admin/PM) sẽ không thấy nút phê duyệt
  const canReviewApprove =
    canEditTaskFields &&
    !(isCurrentUserAssignee && isCurrentUserReporter && !isCurrentUserAdmin && !(task as any)?.isProjectManager)

  /** Đổi 1 field rồi lưu ngay với draft mới nhất. */
  const patchAndSave = async (patch: Partial<UpdateTaskRequest>) => {
    if (!canEditTaskFields) {
      toast.error('Chỉ Quản lý dự án, Người giao việc hoặc Quản trị viên mới có quyền chỉnh sửa thông tin công việc.')
      return
    }
    const next = { ...draft, ...patch }
    setDraft(next)
    await saveTask(next)
  }

  const handleFinish = async () => {
    if (canEditTaskFields) {
      const taskOk = await saveTask(draft)
      if (!taskOk) return
    }

    if (canEditTaskFields && isAssigneeDirty()) {
      const assigneeOk = await handleSaveAssignees()
      if (!assigneeOk) return // lỗi thì giữ modal mở để người dùng thấy
    }

    onClose()
  }

  const currentColumnName = columns.find((c) => c.id === task?.columnId)?.name || 'Board'

  const isReviewStatus =
    task?.status === 3 ||
    String(task?.status).toLowerCase() === 'review' ||
    currentColumnName.toLowerCase().includes('review') ||
    currentColumnName.toLowerCase().includes('duyệt')

  const isTaskDone =
    task?.status === 4 ||
    String(task?.status ?? '').toLowerCase() === 'done'

  const handleApprove = async () => {
    if (!task) return
    try {
      setApprovalLoading(true)
      await taskService.approveReview(task.id)
      toast.success('Phê duyệt thành công! Công việc đã chuyển sang Hoàn thành.')
      await silentRefresh()
      await onChanged?.()
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ||
          err?.response?.data?.error?.description ||
          'Không thể phê duyệt công việc.',
      )
    } finally {
      setApprovalLoading(false)
    }
  }

  const handleReject = async () => {
    if (!task) return
    if (rejectReason.trim().length < 5) {
      toast.error('Lý do yêu cầu chỉnh sửa phải có ít nhất 5 ký tự.')
      return
    }
    try {
      setApprovalLoading(true)
      await taskService.rejectReview(task.id, rejectReason.trim())
      toast.success('Đã yêu cầu chỉnh sửa! Công việc đã quay về Đang thực hiện.')
      setRejectModalVisible(false)
      setRejectReason('')
      await silentRefresh()
      await onChanged?.()
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ||
          err?.response?.data?.error?.description ||
          'Không thể yêu cầu chỉnh sửa.',
      )
    } finally {
      setApprovalLoading(false)
    }
  }

  return (
    <>
      <CModal visible={visible} onClose={onClose} size="xl" alignment="center" backdrop="static">
      {task && (
        <CModalHeader className="border-bottom-0 pb-0 pt-3 px-4">
          <CModalTitle className="d-flex align-items-center w-100 gap-2 flex-wrap">
            <div
              className="p-2 rounded-3 bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center"
              style={{ width: 38, height: 38 }}
            >
              <CIcon icon={cilTask} />
            </div>
            <div className="flex-grow-1 min-w-0">
              <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
                <span className="badge bg-light text-secondary border font-monospace small">
                  #{task.id ? task.id.slice(0, 6).toUpperCase() : 'N/A'}
                </span>
                {task.projectName && (
                  <span className="badge bg-light text-dark border d-flex align-items-center gap-1 small">
                    <CIcon icon={cilFolder} size="sm" className="text-primary" />
                    {task.projectName}
                  </span>
                )}
                <span className="text-muted small">trong cột</span>
                <CBadge color="primary" shape="rounded-pill" className="px-2 py-1">
                  {currentColumnName}
                </CBadge>
                {task.isOverdue && (
                  <CBadge color="danger" shape="rounded-pill" className="px-2 py-1 d-flex align-items-center gap-1">
                    <CIcon icon={cilWarning} size="sm" />
                    Quá hạn {task.daysOverdue && task.daysOverdue > 0 ? `${task.daysOverdue} ngày` : ''}
                  </CBadge>
                )}
                {task.isCompletedLate && (
                  <CBadge color="warning" shape="rounded-pill" className="px-2 py-1 text-dark">
                    Hoàn thành trễ {task.daysLate && task.daysLate > 0 ? `${task.daysLate} ngày` : ''}
                  </CBadge>
                )}
              </div>
            </div>
            <div className="d-flex align-items-center gap-2 me-4">
              <CButton
                color="info"
                variant="outline"
                size="sm"
                className="d-flex align-items-center gap-1 rounded-pill px-3 py-1 fw-semibold text-dark border-info"
                onClick={() => setAiModalVisible(true)}
                title="Sử dụng trí tuệ nhân tạo để phân rã checklist hoặc tóm tắt thảo luận"
              >
                <span>✨ Trợ lý AI</span>
              </CButton>

              {task.canAccessProject ? (
                <CButton
                  color="primary"
                  variant="outline"
                  size="sm"
                  className="d-flex align-items-center gap-1 rounded-pill px-3 py-1 fw-semibold"
                  onClick={() => {
                    if (onNavigateToKanban) {
                      onNavigateToKanban()
                    } else {
                      onClose()
                      navigate(`/projects/${task.projectId}/kanban`)
                    }
                  }}
                  title="Quay về bảng Kanban của dự án này"
                >
                  <CIcon icon={cilViewColumn} size="sm" />
                  <span>Về bảng Kanban</span>
                  <CIcon icon={cilArrowRight} size="sm" />
                </CButton>
              ) : (
                <span
                  className="badge bg-light text-secondary border px-2 py-1 small"
                  title="Bạn chỉ được phân công công việc này và không có quyền truy cập tổng quan dự án."
                >
                  Chỉ xem công việc
                </span>
              )}
            </div>
          </CModalTitle>
        </CModalHeader>
      )}

      <CModalBody className="p-4 pt-2">
        {loading && (
          <div className="d-flex justify-content-center py-5">
            <CSpinner color="primary" />
          </div>
        )}
        {!loading && <ToastAlert message={error} />}

        {!loading && task && (
          <>
            {/* Title (chỉ Admin/PM/Reporter được sửa) */}
            <div className="mb-4">
              <CFormInput
                type="text"
                value={draft.title ?? ''}
                readOnly={!canEditTaskFields}
                onChange={(e) => canEditTaskFields && setDraft((curr) => ({ ...curr, title: e.target.value }))}
                onBlur={() => canEditTaskFields && void saveTask(draft)}
                className={`border-0 fw-bold fs-4 px-2 py-1 bg-transparent text-dark shadow-none rounded ${canEditTaskFields ? 'hover-bg-light' : ''}`}
                title={!canEditTaskFields ? 'Chỉ Quản lý dự án, Người giao việc hoặc Quản trị viên mới có quyền đổi tiêu đề' : undefined}
                placeholder="Tiêu đề công việc..."
              />
            </div>

            {/* Review Approval Gateway Banner */}
            {isReviewStatus && (
              <div className="alert alert-warning d-flex align-items-center justify-content-between p-3 mb-4 rounded-3 shadow-sm border border-warning flex-wrap gap-2">
                <div className="d-flex align-items-center gap-3">
                  <div
                    className="p-2 rounded-circle bg-warning bg-opacity-25 text-warning-emphasis d-flex align-items-center justify-content-center"
                    style={{ width: 40, height: 40 }}
                  >
                    <CIcon icon={cilCheckCircle} size="lg" />
                  </div>
                  <div>
                    <div className="fw-bold text-dark">Quy trình kiểm duyệt (Review Gateway)</div>
                    <div className="small text-muted">
                      Công việc đang chờ nghiệm thu. Chỉ Quản trị viên, Quản lý dự án hoặc Người giao việc (
                      <strong>{task.reporterName || 'Reporter'}</strong>, không tự duyệt nếu là người thực hiện) mới có quyền Phê duyệt hoặc Yêu cầu sửa lại.
                    </div>
                  </div>
                </div>
                {canReviewApprove && (
                  <div className="d-flex align-items-center gap-2">
                    <CButton
                      color="danger"
                      variant="outline"
                      size="sm"
                      className="fw-semibold px-3"
                      disabled={approvalLoading}
                      onClick={() => setRejectModalVisible(true)}
                    >
                      Yêu cầu sửa lại
                    </CButton>
                    <CButton
                      color="success"
                      size="sm"
                      className="fw-semibold text-white px-3"
                      disabled={approvalLoading}
                      onClick={handleApprove}
                    >
                      {approvalLoading ? (
                        <CSpinner size="sm" className="me-1" />
                      ) : (
                        <CIcon icon={cilCheckCircle} className="me-1" />
                      )}
                      Phê duyệt Hoàn thành
                    </CButton>
                  </div>
                )}
              </div>
            )}

            <CRow className="g-4">
              {/* LEFT PANEL */}
              <CCol xs={12} lg={8}>
                <TaskDetailOverview
                  task={task}
                  draft={draft}
                  canEdit={canEditTaskFields}
                  onDraftChange={(patch) => canEditTaskFields && setDraft((curr) => ({ ...curr, ...patch }))}
                  onSave={() => canEditTaskFields && void saveTask(draft)}
                />

                {/* S-Open: Ẩn DependencySection và WorkLogSection trên TaskDetailModal ở mức B (giữ nguyên BE/DB) */}

                <ChecklistSection
                  checklists={checklists}
                  saving={actionLoading}
                  readOnly={isTaskDone}
                  onCreateChecklist={(val) => void createChecklist(val)}
                  onUpdateChecklist={(id, val) => void updateChecklist(id, val)}
                  onDeleteChecklist={(id) => void deleteChecklist(id)}
                  onToggleChecklist={(id, checked) => void completeChecklist(id, checked)}
                  onCreateItem={(cid, content, order) => void createChecklistItem(cid, content, order)}
                  onUpdateItem={(id, content) => void updateChecklistItem(id, content)}
                  onDeleteItem={(id) => void deleteChecklistItem(id)}
                  onToggleItem={(id, checked) => void completeChecklistItem(id, checked)}
                  onReorderItem={(id, order) => void changeChecklistItemOrder(id, order)}
                />

                <AttachmentSection
                  taskId={task.id}
                  attachments={attachments}
                  saving={actionLoading}
                  onUpload={(file) => void uploadAttachment(file)}
                  onDelete={(id) => void deleteAttachment(id)}
                />

                <CommentSection
                  comments={comments}
                  saving={actionLoading}
                  onCreate={(val, parentCommentId) => void createComment(val, parentCommentId)}
                  onUpdate={(id, val) => void updateComment(id, val)}
                  onDelete={(id) => void deleteComment(id)}
                />

                <ActivitySection activities={activities} />
              </CCol>

              {/* RIGHT PANEL */}
              <CCol xs={12} lg={4}>
                <div className="bg-light bg-opacity-50 p-3 rounded-3 border border-light d-flex flex-column gap-3">
                  <TaskMoveSection
                    columns={columns}
                    currentColumnId={task.columnId}
                    currentPosition={task.position}
                    saving={actionLoading}
                    onMove={(colId, pos) => void moveTask(colId, pos)}
                  />

                  {/* Priority */}
                  <div>
                    <div className="d-flex align-items-center justify-content-between mb-1">
                      <label
                        className="text-uppercase text-muted fw-bold small mb-0 d-block"
                        style={{ fontSize: '11px' }}
                      >
                        Mức độ ưu tiên
                      </label>
                      {!canEditTaskFields && (
                        <span className="text-muted small d-flex align-items-center gap-1" style={{ fontSize: '10px' }}>
                          <CIcon icon={cilLockLocked} size="sm" /> Khóa
                        </span>
                      )}
                    </div>

                    <select
                      className={`form-select bg-white border-0 shadow-sm fw-semibold text-dark ${!canEditTaskFields ? 'bg-light text-muted opacity-75' : ''}`}
                      value={draft.priority ?? 1}
                      disabled={!canEditTaskFields}
                      onChange={(e) => canEditTaskFields && void patchAndSave({ priority: Number(e.target.value) })}
                    >
                      <option value={1}>Thấp</option>
                      <option value={2}>Trung bình</option>
                      <option value={3}>Cao</option>
                    </select>
                  </div>

                  <TaskAssigneesSection
                    members={availableMembers}
                    selectedIds={assigneeIds}
                    initialized={assigneeInitialized}
                    saving={actionLoading}
                    canEdit={task?.canManageAssignees ?? true}
                    onChange={updateAssigneeSelection}
                    onSave={async () => {
                      await handleSaveAssignees()
                    }}
                  />

                  <TaskWatcherSection taskId={task.id} />

                  {/* Dates */}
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
                          <span className="text-muted small d-flex align-items-center gap-1" style={{ fontSize: '10px' }}>
                            <CIcon icon={cilLockLocked} size="sm" /> Khóa
                          </span>
                        )}
                      </div>
                      <CFormInput
                        type="date"
                        size="sm"
                        value={toDateOnly(draft.startDate)}
                        min={toDateOnly(task.projectStartDate)}
                        max={
                          task.projectEndDate && toDateOnly(task.projectEndDate) >= new Date().toISOString().slice(0, 10)
                            ? toDateOnly(task.projectEndDate)
                            : undefined
                        }
                        disabled={!canEditSchedule}
                        onChange={(e) =>
                          void patchAndSave({
                            startDate: e.target.value ? `${e.target.value}T00:00:00Z` : null,
                          })
                        }
                        className={`bg-white border-0 shadow-sm ${!canEditSchedule ? 'bg-light text-muted opacity-75' : ''}`}
                        title={!canEditSchedule ? 'Chỉ Quản lý dự án hoặc Người giao việc mới có quyền thay đổi ngày bắt đầu' : undefined}
                      />
                    </div>
                    <div>
                      <div className="d-flex align-items-center justify-content-between mb-1">
                        <label
                          className="text-uppercase text-muted fw-bold small mb-0"
                          style={{ fontSize: '11px' }}
                        >
                          Hạn kết thúc (Due Date)
                        </label>
                        {!canEditSchedule && (
                          <span className="text-muted small d-flex align-items-center gap-1" style={{ fontSize: '10px' }}>
                            <CIcon icon={cilLockLocked} size="sm" /> Khóa
                          </span>
                        )}
                      </div>
                      <CFormInput
                        type="date"
                        size="sm"
                        value={toDateOnly(draft.dueDate)}
                        min={toDateOnly(task.projectStartDate) || toDateOnly(draft.startDate)}
                        max={
                          task.projectEndDate && toDateOnly(task.projectEndDate) >= new Date().toISOString().slice(0, 10)
                            ? toDateOnly(task.projectEndDate)
                            : undefined
                        }
                        disabled={!canEditSchedule}
                        onChange={(e) =>
                          void patchAndSave({
                            dueDate: e.target.value ? `${e.target.value}T00:00:00Z` : null,
                          })
                        }
                        className={`bg-white border-0 shadow-sm ${task.isOverdue ? 'border border-danger text-danger fw-semibold' : ''} ${!canEditSchedule ? 'bg-light text-muted opacity-75' : ''}`}
                        title={!canEditSchedule ? 'Chỉ Quản lý dự án hoặc Người giao việc mới có quyền thay đổi hạn chót' : undefined}
                      />
                      {!canEditSchedule && (
                        <div className="text-muted small mt-1 d-flex align-items-center gap-1" style={{ fontSize: '10px' }}>
                          <CIcon icon={cilLockLocked} size="sm" />
                          Thời hạn do Quản lý hoặc Người giao việc thiết lập.
                        </div>
                      )}
                      {task.isOverdue && (
                        <div className="text-danger small mt-1 d-flex align-items-center gap-1" style={{ fontSize: '11px' }}>
                          <CIcon icon={cilWarning} size="sm" />
                          Công việc đã quá hạn {task.daysOverdue} ngày.
                        </div>
                      )}
                      {task.projectEndDate && (
                        <div className="text-muted small mt-1" style={{ fontSize: '10px' }}>
                          Hạn chót dự án: {toDateOnly(task.projectEndDate)}
                        </div>
                      )}
                    </div>
                  </div>

                  <LabelSection
                    projectLabels={projectLabels}
                    taskLabels={taskLabels}
                    saving={actionLoading}
                    onAssign={(labelId) => void assignTaskLabel(labelId)}
                    onRemove={(labelId) => void removeTaskLabel(labelId)}
                    onCreateProjectLabel={(name, color, desc) => void createProjectLabel(name, color, desc)}
                    onUpdateLabel={(id, name, color, desc) => void updateLabel(id, name, color, desc)}
                    onDeleteLabel={(id) => void deleteLabel(id)}
                  />

                  {/* Actions */}
                  <div className="border-top pt-3 d-flex flex-column gap-2 mt-auto">
                    <CButton
                      color="primary"
                      className="w-100 fw-semibold shadow-sm"
                      disabled={actionLoading}
                      onClick={() => void handleFinish()}
                    >
                      {actionLoading ? <CSpinner size="sm" /> : 'Hoàn tất & Đóng'}
                    </CButton>
                  </div>
                </div>
              </CCol>
            </CRow>
          </>
        )}
      </CModalBody>
    </CModal>

      {/* Modal nhập lý do từ chối duyệt */}
      <CModal
        visible={rejectModalVisible}
        onClose={() => !approvalLoading && setRejectModalVisible(false)}
        alignment="center"
      >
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
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Ví dụ: Chưa đạt tiêu chí nghiệm thu checklist số 2, cần bổ sung tài liệu..."
          />
        </CModalBody>
        <CModalFooter>
          <CButton
            color="secondary"
            variant="ghost"
            onClick={() => setRejectModalVisible(false)}
            disabled={approvalLoading}
          >
            Hủy
          </CButton>
          <CButton
            color="danger"
            onClick={handleReject}
            disabled={approvalLoading || rejectReason.trim().length < 5}
          >
            {approvalLoading && <CSpinner size="sm" className="me-1" />}
            Xác nhận trả về Đang thực hiện
          </CButton>
        </CModalFooter>
      </CModal>

      {task && (
        <TaskAIAssistantModal
          visible={aiModalVisible}
          taskId={task.id}
          taskTitle={task.title}
          isTaskDone={isTaskDone}
          onClose={() => setAiModalVisible(false)}
          onChecklistApplied={() => {
            void silentRefresh()
            void onChanged?.()
          }}
        />
      )}
    </>
  )
}

export default TaskDetailModal