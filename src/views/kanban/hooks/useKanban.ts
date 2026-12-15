import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { DropResult } from '@hello-pangea/dnd'
import toast from 'react-hot-toast'
import { showWarningToasts } from 'src/utils/warningToast'
import { authStorage } from 'src/services/authStorage'

import { projectService } from '../../../services/projectService'

import { Task } from '../../../types'
import {
  KanbanBoardSummary,
  KanbanTask,
} from 'src/types/KanbanType/kanban'
import { ProjectDetail } from 'src/types/ProjectType/project'
import taskService from 'src/services/taskService'

/**
 * Chuyển KanbanTask -> Task dùng cho TaskDetailModal.
 *
 * Lưu ý:
 * - KanbanTask.priority là number.
 * - Không được đổi KanbanTask.priority thành string
 *   vì Kanban đang dùng priority dạng number.
 */
export const toTaskModal = (task: KanbanTask): Task => ({
  id: task.id,
  content: task.title,
  description: task.description || '',
 priority:
  task.priority === 'High'
    ? 'Cao'
    : task.priority === 'Medium'
      ? 'Trung bình'
      : 'Thấp',
  assignee:
    task.assignees?.[0]?.fullName ||
    (task.assignees?.[0] as any)?.name ||
    (task as any)?.assigneeName ||
    (typeof (task as any)?.assignee === 'string' ? (task as any).assignee : null) ||
    'Chưa phân công',

  dueDate: task.dueDate
    ? new Date(task.dueDate).toLocaleDateString('vi-VN')
    : 'Chưa có hạn',

  comments: task.commentCount || 0,
  attachments: task.attachmentCount || 0,

  labels:
    task.labels?.map((label) => ({
      text: label.name,
      color: 'primary',
    })) || [],
})

/**
 * Filter task trên Kanban.
 */
// export const matchesTaskFilter = (
//   task: KanbanTask,
//   search: string,
//   priority: string,
// ) => {
//   const matchesSearch =
//     !search ||
//     `${task.title} ${task.description || ''}`
//       .toLowerCase()
//       .includes(search.toLowerCase())

//   /**
//    * priority của KanbanTask là number.
//    * Filter từ select là string.
//    */
//   const matchesPriority =
//     !priority || task.priority === Number(priority)

