import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CButton, CCol, CFormInput, CModal, CModalBody, CRow, CSpinner } from '@coreui/react'
import { RotateCcw } from 'lucide-react'
import toast from 'react-hot-toast'
import ToastAlert from 'src/components/ToastAlert'
import {
  PROJECT_REALTIME_CHANGED_EVENT,
  ProjectRealtimePayload,
} from 'src/hooks/useNotificationConnection'
import { authStorage } from 'src/services/authStorage'
import taskService from 'src/services/taskService'
import { UpdateTaskRequest } from 'src/types/task'
import { confirmToast } from 'src/utils/confirmToast'
import { mapProjectMemberToAssigneeOption } from 'src/utils/taskAssigneePermissions'
import { useTaskDetail } from '../hooks/useTaskDetail'
import { ActivitySection } from './ActivitySection'
import { AttachmentSection } from './AttachmentSection'
import { ChecklistSection } from './ChecklistSection'
import { CommentSection } from './CommentSection'
import { TaskAIAssistantModal } from './TaskAIAssistantModal'
import type { TaskAssigneeOption } from './TaskAssigneesSection'
import { TaskDetailModalHeader, TaskReviewGatewayBanner } from './TaskDetailModalHeader'
import { TaskDetailOverview } from './TaskDetailOverview'
import { TaskDetailRightSidebar, TaskRejectReviewModal } from './TaskDetailRightSidebar'
import type { TaskMoveColumn } from './TaskMoveSection'

export interface TaskDetailModalProps {
  visible: boolean
  taskId: string | null
  projectId: string
  columns: TaskMoveColumn[]
  members: TaskAssigneeOption[]
  initialAssigneeIds?: string[]
  isProjectReadOnly?: boolean
  isProjectPlanning?: boolean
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

const sameIds = (a: string[], b: string[]) => [...a].sort().join(',') === [...b].sort().join(',')

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({
  visible,
  taskId,
  projectId,
  columns,
  members,
  initialAssigneeIds,
  isProjectReadOnly = false,
  isProjectPlanning = false,
  onClose,
  onNavigateToKanban,
  onChanged,
}) => {
  const navigate = useNavigate()
  const {
    task,
    checklists,
    comments,
    attachments,
    projectLabels,
    taskLabels,
    projectMembers,
    activities,
    assigneeIds,
    assigneeInitialized,
    loading,
    actionLoading,
    error,
    refresh,
    silentRefresh,
    updateTask,
    updateAssignees,
    updateAssigneeSelection,
    moveTask,
    createChecklist,
    updateChecklist,
    deleteChecklist,
    completeChecklist,
    createChecklistItem,
    updateChecklistItem,
    deleteChecklistItem,
    completeChecklistItem,
    changeChecklistItemOrder,
    createComment,
    updateComment,
    deleteComment,
    uploadAttachment,
    deleteAttachment,
    createProjectLabel,
    updateLabel,
    deleteLabel,
    assignTaskLabel,
    removeTaskLabel,
  } = useTaskDetail({
    taskId: visible ? taskId : null,
    projectId: visible ? projectId : null,
    initialAssigneeIds,
    onChanged,
  })

  const availableMembers = React.useMemo(() => {
    if (projectMembers && projectMembers.length > 0) {
      return projectMembers
        .map((m: any) => mapProjectMemberToAssigneeOption(m))
        .filter((m): m is NonNullable<typeof m> => m !== null)
    }
    if (members && members.length > 0) {
      return members
    }
    return []
  }, [members, projectMembers])

  const [draft, setDraft] = useState<UpdateTaskRequest>(EMPTY_DRAFT)
  const [approvalLoading, setApprovalLoading] = useState(false)
  const [rejectModalVisible, setRejectModalVisible] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [aiModalVisible, setAiModalVisible] = useState(false)

  const savedAssigneeIds = useRef<string[]>([])
  const loadedTaskIdRef = useRef<string | null>(null)
  const loadedVersionRef = useRef<number | undefined>(undefined)
  const isDraftDirtyRef = useRef(false)

  const markDraftChange = (updater: (curr: UpdateTaskRequest) => UpdateTaskRequest) => {
    isDraftDirtyRef.current = true
    setDraft(updater)
  }

  useEffect(() => {
    if (!task) return
    const isNewTask = loadedTaskIdRef.current !== task.id
    // Chỉ đồng bộ draft và loadedVersion khi mở task mới hoặc form không có thay đổi chưa lưu.
    // Tuyệt đối không để SignalR silentRefresh ghi đè bản nháp hoặc thay đổi loadedVersion khi đang sửa dở.
    if (isNewTask || !isDraftDirtyRef.current) {
      loadedTaskIdRef.current = task.id
      loadedVersionRef.current = task.version
      isDraftDirtyRef.current = false
      setDraft({
        title: task.title,
        description: task.description,
        priority: normalizePriority(task.priority),
        startDate: task.startDate,
        dueDate: task.dueDate,
      })
    }
  }, [task])

  useEffect(() => {
    if (assigneeInitialized) {
      savedAssigneeIds.current = [...assigneeIds]
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assigneeInitialized, task?.id])

  useEffect(() => {
    if (!visible) {
      savedAssigneeIds.current = []
      loadedTaskIdRef.current = null
      loadedVersionRef.current = undefined
      isDraftDirtyRef.current = false
    }
  }, [visible])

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
      const versionToSend = loadedVersionRef.current ?? task?.version ?? 1
      const result = await updateTask({
        title,
        description: source.description,
        priority: source.priority ?? 1,
        startDate: source.startDate ?? null,
        dueDate: source.dueDate ?? null,
        version: versionToSend,
      })
      if (typeof result?.version === 'number' && result.version > 0) {
        loadedVersionRef.current = result.version
      }
      isDraftDirtyRef.current = false
      return true
    } catch (err: any) {
      if (err?.response?.status === 409) {
        // Giữ nguyên bản nháp (draft) và hỏi người dùng trước khi tải lại
        const shouldReload = await confirmToast({
          title: 'Dữ liệu công việc vừa được người khác cập nhật',
          description:
            'Bản bạn đang sửa đã cũ hơn dữ liệu mới nhất trên hệ thống. Bạn có muốn tải lại bản mới nhất (bản nháp hiện tại sẽ bị thay thế) không?',
          confirmText: 'Tải lại bản mới nhất',
          cancelText: 'Giữ bản nháp để sao chép',
          variant: 'warning',
        })
        if (shouldReload) {
          isDraftDirtyRef.current = false
          await silentRefresh()
        }
        return false
      }
      if (!err?._toastShown) {
        toast.error(
          err?.response?.data?.message ||
            err?.response?.data?.error?.description ||
            'Không thể cập nhật công việc.',
        )
      }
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
      if (!err?._toastShown) {
        toast.error(err?.response?.data?.message || 'Không thể cập nhật người thực hiện.')
      }
      return false
    }
  }

