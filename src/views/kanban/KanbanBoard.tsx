

import React, { useCallback, useEffect, useState } from 'react'
import { DragDropContext, type DropResult } from '@hello-pangea/dnd'
import { useProjectRealtime } from 'src/hooks/useProjectRealtime'
import {
  CButton,
  CCard,
  CCardBody,
  CFormInput,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilCalendar, cilPlus, cilWarning } from '@coreui/icons'
import toast from 'react-hot-toast'
import { authStorage } from 'src/services/authStorage'
import { useKanban, matchesTaskFilter } from './hooks/useKanban'
import { KanbanHeader } from './components/KanbanHeader'

import { CreateTaskModal, TaskLabelOption } from './components/CreateTaskModal'
import { CreateBoardModal } from './components/CreateBoardModal'
import { ImportTaskModal } from './components/ImportTaskModal'
import { ProjectRiskForecastModal } from './components/ProjectRiskForecastModal'

import { KanbanColumnView } from './components/KanbanColumnView'

import { ProjectMemberResponse, projectService } from 'src/services/projectService'
import ToastAlert from 'src/components/ToastAlert'
import { TaskDetailModal } from '../TaskDetail/components/TaskDetailModal'
import labelService from 'src/services/labelService'
import { KanbanTask } from 'src/types/KanbanType/kanban'
import TaskDeleteZone, { TASK_DELETE_ZONE_ID } from './components/Taskdeletezone'