//   return matchesSearch && matchesPriority
// }
export const matchesTaskFilter = (
  task: KanbanTask,
  search: string,
  priority: string,
  onlyMyTasks = false,
  matchIds: string[] = [],
) => {
  const matchesSearch =
    !search ||
    `${task.title} ${task.description || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())

  const priorityMap: Record<string, string> = {
    '1': 'Low',
    '2': 'Medium',
    '3': 'High',
  }

  const matchesPriority =
    !priority || task.priority === priorityMap[priority]

  const normalizedMatchIds = matchIds
    .map((id) => String(id).trim().toLowerCase())
    .filter(Boolean)

  const matchesOwner =
    !onlyMyTasks ||
    normalizedMatchIds.length === 0 ||
    (task.assignees ?? []).some((assignee: any) =>
      [assignee?.userId, assignee?.id, assignee?.employeeId]
        .filter(Boolean)
        .some((id) => normalizedMatchIds.includes(String(id).toLowerCase())),
    ) ||
    ((task as any).assigneeIds ?? []).some((id: string) =>
      normalizedMatchIds.includes(String(id).toLowerCase()),
    )

  return matchesSearch && matchesPriority && matchesOwner
}

export const useKanban = () => {
  const { projectId } = useParams<{
    projectId: string
  }>()

  // =========================================================
  // PROJECT
  // =========================================================

  const [project, setProject] =
    useState<ProjectDetail | null>(null)

  // =========================================================
  // BOARDS
  // =========================================================

  const [boards, setBoards] =
    useState<KanbanBoardSummary[]>([])

  const [board, setBoard] =
    useState<KanbanBoardSummary | null>(null)

  // =========================================================
  // LOADING / ERROR
  // =========================================================

  const [loading, setLoading] = useState(true)

  const [boardLoading, setBoardLoading] =
    useState(false)

  const [error, setError] = useState('')

  // =========================================================
  // FILTERS
  // =========================================================

  const [search, setSearch] = useState('')

  const [priority, setPriority] = useState('')

  const [onlyMyTasks, setOnlyMyTasks] = useState(false)

  // =========================================================
  // TASK DETAIL
  // =========================================================

  const [selectedTask, setSelectedTask] =
    useState<KanbanTask | null>(null)

  const [modalVisible, setModalVisible] =
    useState(false)

  // =========================================================
  // CREATE BOARD
  // =========================================================

  const [createBoardVisible, setCreateBoardVisible] =
    useState(false)

  // =========================================================
  // CREATE TASK
  // =========================================================

  const [createTaskVisible, setCreateTaskVisible] =
    useState(false)

  const [targetColumnId, setTargetColumnId] =
    useState('')

  // =========================================================
  // LOAD BOARD
  // =========================================================

  /**
   * Load toàn bộ dữ liệu của một board thật:
   *
   * 1. GET board detail
   * 2. GET board tasks
   * 3. Gắn task vào column theo columnId
   */
  const loadBoard = useCallback(
    async (
      boardId: string,
      currentProjectId = projectId,
      options?: { silent?: boolean },
    ) => {
      if (!currentProjectId || !boardId) {
        return
      }

      const silent = options?.silent === true

      try {
        if (!silent) {
          setBoardLoading(true)
        }
        setError('')

        const [detail, tasks] =
          await Promise.all([
            projectService.getBoard(
              currentProjectId,
              boardId,
            ),

            projectService.getBoardTasks(
              boardId,
              currentProjectId,
            ),
          ])

        const columns = (
          detail.columns || []
        ).map((column) => ({
          ...column,

          tasks: tasks.filter(
            (task) =>
              task.columnId === column.id,
          ),
        }))

        setBoard({
          ...detail,
          columns,
        } as KanbanBoardSummary)
      } catch (err: any) {
        console.error(
          'Load Kanban board error:',
          err,
        )

        if (!silent) {
          setError(
            err?.response?.data?.message ||
              err?.message ||
              'Không thể tải dữ liệu Kanban của dự án.',
          )
          setBoard(null)
        }
      } finally {
        if (!silent) {
          setBoardLoading(false)
        }
      }
    },
    [projectId],
  )

  /**
   * Đồng bộ ngầm thông tin dự án + danh sách board + nội dung board hiện tại
   * khi có sự kiện Realtime từ thành viên khác mà KHÔNG bật spinner gây nháy trang.
   */
  const silentSyncProjectBoard = useCallback(
    async (preferredBoardId?: string | null) => {
      if (!projectId) return
      try {
        const [projectResult, boardsResult] = await Promise.all([
          projectService.getProjectById(projectId),
          projectService.getBoards(projectId),
        ])
        setProject(projectResult)
        setBoards(boardsResult)

        const targetBoardId =
          board?.id && boardsResult.some((b) => b.id === board.id)
            ? board.id
            : preferredBoardId && boardsResult.some((b) => b.id === preferredBoardId)
              ? preferredBoardId
              : boardsResult[0]?.id

        if (targetBoardId) {
          await loadBoard(targetBoardId, projectId, { silent: true })
        }
      } catch (err) {
        console.warn('Silent Kanban sync skipped:', err)
      }
    },
    [board?.id, loadBoard, projectId],
  )

  // =========================================================
  // LOAD PROJECT + BOARDS
  // =========================================================

  useEffect(() => {
    if (!projectId) {
      return
    }

    const load = async () => {
      try {
        setLoading(true)
        setError('')

        /**
         * Chỉ load project + danh sách board trước.
         */
        const [
          projectResult,
          boardsResult,
        ] = await Promise.all([
          projectService.getProjectById(projectId),
          projectService.getBoards(projectId),
        ])

        setProject(projectResult)
        setBoards(boardsResult)

        /**
         * Mặc định chọn board đầu tiên.
         */
        const defaultBoard =
          boardsResult[0]

        if (defaultBoard) {
          await loadBoard(
            defaultBoard.id,
            projectId,
          )
        } else {
          setBoard(null)
        }
      } catch (err: any) {
        console.error(
          'Load Kanban error:',
          err,
        )

        setError(
          err?.response?.data?.message ||
            err?.message ||
            'Không thể tải dữ liệu Kanban.',
        )

        setBoard(null)
      } finally {
        setLoading(false)
      }
    }

    void load()
  }, [projectId, loadBoard])

  // =========================================================
  // DRAG & DROP
  // =========================================================

  /**
   * Backend là source of truth.
   *
   * Sau khi move thành công:
   * -> reload board
   * -> tránh FE lệch database.
   */
  const moveTaskBetweenColumns = async (
    task: KanbanTask,
    sourceColumnId: string,
    destinationColumnId: string,
    destinationIndex: number,
  ) => {
    if (!board) {
      return
    }

    const sourceColumn =
      board.columns?.find(
        (column) =>
          column.id === sourceColumnId,
      )

    const destinationColumn =
      board.columns?.find(
        (column) =>
          column.id === destinationColumnId,
      )

    if (
      !sourceColumn ||
      !destinationColumn
    ) {
      return
    }

    // Đồng bộ khóa trạng thái dự án (OnHold/Completed/Cancelled)
    const projStatus = String(project?.status ?? '').toLowerCase()
    if (projStatus === 'onhold' || projStatus === 'completed' || projStatus === 'cancelled') {
      toast.error('Dự án đang ở chế độ chỉ đọc (Tạm dừng / Hoàn thành / Đã hủy). Không thể di chuyển công việc.')
      return
    }

    // Đồng bộ Cổng Workflow từ BE (4 trạng thái: Todo -> InProgress -> Review -> Done)
    const classifyCol = (col: any): 'todo' | 'inprogress' | 'review' | 'done' => {
      const t = String(col?.columnType ?? '').toLowerCase()
      const n = String(col?.name ?? '').toLowerCase()
      if (t === 'done' || t === '4' || n.includes('hoàn thành') || n === 'done') return 'done'
      if (t === 'review' || t === '3' || n.includes('review') || n.includes('duyệt')) return 'review'
      if (t === 'inprogress' || t === '2' || n.includes('đang') || n.includes('progress')) return 'inprogress'
      return 'todo'
    }

    const srcKind = classifyCol(sourceColumn)
    const destKind = classifyCol(destinationColumn)

    if (projStatus === 'planning' && (sourceColumnId !== destinationColumnId || destKind !== 'todo')) {
      toast.error(
        'Dự án đang ở trạng thái Đang lên kế hoạch. Chỉ cho phép sắp xếp công việc trong cột Cần làm; Quản lý dự án cần kích hoạt dự án trước khi kéo chuyển tiến độ.',
      )
      return
    }

    if (srcKind === 'todo' && destKind === 'review') {
      toast.error('Công việc cần chuyển sang Đang thực hiện trước khi gửi sang Chờ duyệt.')
      return
    }
    const currentUserId = authStorage.getCurrentUserId()
    const isPmOrAdmin =
      authStorage.isAdmin() ||
      (Boolean(currentUserId) &&
        ((Boolean(project?.managerId) &&
          project?.managerId?.toLowerCase() === currentUserId.toLowerCase()) ||
          (Boolean(project?.manager?.id) &&
            project?.manager?.id?.toLowerCase() === currentUserId.toLowerCase()))) ||
      Boolean(
        project?.allowedActions?.some((a) =>
          ['create_board', 'edit', 'complete', 'settings'].includes(String(a).toLowerCase()),
        ),
      )

    if (destKind === 'done' && srcKind !== 'done' && srcKind !== 'review') {
      toast.error('Công việc phải đi qua bước Chờ duyệt trước khi chuyển sang Hoàn thành.')
      return
    }

    if (!isPmOrAdmin) {
      if (srcKind === 'review' && sourceColumnId !== destinationColumnId) {
        toast.error('Công việc đang chờ duyệt. Chỉ Quản lý dự án hoặc Quản trị viên mới có quyền phê duyệt hoặc yêu cầu chỉnh sửa.')
        return
      }
      if (srcKind === 'done' && sourceColumnId !== destinationColumnId) {
        toast.error('Công việc đã hoàn thành. Chỉ Quản lý dự án hoặc Quản trị viên mới có quyền mở lại.')
        return
      }
      if (destKind === 'done' && srcKind !== 'done') {
        toast.error('Chỉ Quản lý dự án hoặc Quản trị viên mới có quyền chuyển công việc sang Hoàn thành.')
        return
      }
    } else {
      if (srcKind === 'review' && destKind !== 'review' && destKind !== 'done') {
        toast.error('Vui lòng mở chi tiết công việc và dùng nút "Yêu cầu sửa lại" (kèm lý do) thay vì kéo thả khỏi cột Chờ duyệt.')
        return
      }
      if (srcKind === 'done' && destKind !== 'done' && destKind !== 'inprogress') {
        toast.error('Mở lại công việc đã hoàn thành chỉ được phép đưa về cột Đang thực hiện.')
        return
      }
    }

    try {
      await projectService.moveTask(
        task.id,
        {
          taskId: task.id,
          columnId: destinationColumnId,
          position: destinationIndex,
          version: task.version,
        },
      )

      toast.success(
        'Đã cập nhật vị trí công việc',
      )

      await loadBoard(
        board.id,
        projectId,
      )
    } catch (err: any) {
      console.error(
        'Move task error:',
        err,
      )

      if (!err?._toastShown) {
        const backendMsg =
          err?.response?.data?.message ||
          err?.response?.data?.error?.description ||
          err?.response?.data?.errors?.[0]?.message ||
          'Không thể cập nhật vị trí công việc.'

        toast.error(backendMsg)
      }
      await loadBoard(board.id, projectId)
    }
  }

  const onDragEnd = async (
    result: DropResult,
  ) => {
    if (!board || !result.destination) {
      return
    }

    const sourceColumnId =
      result.source.droppableId

    const destinationColumnId =
      result.destination.droppableId

    const sourceColumn =
      board.columns?.find(
        (column) =>
          column.id === sourceColumnId,
      )

    if (!sourceColumn) {
      return
    }

    const task =
      sourceColumn.tasks?.find(
        (item) =>
          item.id === result.draggableId,
      )

    if (!task) {
      return
    }

    /**
     * Không có thay đổi vị trí.
     */
    if (
      sourceColumnId ===
        destinationColumnId &&
      result.destination.index ===
        result.source.index
    ) {
      return
    }

    await moveTaskBetweenColumns(
      task,
      sourceColumnId,
      destinationColumnId,
      result.destination.index,
    )
  }

  const quickMoveTask = async (
    task: KanbanTask,
    destinationColumnId: string,
  ) => {
    if (!board) {
      return
    }

    const sourceColumn = board.columns?.find((col) =>
      (col.tasks ?? []).some((t) => t.id === task.id),
    )

    if (!sourceColumn || sourceColumn.id === destinationColumnId) {
      return
    }

    const destinationColumn = board.columns?.find(
      (col) => col.id === destinationColumnId,
    )
    const nextPosition = destinationColumn?.tasks?.length ?? 0

    await moveTaskBetweenColumns(
      task,
      sourceColumn.id,
      destinationColumnId,
      nextPosition,
    )
  }

  // =========================================================
  // CREATE BOARD
  // =========================================================

  /**
   * Create Board - API thật.
   */
  const createBoard = async (
    name: string,
    description: string,
  ) => {
    if (!projectId) {
      throw new Error(
        'Không xác định được dự án.',
      )
    }

    if (!name.trim()) {
      throw new Error(
        'Vui lòng nhập tên board.',
      )
    }

    try {
      const createdBoard =
        await projectService.createBoard(
          projectId,
          {
            name: name.trim(),
            description:
              description.trim() ||
              undefined,
          },
        )

      /**
       * Append board mới vào danh sách.
       */
      setBoards((previous) => [
        ...previous,
        createdBoard,
      ])

      setCreateBoardVisible(false)

      /**
       * Board vừa tạo là board thật từ DB.
       */
      await loadBoard(
        createdBoard.id,
        projectId,
      )

      toast.success(
        `Đã tạo board "${createdBoard.name}"`,
      )
    } catch (err: any) {
      console.error(
        'Create board error:',
        err,
      )

      throw new Error(
        err?.response?.data?.message ||
          err?.message ||
          'Không thể tạo board.',
      )
    }
  }

  // =========================================================
  // CREATE TASK
  // =========================================================

  /**
   * Create Task - API thật.
   *
   * QUAN TRỌNG:
   *
   * Không gửi reporterId từ frontend.
   *
   * Backend tự lấy:
   *     reporterId = ICurrentUser.UserId
   *                  = JWT claim "sub"
   *
   * Không gửi:
   * - reporterId
   * - status
   * - position
   * - progress
   * - createdAt
   *
   * Các field trên do backend/domain xử lý.
   */
  const createTask = async (params: {
    projectId: string
    boardId: string
    columnId: string

    title: string
    description: string

    taskType: number
    priority: number

    startDate?: string | null
    dueDate?: string | null

    storyPoint?: number
    estimateHour?: number

    assigneeIds: string[]
    labelIds: string[]
    checklistItems?: string[]
  }) => {
    // -------------------------------------------------------
    // BASIC VALIDATION
    // -------------------------------------------------------

    if (!projectId) {
      throw new Error(
        'Không xác định được dự án.',
      )
    }

    if (!board) {
      throw new Error(
        'Không xác định được Kanban board.',
      )
    }

    if (
      params.projectId !== projectId
    ) {
      throw new Error(
        'Project không hợp lệ.',
      )
    }

    if (
      params.boardId !== board.id
    ) {
      throw new Error(
        'Board không hợp lệ.',
      )
    }

    if (!params.columnId) {
      throw new Error(
        'Vui lòng chọn cột Kanban.',
      )
    }

    if (!params.title.trim()) {
      throw new Error(
        'Vui lòng nhập tiêu đề công việc.',
      )
    }

    // -------------------------------------------------------
    // DATE VALIDATION
    // -------------------------------------------------------

    if (
      params.startDate &&
      params.dueDate
    ) {
      const start =
        new Date(params.startDate)

      const due =
        new Date(params.dueDate)

      if (due < start) {
        throw new Error(
          'Ngày kết thúc không được trước ngày bắt đầu.',
        )
      }
    }

    // -------------------------------------------------------
    // CREATE TASK
    // -------------------------------------------------------

    try {
      const createdRes = await projectService.createTask({
        projectId: params.projectId,

        boardId: params.boardId,

        columnId: params.columnId,

        title: params.title.trim(),

        description:
          params.description?.trim() ||
          '',

        taskType: params.taskType,

        priority: params.priority,

        startDate:
          params.startDate || null,

        dueDate:
          params.dueDate || null,

        storyPoint: 0,

        estimateHour: 0,

        assigneeIds:
          params.assigneeIds || [],

        labelIds:
          params.labelIds || [],
      })

      const createdTaskId =
        (createdRes as any)?.id ||
        (createdRes as any)?.data?.id ||
        null

      if (createdTaskId && Array.isArray(params.checklistItems) && params.checklistItems.length > 0) {
        try {
          const { checklistService } = await import('src/services/checklistService')
          await checklistService.createChecklist(createdTaskId, {
            title: 'Checklist các bước thực hiện (AI gợi ý)',
          })
          const lists = await checklistService.getTaskChecklists(createdTaskId)
          const targetList = lists[0]
          if (targetList?.id) {
            let itemOrder = 0
            for (const itemText of params.checklistItems) {
              if (itemText.trim()) {
                await checklistService.createChecklistItem(targetList.id, {
                  content: itemText.trim(),
                  orderIndex: itemOrder++,
                })
              }
            }
          }
        } catch (clErr) {
          console.warn('Could not attach AI checklist items:', clErr)
        }
      }

      // -----------------------------------------------------
      // API SUCCESS
      // -----------------------------------------------------

      /**
       * Không tự append task giả vào FE.
       *
       * Backend/database là source of truth.
       * Reload lại board sau khi create thành công.
       */
      await loadBoard(
        board.id,
        projectId,
      )

      setCreateTaskVisible(false)

      setTargetColumnId('')

      const columnName =
        board.columns?.find(
          (column) =>
            column.id ===
            params.columnId,
        )?.name || 'Kanban'

      toast.success(
        `Đã tạo công việc vào "${columnName}"`,
      )
      showWarningToasts(createdRes?.warnings ?? createdRes?.data?.warnings)
    } catch (err: any) {
      console.error(
        'Create task error:',
        err,
      )

      const errorMsg =
        err?.response?.data?.message ||
        err?.message ||
        'Không thể tạo công việc.'

      if (!err?._toastShown) {
        toast.error(errorMsg, { id: `create-task-err-${errorMsg}` })
      }

      const wrapped: any = new Error(errorMsg)
      wrapped._toastShown = true
      throw wrapped
    }
  }

  // =========================================================
  // TASK DETAIL
  // =========================================================

  const openTaskModal = useCallback((
    task: KanbanTask,
  ) => {
    setSelectedTask(task)
    setModalVisible(true)
  }, [])

  const closeTaskModal = useCallback(() => {
    setModalVisible(false)
    setSelectedTask(null)
  }, [])

  // =========================================================
  // UPDATE TASK
  // =========================================================

  /**
   * Hiện tại chưa có endpoint update task
   * trong contract backend được cung cấp.
   *
   * Không mock dữ liệu.
   */
  const updateTask = async (
    updated: KanbanTask,
  ) => {
    if (!board) {
      return
    }

    console.warn(
      'updateTask chưa được nối API backend:',
      updated.id,
    )
  }

const deleteTask = async (taskId: string) => {
  if (!board) {
    return
  }

  try {
    await taskService.deleteTask(taskId)

    setBoard((prevBoard) => {
      if (!prevBoard) return prevBoard

      return {
        ...prevBoard,
        columns: prevBoard.columns.map((column) => ({
          ...column,
          tasks: column.tasks.filter(
            (task) => task.id !== taskId,
          ),
        })),
      }
    })
  } catch (error: any) {
    const message =
      error?.response?.data?.message ||
      error?.response?.data?.error?.description ||
      error?.message ||
      'Không thể xóa công việc.'
    toast.error(message)
    if (error && typeof error === 'object') {
      error._toastShown = true
    }
    throw error
  }
}

  // =========================================================
  // OPEN CREATE TASK MODAL
  // =========================================================

  const openCreateTaskModal = (
    columnId?: string,
  ) => {
    if (!board) {
      toast.error(
        'Dự án chưa có Kanban board.',
      )

      return
    }

    const selectedColumnId =
      columnId ||
      board.columns?.[0]?.id ||
      ''

    if (!selectedColumnId) {
      toast.error(
        'Board chưa có cột Kanban.',
      )

      return
    }

    setTargetColumnId(
      selectedColumnId,
    )

    setCreateTaskVisible(true)
  }

  // =========================================================
  // CLOSE CREATE TASK MODAL
  // =========================================================

  const closeCreateTaskModal = () => {
    setCreateTaskVisible(false)
    setTargetColumnId('')
  }

  // =========================================================
  // RETURN
  // =========================================================

  return {
    projectId,

    project,

    boards,

    board,

    loading,

    boardLoading,

    error,

    // Filters
    search,
    priority,
    onlyMyTasks,
    setSearch,
    setPriority,
    setOnlyMyTasks,

    // Task detail
    selectedTask,
    modalVisible,

    openTaskModal,
    closeTaskModal,

    updateTask,
    deleteTask,

    // Create board
    createBoardVisible,
    setCreateBoardVisible,

    // Create task
    createTaskVisible,
    targetColumnId,

    openCreateTaskModal,
    closeCreateTaskModal,

    // Board
    loadBoard,
    silentSyncProjectBoard,
    onDragEnd,
    quickMoveTask,

    // Actions
    createBoard,
    createTask,
  }
}