  const normalizedTaskProjectStatus = String(task?.projectStatus ?? '').trim().toLowerCase()
  const effectiveProjectReadOnly =
    Boolean(isProjectReadOnly) ||
    normalizedTaskProjectStatus === 'onhold' ||
    normalizedTaskProjectStatus === 'completed' ||
    normalizedTaskProjectStatus === 'cancelled'
  const effectiveProjectPlanning =
    Boolean(isProjectPlanning) || normalizedTaskProjectStatus === 'planning'

  const canEditTaskFields =
    !effectiveProjectReadOnly && Boolean(task?.canManageSchedule ?? false)
  const canEditSchedule = canEditTaskFields
  const canManageAssignees =
    !effectiveProjectReadOnly && Boolean(task?.canManageAssignees ?? false)
  const canExecuteTask =
    !effectiveProjectReadOnly && Boolean(task?.canExecuteTask ?? true)
  const canMoveTask =
    !effectiveProjectReadOnly && Boolean(task?.canMoveTask ?? true)

  const currentUserId = authStorage.getCurrentUserId()?.toLowerCase() ?? ''
  const isCurrentUserAdmin = authStorage.isAdmin()
  const isCurrentUserProjectManager =
    Boolean(task?.isProjectManager) ||
    (Boolean(currentUserId) &&
      Boolean(task?.projectManagerId) &&
      task!.projectManagerId!.toLowerCase() === currentUserId)

  // Chỉ Admin hoặc PM của dự án mới có quyền Phê duyệt / Từ chối / Mở lại (KHÔNG dùng Reporter)
  const canReviewApprove = Boolean(
    task?.canApproveReview ?? (isCurrentUserAdmin || isCurrentUserProjectManager),
  )