const KanbanBoard: React.FC = () => {
  const {
    projectId,
    project,
    boards,
    board,
    loading,
    boardLoading,
    error,
    search,
    priority,
    setSearch,
    setPriority,
    selectedTask,
    modalVisible,
    openTaskModal,
    closeTaskModal,
    deleteTask,
    createBoardVisible,
    setCreateBoardVisible,
    createTaskVisible,
    targetColumnId,
    openCreateTaskModal,
    closeCreateTaskModal,
    loadBoard,
    silentSyncProjectBoard,
    onDragEnd,
    createBoard,
    createTask,
  } = useKanban()

  const [projectMembers, setProjectMembers] = useState<ProjectMemberResponse[]>([])
  const [projectLabels, setProjectLabels] = useState<TaskLabelOption[]>([])
  const [importTaskVisible, setImportTaskVisible] = useState(false)
  const [riskForecastVisible, setRiskForecastVisible] = useState(false)

  // --- Gia hạn dự án nhanh khi quá hạn ---
  const [extendModalVisible, setExtendModalVisible] = useState(false)
  const [newEndDate, setNewEndDate] = useState('')
  const [extending, setExtending] = useState(false)

  const projectStatusLower = String(project?.status ?? '').toLowerCase()
  const isProjectReadOnly =
    projectStatusLower === 'onhold' ||
    projectStatusLower === 'completed' ||
    projectStatusLower === 'cancelled'

  const readOnlyStatusLabel =
    projectStatusLower === 'onhold'
      ? 'Tạm dừng (OnHold)'
      : projectStatusLower === 'completed'
        ? 'Đã hoàn thành (Completed)'
        : projectStatusLower === 'cancelled'
          ? 'Đã hủy (Cancelled)'
          : ''

  const isProjectExpired = Boolean(
    !isProjectReadOnly && project?.endDate && new Date(project.endDate).getTime() < Date.now()
  )

  const daysOverdue = isProjectExpired && project?.endDate
    ? Math.max(1, Math.ceil((Date.now() - new Date(project.endDate).getTime()) / (1000 * 60 * 60 * 24)))
    : 0

  const currentUserId = authStorage.getCurrentUserId()
  const canExtendProject =
    !isProjectReadOnly &&
    (authStorage.isAdmin() ||
      (Boolean(currentUserId) &&
        ((Boolean(project?.managerId) && project?.managerId?.toLowerCase() === currentUserId.toLowerCase()) ||
         (Boolean(project?.manager?.id) && project?.manager?.id?.toLowerCase() === currentUserId.toLowerCase()))) ||
      Boolean(project?.allowedActions?.includes('edit')))

  const handleExtendProject = async () => {
    if (!canExtendProject) {
      toast.error('Chỉ Quản lý dự án hoặc Quản trị viên mới có quyền gia hạn dự án.')
      return
    }

    if (!newEndDate) {
      toast.error('Vui lòng chọn ngày kết thúc mới cho dự án.')
      return
    }

    if (new Date(newEndDate).getTime() <= Date.now()) {
      toast.error('Ngày gia hạn mới phải lớn hơn ngày hiện tại.')
      return
    }

    if (!projectId || !project) return

    try {
      setExtending(true)
      await projectService.updateProject(projectId, {
        name: project.name,
        description: project.description,
        startDate: project.startDate,
        endDate: `${newEndDate}T23:59:59Z`,
        priority: project.priority,
      })

      toast.success('Gia hạn dự án thành công!')
      setExtendModalVisible(false)
      if (board?.id) {
        await loadBoard(board.id, projectId)
      } else {
        window.location.reload()
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể gia hạn dự án.')
    } finally {
      setExtending(false)
    }
  }

  // --- Xoá task bằng kéo thả ---
  const [isDragging, setIsDragging] = useState(false)
  const [taskToDelete, setTaskToDelete] = useState<KanbanTask | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadProjectAuxData = useCallback(async () => {
    if (!projectId) {
      setProjectMembers([])
      setProjectLabels([])
      return
    }

    try {
      const members = await projectService.getProjectMembers(projectId)
      setProjectMembers(members)
    } catch (error) {
      console.error('Không thể tải thành viên dự án:', error)
    }

    try {
      const labels = await labelService.getProjectLabels(projectId)
      const rawLabels = Array.isArray(labels)
        ? labels
        : (labels as any)?.data?.data || (labels as any)?.data || []

      if (Array.isArray(rawLabels)) {
        const mappedLabels = rawLabels
          .map((l: any) => ({
            id: l.id,
            name: l.name,
            color: l.color || '#0d6efd',
          }))
        setProjectLabels(mappedLabels)
      }
    } catch (error) {
      console.error('Lỗi khi tải labels:', error)
    }
  }, [projectId])

  useEffect(() => {
    void loadProjectAuxData()
  }, [loadProjectAuxData])

  // --- Đồng bộ Realtime khi có người khác sửa cùng Project / Kanban ---
  const { viewers } = useProjectRealtime({
    projectId,
    isBusy: isDragging,
    onProjectChanged: (payload) => {
      if (
        payload.eventType.includes('Project') ||
        payload.eventType.includes('Board') ||
        payload.eventType === 'ConcurrencyConflict'
      ) {
        void silentSyncProjectBoard(payload.boardId)
      } else if (board?.id) {
        void loadBoard(board.id, projectId, { silent: true })
      } else {
        void silentSyncProjectBoard(payload.boardId)
      }

      if (payload.eventType.includes('Label') || payload.eventType.includes('Member')) {
        void loadProjectAuxData()
      }
    },
  })

  /** Tạo label mới cho dự án rồi reload danh sách */
  const handleCreateLabel = async (name: string, color: string) => {
    if (!projectId) return
    try {
      await labelService.createLabel(projectId, { name, color })
      const response: any = await labelService.getProjectLabels(projectId)
      const rawLabels = response?.data?.data || response?.data || response || []
      if (Array.isArray(rawLabels)) {
        setProjectLabels(
          rawLabels.map((l: any) => ({ id: l.id, name: l.name, color: l.color || '#0d6efd' })),
        )
      }
    } catch (err) {
      console.error('Lỗi khi tạo label:', err)
    }
  }

  /**
   * Thả vào vùng xoá thì chỉ mở hộp xác nhận, KHÔNG gọi onDragEnd của hook
   * (hook sẽ coi vùng xoá là một cột không tồn tại).
   */
  const handleDragEnd = (result: DropResult) => {
    setIsDragging(false)

    if (result.destination?.droppableId === TASK_DELETE_ZONE_ID) {
      const task = (board?.columns ?? [])
        .flatMap((column) => column.tasks || [])
        .find((t) => t.id === result.draggableId)

      if (task) setTaskToDelete(task)
      return
    }

    void onDragEnd(result)
  }

  const confirmDeleteTask = async () => {
    if (!taskToDelete) return

    try {
      setDeleting(true)
      await deleteTask(taskToDelete.id)
      toast.success('Đã xoá công việc')
      setTaskToDelete(null)

      if (board?.id) await loadBoard(board.id)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể xoá công việc.')
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="text-center py-5">
        <CSpinner color="primary" />
        <div className="text-muted small mt-2">Đang tải bảng Kanban dự án...</div>
      </div>
    )
  }

  if (error || !project) {
    return <ToastAlert message={error || 'Không tìm thấy thông tin dự án.'} />
  }

  return (
    <div className="pb-4">
      {/* Banner chế độ chỉ-đọc khi dự án OnHold / Completed / Cancelled */}
      {isProjectReadOnly && (
        <div className="alert alert-secondary border-secondary shadow-sm d-flex align-items-center gap-3 p-3 mb-4 rounded-3">
          <div className="bg-secondary text-white p-2 rounded-circle d-flex align-items-center justify-content-center">
            <CIcon icon={cilWarning} size="lg" />
          </div>
          <div>
            <div className="fw-bold text-dark mb-1">
              Dự án đang ở chế độ chỉ đọc — Trạng thái: {readOnlyStatusLabel}
            </div>
            <div className="small text-secondary">
              Mọi thao tác tạo, chỉnh sửa, nhập hàng loạt và kéo thả công việc đều đang bị khóa theo trạng thái dự án.
              {projectStatusLower === 'onhold'
                ? ' Hãy tiếp tục (Resume) dự án để mở khóa thao tác công việc.'
                : ' Quản trị viên cần Mở lại (Reopen) dự án trước nếu cần chỉnh sửa.'}
            </div>
          </div>
        </div>
      )}

      {/* Banner cảnh báo dự án quá hạn */}
      {isProjectExpired && (
        <div className="alert alert-warning border-warning shadow-sm d-flex align-items-center justify-content-between p-3 mb-4 rounded-3 flex-wrap gap-2">
          <div className="d-flex align-items-center gap-3">
            <div className="bg-warning text-dark p-2 rounded-circle d-flex align-items-center justify-content-center">
              <CIcon icon={cilWarning} size="lg" />
            </div>
            <div>
              <div className="fw-bold text-dark mb-1">
                Dự án đã quá hạn kết thúc ({daysOverdue} ngày trước - Hạn chót: {project.endDate ? new Date(project.endDate).toLocaleDateString('vi-VN') : ''})
              </div>
              <div className="small text-secondary">
                Dự án đã quá hạn kết thúc. Bạn vẫn có thể tạo hoặc nhập công việc (hạn chót ≤ ngày kết thúc dự án); nếu cần đặt hạn muộn hơn, Quản lý dự án vui lòng gia hạn dự án.
              </div>
            </div>
          </div>
          {canExtendProject && (
            <CButton
              color="warning"
              className="fw-semibold text-dark shadow-sm text-nowrap ms-auto d-flex align-items-center gap-1"
              onClick={() => {
                const tomorrow = new Date()
                tomorrow.setDate(tomorrow.getDate() + 7)
                setNewEndDate(tomorrow.toISOString().slice(0, 10))
                setExtendModalVisible(true)
              }}
            >
              <CIcon icon={cilCalendar} /> Gia hạn dự án nhanh
            </CButton>
          )}
        </div>
      )}

      {/* Top Header and Filter Toolbar */}
      <KanbanHeader
        project={project}
        boards={boards}
        activeBoardId={board?.id}
        boardLoading={boardLoading}
        search={search}
        priority={priority}
        isProjectExpired={isProjectExpired}
        isProjectReadOnly={isProjectReadOnly}
        viewers={viewers}
        onSelectBoard={(boardId) => void loadBoard(boardId)}
        onOpenCreateBoard={() => setCreateBoardVisible(true)}
        onOpenCreateTask={() => openCreateTaskModal()}
        onOpenImportTask={() => setImportTaskVisible(true)}
        onOpenRiskForecast={() => setRiskForecastVisible(true)}
        onSearchChange={setSearch}
        onPriorityChange={setPriority}
      />

      {/* Empty State when no board exists */}
      {!board && (
        <CCard className="border-0 shadow-sm bg-white p-5 text-center">
          <CCardBody>
            <h5 className="fw-bold text-dark">Dự án chưa có bảng Kanban</h5>
            <p className="text-muted mb-4">
              Tạo board đầu tiên để bắt đầu quản lý và kéo thả công việc của dự án này.
            </p>
            <CButton color="primary" onClick={() => setCreateBoardVisible(true)}>
              <CIcon icon={cilPlus} className="me-2" /> Tạo board đầu tiên
            </CButton>
          </CCardBody>
        </CCard>
      )}

      {/* Kanban Board */}
      {board && (
        <div className="overflow-auto pb-3">
          <DragDropContext
            onDragStart={() => setIsDragging(true)}
            onDragEnd={handleDragEnd}
          >
            <div
              className="d-flex gap-3 align-items-start"
              style={{ minWidth: `${board.columns.length * 315}px` }}
            >
              {[...board.columns]
                .sort((a, b) => a.position - b.position)
                .map((column) => {
                  const tasks = (column.tasks || []).filter((task) =>
                    matchesTaskFilter(task, search, priority),
                  )

                  return (
                    <KanbanColumnView
                      key={column.id}
                      column={column}
                      tasks={tasks}
                      members={projectMembers}
                      isProjectExpired={isProjectExpired}
                      isProjectReadOnly={isProjectReadOnly}
                      onTaskClick={openTaskModal}
                      onAddTask={(columnId) => openCreateTaskModal(columnId)}
                    />
                  )
                })}
            </div>

            {/* Vùng thả xoá: chỉ hiện khi dự án cho phép ghi */}
            <TaskDeleteZone visible={isDragging && !isProjectReadOnly} />
          </DragDropContext>
        </div>
      )}

      {/* Modals */}
      <TaskDetailModal
        visible={modalVisible}
        taskId={selectedTask?.id ?? null}
        projectId={projectId}
        columns={(board?.columns ?? []).map((column) => ({
          id: column.id,
          name: column.name,
        }))}
        members={projectMembers.map((member: any) => ({
          id: member.id || member.employeeId,
          name: member.name || member.fullName,
        }))}
        initialAssigneeIds={
          selectedTask?.assignees?.map((a: any) => a.id) ??
          (selectedTask as any)?.assigneeIds ??
          []
        }
        onClose={closeTaskModal}
        onChanged={() => {
          if (board?.id) {
            void loadBoard(board.id, projectId, { silent: true })
          }
        }}
      />

      <CreateTaskModal
        visible={createTaskVisible}
        columns={board?.columns || []}
        defaultColumnId={targetColumnId}
        projectId={projectId}
        boardId={board?.id || ''}
        projectStartDate={project?.startDate}
        projectEndDate={project?.endDate}
        members={projectMembers.map((member: any) => ({
          id: member.id || member.employeeId,
          name: member.name || member.fullName,
          email: member.email || '',
        }))}
        labels={projectLabels}
        onCreateLabel={handleCreateLabel}
        onClose={closeCreateTaskModal}
        onSubmit={createTask}
      />

      <CreateBoardModal
        visible={createBoardVisible}
        onClose={() => setCreateBoardVisible(false)}
        onSubmit={createBoard}
      />

      <ImportTaskModal
        visible={importTaskVisible}
        projectId={projectId || ''}
        onClose={() => setImportTaskVisible(false)}
        onSuccess={() => {
          if (board?.id && projectId) {
            void loadBoard(board.id, projectId)
          }
        }}
      />

      <ProjectRiskForecastModal
        visible={riskForecastVisible}
        projectId={projectId || ''}
        onClose={() => setRiskForecastVisible(false)}
      />

      {/* Modal Gia hạn dự án nhanh */}
      <CModal
        visible={extendModalVisible}
        onClose={() => !extending && setExtendModalVisible(false)}
        alignment="center"
      >
        <CModalHeader>
          <CModalTitle className="fw-bold text-dark">Gia hạn dự án nhanh</CModalTitle>
        </CModalHeader>
        <CModalBody>
          <p className="text-secondary small mb-3">
            Chọn ngày kết thúc mới cho dự án <strong>{project?.name}</strong> để mở khóa chức năng tạo mới và nhập công việc trên bảng Kanban.
          </p>
          <div className="mb-2">
            <label className="form-label small fw-semibold text-dark">Ngày kết thúc mới</label>
            <CFormInput
              type="date"
              value={newEndDate}
              min={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setNewEndDate(e.target.value)}
            />
          </div>
        </CModalBody>
        <CModalFooter>
          <CButton
            color="secondary"
            variant="outline"
            disabled={extending}
            onClick={() => setExtendModalVisible(false)}
          >
            Hủy
          </CButton>
          <CButton
            color="primary"
            disabled={extending}
            onClick={() => void handleExtendProject()}
          >
            {extending ? <CSpinner size="sm" /> : 'Xác nhận gia hạn'}
          </CButton>
        </CModalFooter>
      </CModal>

      {/* Xác nhận xoá task */}
      <CModal
        visible={!!taskToDelete}
        onClose={() => !deleting && setTaskToDelete(null)}
        alignment="center"
      >
        <CModalHeader>
          <CModalTitle>Xoá công việc</CModalTitle>
        </CModalHeader>
        <CModalBody>
          Bạn chắc chắn muốn xoá <strong>{taskToDelete?.title}</strong>? Hành động này không thể hoàn tác.
        </CModalBody>
        <CModalFooter>
          <CButton
            color="secondary"
            variant="outline"
            disabled={deleting}
            onClick={() => setTaskToDelete(null)}
          >
            Huỷ
          </CButton>
          <CButton color="danger" disabled={deleting} onClick={() => void confirmDeleteTask()}>
            {deleting ? <CSpinner size="sm" /> : 'Xoá'}
          </CButton>
        </CModalFooter>
      </CModal>
    </div>
  )
}

export default KanbanBoard