  const currentMemberRecord = React.useMemo(
    () =>
      (projectMembers || []).find((m: any) =>
        [m.id, m.userId, m.employeeId]
          .filter(Boolean)
          .some((id) => String(id).toLowerCase() === currentUserId),
      ),
    [projectMembers, currentUserId],
  )
  const isCurrentUserViewerOnly =
    !isCurrentUserAdmin &&
    !canReviewApprove &&
    String(currentMemberRecord?.projectRole ?? '').toLowerCase() === 'viewer'
  const canCommentTask =
    !effectiveProjectReadOnly && Boolean(task?.canComment ?? !isCurrentUserViewerOnly)
  const canAssignTaskLabels = canExecuteTask && !isCurrentUserViewerOnly
  const canCreateProjectLabelInModal =
    !effectiveProjectReadOnly &&
    !isCurrentUserViewerOnly &&
    (isCurrentUserAdmin || authStorage.hasPermission('TASK.CREATE'))

  const patchAndSave = async (patch: Partial<UpdateTaskRequest>) => {
    if (!canEditTaskFields) {
      toast.error(
        'Chỉ Quản lý dự án, Người giao việc hoặc Quản trị viên mới có quyền chỉnh sửa thông tin công việc.',
      )
      return
    }
    const next = { ...draft, ...patch }
    isDraftDirtyRef.current = true
    setDraft(next)
    await saveTask(next)
  }

  const handleFinish = async () => {
    if (canEditTaskFields) {
      const taskOk = await saveTask(draft)
      if (!taskOk) return
    }
    if (canManageAssignees && isAssigneeDirty()) {
      const assigneeOk = await handleSaveAssignees()
      if (!assigneeOk) return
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
    task?.status === 4 || String(task?.status ?? '').toLowerCase() === 'done'
  const isChecklistLocked = isTaskDone || effectiveProjectReadOnly || !canExecuteTask
  const checklistLockedMessage = effectiveProjectReadOnly
    ? 'Dự án đang ở chế độ chỉ đọc nên không thể chỉnh sửa danh sách kiểm tra.'
    : !canExecuteTask
      ? 'Chỉ người được giao thực hiện, người tạo công việc hoặc quản lý dự án mới được chỉnh sửa danh sách kiểm tra.'
      : undefined

  const handleDeleteTaskInModal = async () => {
    if (!task) return
    const confirmed = await confirmToast({
      title: 'Chuyển công việc vào Thùng rác?',
      description: `Công việc "${task.title}" sẽ được chuyển vào Thùng rác và có thể khôi phục lại sau.`,
      confirmText: 'Chuyển vào Thùng rác',
      cancelText: 'Hủy',
      variant: 'danger',
    })
    if (!confirmed) return
    try {
      await taskService.deleteTask(task.id)
      toast.success('Đã chuyển công việc vào Thùng rác.')
      await onChanged?.()
      onClose()
    } catch (err: any) {
      if (!err?._toastShown) {
        toast.error(
          err?.response?.data?.message ||
            err?.response?.data?.error?.description ||
            'Không thể xóa công việc.',
        )
      }
    }
  }

  const handleApprove = async () => {
    if (!task) return
    try {
      setApprovalLoading(true)
      await taskService.approveReview(task.id, loadedVersionRef.current ?? task.version)
      toast.success('Phê duyệt thành công! Công việc đã chuyển sang Hoàn thành.')
      isDraftDirtyRef.current = false
      await silentRefresh()
      await onChanged?.()
    } catch (err: any) {
      if (err?.response?.status === 409) {
        isDraftDirtyRef.current = false
        await silentRefresh()
        await onChanged?.()
      } else if (!err?._toastShown) {
        toast.error(
          err?.response?.data?.message ||
            err?.response?.data?.error?.description ||
            'Không thể phê duyệt công việc.',
        )
      }
    } finally {
      setApprovalLoading(false)
    }
  }

  const handleReopenTask = async () => {
    if (!task || !canReviewApprove || effectiveProjectReadOnly) return
    const inProgressCol = columns.find((col) => {
      const t = String(col.columnType ?? '').toLowerCase()
      const n = col.name.toLowerCase()
      return t === 'inprogress' || t === '2' || n.includes('đang') || n.includes('progress')
    })
    if (!inProgressCol) {
      toast.error('Không tìm thấy cột Đang thực hiện (In Progress) để mở lại công việc.')
      return
    }
    try {
      setApprovalLoading(true)
      isDraftDirtyRef.current = false
      await moveTask(inProgressCol.id, 0, loadedVersionRef.current ?? task.version)
      toast.success('Đã mở lại công việc về trạng thái Đang thực hiện.')
    } catch (err: any) {
      if (!err?._toastShown) {
        toast.error(err?.response?.data?.message || 'Không thể mở lại công việc.')
      }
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
      await taskService.rejectReview(task.id, rejectReason.trim(), loadedVersionRef.current ?? task.version)
      toast.success('Đã yêu cầu chỉnh sửa! Công việc đã quay về Đang thực hiện.')
      setRejectModalVisible(false)
      setRejectReason('')
      isDraftDirtyRef.current = false
      await silentRefresh()
      await onChanged?.()
    } catch (err: any) {
      if (err?.response?.status === 409) {
        setRejectModalVisible(false)
        setRejectReason('')
        isDraftDirtyRef.current = false
        await silentRefresh()
        await onChanged?.()
      } else if (!err?._toastShown) {
        toast.error(
          err?.response?.data?.message ||
            err?.response?.data?.error?.description ||
            'Không thể yêu cầu chỉnh sửa.',
        )
      }
    } finally {
      setApprovalLoading(false)
    }
  }

  const handleModalClose = React.useCallback(() => {
    if (visible) {
      onClose()
    }
  }, [onClose, visible])

  return (
    <>
      <CModal visible={visible} onClose={handleModalClose} size="xl" alignment="center" backdrop="static">
        {task && (
          <TaskDetailModalHeader
            task={task}
            currentColumnName={currentColumnName}
            onOpenAiAssistant={() => setAiModalVisible(true)}
            onGoToKanban={() => {
              if (onNavigateToKanban) onNavigateToKanban()
              else {
                onClose()
                navigate(`/projects/${task.projectId}/kanban`)
              }
            }}
            onDeleteTask={
              task.canDeleteTask && !effectiveProjectReadOnly && !isTaskDone
                ? () => void handleDeleteTaskInModal()
                : undefined
            }
          />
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
              <div className="mb-4">
                <CFormInput
                  type="text"
                  value={draft.title ?? ''}
                  readOnly={!canEditTaskFields}
                  onChange={(e) =>
                    canEditTaskFields && markDraftChange((curr) => ({ ...curr, title: e.target.value }))
                  }
                  onBlur={() => canEditTaskFields && void saveTask(draft)}
                  className={`border-0 fw-bold fs-4 px-2 py-1 bg-transparent text-dark shadow-none rounded ${
                    canEditTaskFields ? 'hover-bg-light' : ''
                  }`}
                  title={
                    !canEditTaskFields
                      ? 'Chỉ Quản lý dự án, Người giao việc hoặc Quản trị viên mới có quyền đổi tiêu đề'
                      : undefined
                  }
                  placeholder="Tiêu đề công việc..."
                />
              </div>

              {isReviewStatus && (
                <TaskReviewGatewayBanner
                  canReviewApprove={canReviewApprove}
                  approvalLoading={approvalLoading}
                  onOpenReject={() => setRejectModalVisible(true)}
                  onApprove={() => void handleApprove()}
                />
              )}

              {isTaskDone && canReviewApprove && !effectiveProjectReadOnly && (
                <div className="alert alert-success d-flex align-items-center justify-content-between p-3 mb-4 rounded-3 shadow-sm border border-success flex-wrap gap-2">
                  <div>
                    <div className="fw-bold text-dark">Công việc đã hoàn thành</div>
                    <div className="small text-muted">
                      Nếu cần chỉnh sửa bổ sung hoặc xoá công việc, Quản lý dự án / Quản trị viên có thể mở lại về trạng thái Đang thực hiện.
                    </div>
                  </div>
                  <CButton
                    color="warning"
                    size="sm"
                    className="fw-semibold text-dark d-flex align-items-center gap-1 px-3"
                    disabled={approvalLoading || actionLoading}
                    onClick={() => void handleReopenTask()}
                  >
                    {approvalLoading ? <CSpinner size="sm" /> : <RotateCcw size={14} />}
                    <span>Mở lại công việc</span>
                  </CButton>
                </div>
              )}

              <CRow className="g-4">
                <CCol xs={12} lg={8}>
                  <TaskDetailOverview
                    task={task}
                    draft={draft}
                    canEdit={canEditTaskFields}
                    onDraftChange={(patch) =>
                      canEditTaskFields && markDraftChange((curr) => ({ ...curr, ...patch }))
                    }
                    onSave={() => canEditTaskFields && void saveTask(draft)}
                  />

                  <ChecklistSection
                    checklists={checklists}
                    saving={actionLoading}
                    readOnly={isChecklistLocked}
                    readOnlyMessage={checklistLockedMessage}
                    onCreateChecklist={(val) => void createChecklist(val)}
                    onUpdateChecklist={(id, val) => void updateChecklist(id, val)}
                    onDeleteChecklist={(id) => void deleteChecklist(id)}
                    onToggleChecklist={(id, checked) => void completeChecklist(id, checked)}
                    onCreateItem={(cid, content, order) =>
                      void createChecklistItem(cid, content, order)
                    }
                    onUpdateItem={(id, content) => void updateChecklistItem(id, content)}
                    onDeleteItem={(id) => void deleteChecklistItem(id)}
                    onToggleItem={(id, checked) => void completeChecklistItem(id, checked)}
                    onReorderItem={(id, order) => void changeChecklistItemOrder(id, order)}
                  />

                  <AttachmentSection
                    taskId={task.id}
                    attachments={attachments}
                    saving={actionLoading}
                    readOnly={effectiveProjectReadOnly || !canExecuteTask}
                    currentUserId={currentUserId}
                    canManageAny={canReviewApprove}
                    onUpload={(file) => void uploadAttachment(file)}
                    onDelete={(id) => void deleteAttachment(id)}
                  />

                  <CommentSection
                    comments={comments}
                    projectMembers={projectMembers}
                    saving={actionLoading}
                    readOnly={effectiveProjectReadOnly || !canCommentTask}
                    onCreate={(val, parentCommentId, mentionedEmployeeIds) =>
                      void createComment(val, parentCommentId, mentionedEmployeeIds)
                    }
                    onUpdate={(id, val) => void updateComment(id, val)}
                    onDelete={(id) => void deleteComment(id)}
                  />

                  <ActivitySection activities={activities} />
                </CCol>

                <CCol xs={12} lg={4}>
                  <TaskDetailRightSidebar
                    task={task}
                    draft={draft}
                    columns={columns}
                    availableMembers={availableMembers}
                    assigneeIds={assigneeIds}
                    hasUnsavedAssignees={isAssigneeDirty()}
                    assigneeInitialized={assigneeInitialized}
                    actionLoading={actionLoading}
                    canEditTaskFields={canEditTaskFields}
                    canEditSchedule={canEditSchedule}
                    canManageAssignees={canManageAssignees}
                    canMoveTask={canMoveTask}
                    isProjectManagerOrAdmin={canReviewApprove}
                    isProjectReadOnly={effectiveProjectReadOnly}
                    isProjectPlanning={effectiveProjectPlanning}
                    canCreateProjectLabel={canCreateProjectLabelInModal}
                    canAssignLabels={canAssignTaskLabels}
                    canManageProjectLabels={!effectiveProjectReadOnly && canReviewApprove}
                    projectLabels={projectLabels}
                    taskLabels={taskLabels}
                    onMove={(colId, pos) => {
                      isDraftDirtyRef.current = false
                      void moveTask(colId, pos, loadedVersionRef.current ?? task.version).catch(() => {})
                    }}
                    onPatchAndSave={(patch) => void patchAndSave(patch)}
                    onChangeAssigneeSelection={updateAssigneeSelection}
                    onSaveAssignees={async () => {
                      await handleSaveAssignees()
                    }}
                    onAssignLabel={(labelId) => void assignTaskLabel(labelId)}
                    onRemoveLabel={(labelId) => void removeTaskLabel(labelId)}
                    onCreateProjectLabel={(name, color, desc) =>
                      void createProjectLabel(name, color, desc)
                    }
                    onUpdateLabel={(id, name, color, desc) =>
                      void updateLabel(id, name, color, desc)
                    }
                    onDeleteLabel={(id) => void deleteLabel(id)}
                    onFinish={() => void handleFinish()}
                  />
                </CCol>
              </CRow>
            </>
          )}
        </CModalBody>
      </CModal>

      <TaskRejectReviewModal
        visible={rejectModalVisible}
        reason={rejectReason}
        loading={approvalLoading}
        onChangeReason={setRejectReason}
        onClose={() => setRejectModalVisible(false)}
        onConfirmReject={() => void handleReject()}
      />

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
