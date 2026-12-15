

// import React, { useCallback, useEffect, useRef, useState } from 'react'
// import { useNavigate, useSearchParams } from 'react-router-dom'
// import { DragDropContext, type DropResult } from '@hello-pangea/dnd'
// import { useProjectRealtime } from 'src/hooks/useProjectRealtime'
// import axiosClient from 'src/api/axiosClient'
// import {
//   CButton,
//   CCard,
//   CCardBody,
//   CFormInput,
//   CModal,
//   CModalBody,
//   CModalFooter,
//   CModalHeader,
//   CModalTitle,
//   CSpinner,
// } from '@coreui/react'
// import CIcon from '@coreui/icons-react'
// import { cilCalendar, cilInfo, cilPlus, cilWarning } from '@coreui/icons'
// import toast from 'react-hot-toast'
// import { authStorage } from 'src/services/authStorage'
// import { useKanban, matchesTaskFilter } from './hooks/useKanban'
// import { KanbanHeader } from './components/KanbanHeader'

// import { CreateTaskModal, TaskLabelOption } from './components/CreateTaskModal'
// import { CreateBoardModal } from './components/CreateBoardModal'
// import { ImportTaskModal } from './components/ImportTaskModal'
// import { ProjectRiskForecastModal } from './components/ProjectRiskForecastModal'
// import { AIQuickCreateTaskModal } from './components/AIQuickCreateTaskModal'

// import { KanbanColumnView } from './components/KanbanColumnView'

// import { ProjectMemberResponse, projectService } from 'src/services/projectService'
// import { normalizeProjectPriority } from 'src/utils/projectPriority'
// import { mapProjectMemberToAssigneeOption } from 'src/utils/taskAssigneePermissions'
// import ToastAlert from 'src/components/ToastAlert'
// import { TaskDetailModal } from '../TaskDetail/components/TaskDetailModal'
// import labelService from 'src/services/labelService'
// import { KanbanTask } from 'src/types/KanbanType/kanban'
// import TaskDeleteZone, { TASK_DELETE_ZONE_ID } from './components/Taskdeletezone'

// const KanbanBoard: React.FC = () => {
//   const {
//     projectId,
//     project,
//     boards,
//     board,
//     loading,
//     boardLoading,
//     error,
//     search,
//     priority,
//     onlyMyTasks,
//     setSearch,
//     setPriority,
//     setOnlyMyTasks,
//     selectedTask,
//     modalVisible,
//     openTaskModal,
//     closeTaskModal,
//     deleteTask,
//     createBoardVisible,
//     setCreateBoardVisible,
//     createTaskVisible,
//     targetColumnId,
//     openCreateTaskModal,
//     closeCreateTaskModal,
//     loadBoard,
//     silentSyncProjectBoard,
//     onDragEnd,
//     quickMoveTask,
//     createBoard,
//     createTask,
//   } = useKanban()

//   const navigate = useNavigate()
//   const [searchParams, setSearchParams] = useSearchParams()
//   const urlTaskId = searchParams.get('taskId')?.trim() || null
//   // Ghi nhận khi mở modal từ thao tác click trên Kanban (push history) để nút Đóng không để dư lịch sử
//   const pushedTaskParamRef = useRef(false)
//   const resolvingTaskIdRef = useRef<string | null>(null)
//   const isClosingTaskModalRef = useRef(false)

//   const [projectMembers, setProjectMembers] = useState<ProjectMemberResponse[]>([])
//   const [projectLabels, setProjectLabels] = useState<TaskLabelOption[]>([])
//   const [importTaskVisible, setImportTaskVisible] = useState(false)
//   const [riskForecastVisible, setRiskForecastVisible] = useState(false)
//   const [aiCreateTaskVisible, setAiCreateTaskVisible] = useState(false)
//   const [activatingProject, setActivatingProject] = useState(false)
//   const [requestingActivation, setRequestingActivation] = useState(false)
//   const [localActivationRequested, setLocalActivationRequested] = useState(false)

//   // --- Gia hạn dự án nhanh khi quá hạn ---
//   const [extendModalVisible, setExtendModalVisible] = useState(false)
//   const [newEndDate, setNewEndDate] = useState('')
//   const [extending, setExtending] = useState(false)

//   const projectStatusLower = String(project?.status ?? '').toLowerCase()
//   const isProjectPlanning = projectStatusLower === 'planning'
//   const isProjectReadOnly =
//     projectStatusLower === 'onhold' ||
//     projectStatusLower === 'completed' ||
//     projectStatusLower === 'cancelled'

//   const readOnlyStatusLabel =
//     projectStatusLower === 'onhold'
//       ? 'Tạm dừng (OnHold)'
//       : projectStatusLower === 'completed'
//         ? 'Đã hoàn thành (Completed)'
//         : projectStatusLower === 'cancelled'
//           ? 'Đã hủy (Cancelled)'
//           : ''

//   const isProjectExpired = Boolean(
//     !isProjectReadOnly && project?.endDate && new Date(project.endDate).getTime() < Date.now()
//   )

//   const daysOverdue = isProjectExpired && project?.endDate
//     ? Math.max(1, Math.ceil((Date.now() - new Date(project.endDate).getTime()) / (1000 * 60 * 60 * 24)))
//     : 0

//   // R6: Frontend không tự suy diễn quyền, chỉ bám đúng project.allowedActions từ Backend
//   const allowedActionSet = React.useMemo(
//     () => new Set((project?.allowedActions ?? []).map((a) => String(a).trim().toLowerCase())),
//     [project?.allowedActions],
//   )
//   const canStartProject = allowedActionSet.has('start')
//   const canCreateBoard = allowedActionSet.has('create_board')
//   const isProjectManagerOrAdmin =
//     canCreateBoard ||
//     canStartProject ||
//     allowedActionSet.has('settings') ||
//     allowedActionSet.has('edit')
//   const canExtendProject = !isProjectReadOnly && allowedActionSet.has('edit')

//   const handleQuickActivateProject = async () => {
//     if (!projectId) return
//     try {
//       setActivatingProject(true)
//       await projectService.start(projectId)
//       toast.success('Đã kích hoạt dự án sang Đang hoạt động và gửi thông báo cho toàn bộ thành viên!')
//       await silentSyncProjectBoard()
//       if (board?.id) {
//         await loadBoard(board.id, projectId)
//       }
//     } catch (err: any) {
//       if (!err?._toastShown) {
//         toast.error(
//           err?.response?.data?.message ||
//             err?.response?.data?.error?.description ||
//             'Không thể kích hoạt dự án.',
//         )
//       }
//     } finally {
//       setActivatingProject(false)
//     }
//   }

//   const handleRequestActivation = async () => {
//     if (!projectId) return
//     try {
//       setRequestingActivation(true)
//       await projectService.requestActivation(projectId)
//       setLocalActivationRequested(true)
//       toast.success('Đã gửi thông báo đề xuất kích hoạt dự án tới Quản lý dự án!')
//       await silentSyncProjectBoard()
//     } catch (err: any) {
//       const msg =
//         err?.response?.data?.message ||
//         err?.response?.data?.error?.description ||
//         'Không thể gửi thông báo tới Quản lý dự án.'
//       if (err?.response?.status === 409) {
//         setLocalActivationRequested(true)
//       }
//       toast.error(msg)
//     } finally {
//       setRequestingActivation(false)
//     }
//   }

//   const handleExtendProject = async () => {
//     if (!canExtendProject) {
//       toast.error('Chỉ Quản lý dự án hoặc Quản trị viên mới có quyền gia hạn dự án.')
//       return
//     }

//     if (!newEndDate) {
//       toast.error('Vui lòng chọn ngày kết thúc mới cho dự án.')
//       return
//     }

//     if (new Date(newEndDate).getTime() <= Date.now()) {
//       toast.error('Ngày gia hạn mới phải lớn hơn ngày hiện tại.')
//       return
//     }

//     if (!projectId || !project) return

//     try {
//       setExtending(true)
//       await projectService.updateProject(projectId, {
//         name: project.name,
//         description: project.description,
//         startDate: project.startDate,
//         endDate: `${newEndDate}T23:59:59Z`,
//         priority: normalizeProjectPriority(project.priority),
//       })

//       toast.success('Gia hạn dự án thành công!')
//       setExtendModalVisible(false)
//       if (board?.id) {
//         await loadBoard(board.id, projectId)
//       } else {
//         window.location.reload()
//       }
//     } catch (err: any) {
//       if (!err?._toastShown) {
//         toast.error(err?.response?.data?.message || 'Không thể gia hạn dự án.')
//       }
//     } finally {
//       setExtending(false)
//     }
//   }

//   // --- Xoá task bằng kéo thả ---
//   const [isDragging, setIsDragging] = useState(false)
//   const [taskToDelete, setTaskToDelete] = useState<KanbanTask | null>(null)
//   const [deleting, setDeleting] = useState(false)

//   const loadProjectAuxData = useCallback(async () => {
//     if (!projectId) {
//       setProjectMembers([])
//       setProjectLabels([])
//       return
//     }

//     try {
//       const members = await projectService.getProjectMembers(projectId)
//       setProjectMembers(members)
//     } catch (error) {
//       console.error('Không thể tải thành viên dự án:', error)
//     }

//     try {
//       const labels = await labelService.getProjectLabels(projectId)
//       const rawLabels = Array.isArray(labels)
//         ? labels
//         : (labels as any)?.data?.data || (labels as any)?.data || []

//       if (Array.isArray(rawLabels)) {
//         const mappedLabels = rawLabels
//           .map((l: any) => ({
//             id: l.id,
//             name: l.name,
//             color: l.color || '#0d6efd',
//           }))
//         setProjectLabels(mappedLabels)
//       }
//     } catch (error) {
//       console.error('Lỗi khi tải labels:', error)
//     }
//   }, [projectId])

//   useEffect(() => {
//     void loadProjectAuxData()
//   }, [loadProjectAuxData])

//   const removeTaskIdFromUrl = useCallback(
//     (replace = true) => {
//       const next = new URLSearchParams(searchParams)
//       if (!next.has('taskId')) return
//       next.delete('taskId')
//       setSearchParams(next, { replace })
//     },
//     [searchParams, setSearchParams],
//   )

//   const handleOpenTaskModal = useCallback(
//     (task: KanbanTask) => {
//       isClosingTaskModalRef.current = false
//       openTaskModal(task)
//       if (urlTaskId?.toLowerCase() !== task.id.toLowerCase()) {
//         const next = new URLSearchParams(searchParams)
//         next.set('taskId', task.id)
//         pushedTaskParamRef.current = !urlTaskId
//         setSearchParams(next, { replace: Boolean(urlTaskId) })
//       }
//     },
//     [openTaskModal, searchParams, setSearchParams, urlTaskId],
//   )

//   const handleCloseTaskModal = useCallback(() => {
//     isClosingTaskModalRef.current = true
//     closeTaskModal()
//     if (!urlTaskId) {
//       pushedTaskParamRef.current = false
//       isClosingTaskModalRef.current = false
//       return
//     }
//     if (pushedTaskParamRef.current) {
//       pushedTaskParamRef.current = false
//       navigate(-1)
//     } else {
//       removeTaskIdFromUrl(true)
//     }
//   }, [closeTaskModal, navigate, removeTaskIdFromUrl, urlTaskId])

//   // Đồng bộ URL ?taskId=... <-> TaskDetailModal (hỗ trợ deep-link trực tiếp & nút Back trình duyệt)
//   useEffect(() => {
//     if (loading || boardLoading || !project) return

//     if (!urlTaskId) {
//       resolvingTaskIdRef.current = null
//       pushedTaskParamRef.current = false
//       isClosingTaskModalRef.current = false
//       if (modalVisible) {
//         closeTaskModal()
//       }
//       return
//     }

//     // Nếu người dùng đang chủ động đóng modal, không tự động mở lại task khi urlTaskId chưa kịp xóa
//     if (isClosingTaskModalRef.current) {
//       return
//     }

//     if (modalVisible && selectedTask?.id?.toLowerCase() === urlTaskId.toLowerCase()) {
//       return
//     }

//     const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
//     if (!uuidRegex.test(urlTaskId)) {
//       pushedTaskParamRef.current = false
//       removeTaskIdFromUrl(true)
//       toast.error('Đường dẫn công việc không hợp lệ.')
//       return
//     }

//     const foundInCurrentBoard = (board?.columns ?? [])
//       .flatMap((col) => col.tasks || [])
//       .find((t) => t.id.toLowerCase() === urlTaskId.toLowerCase())

//     if (foundInCurrentBoard) {
//       resolvingTaskIdRef.current = null
//       openTaskModal(foundInCurrentBoard)
//       return
//     }

//     if (resolvingTaskIdRef.current?.toLowerCase() === urlTaskId.toLowerCase()) {
//       return
//     }

//     let cancelled = false
//     resolvingTaskIdRef.current = urlTaskId

//     const verifyAndOpenDeepLinkTask = async () => {
//       try {
//         const res = await axiosClient.get(`/api/v1/tasks/${urlTaskId}`, {
//           skipAuthRedirect403: true,
//         } as any)
//         if (cancelled) return

//         const detail = res.data?.data ?? res.data
//         if (
//           !detail?.id ||
//           !projectId ||
//           String(detail.projectId ?? '').toLowerCase() !== projectId.toLowerCase()
//         ) {
//           pushedTaskParamRef.current = false
//           closeTaskModal()
//           removeTaskIdFromUrl(true)
//           toast.error('Công việc không thuộc dự án này hoặc không tồn tại.')
//           return
//         }

//         if (detail.boardId && board?.id && detail.boardId !== board.id) {
//           await loadBoard(detail.boardId, projectId, { silent: true })
//         }

//         if (cancelled) return
//         openTaskModal({
//           id: detail.id,
//           title: detail.title,
//           description: detail.description ?? '',
//           priority: String(detail.priority ?? 'Low'),
//           position: detail.position ?? 0,
//           boardId: detail.boardId,
//           columnId: detail.columnId,
//           startDate: detail.startDate ?? null,
//           dueDate: detail.dueDate ?? null,
//           assignees: (detail.assigneeIds ?? []).map((id: string) => ({ id, fullName: '' })),
//         } as KanbanTask)
//       } catch {
//         if (cancelled) return
//         pushedTaskParamRef.current = false
//         closeTaskModal()
//         removeTaskIdFromUrl(true)
//         toast.error('Công việc không tồn tại hoặc bạn không có quyền xem công việc này.')
//       } finally {
//         if (!cancelled && resolvingTaskIdRef.current?.toLowerCase() === urlTaskId.toLowerCase()) {
//           resolvingTaskIdRef.current = null
//         }
//       }
//     }

//     void verifyAndOpenDeepLinkTask()

//     const currentUserIdLower = authStorage.getCurrentUserId()?.toLowerCase() ?? ''
//   const currentProjectMember = React.useMemo(
//     () =>
//       projectMembers.find((m: any) =>
//         [m.id, m.userId, m.employeeId]
//           .filter(Boolean)
//           .some((id) => String(id).toLowerCase() === currentUserIdLower),
//       ),
//     [projectMembers, currentUserIdLower],
//   )
//   const isCurrentUserViewerOnly =
//     !authStorage.isAdmin() &&
//     !isProjectManagerOrAdmin &&
//     String(currentProjectMember?.projectRole ?? '').toLowerCase() === 'viewer'
//   const canCreateLabelInProject =
//     !isProjectReadOnly &&
//     !isCurrentUserViewerOnly &&
//     (authStorage.isAdmin() || authStorage.hasPermission('TASK.CREATE'))

//   return () => {
//       cancelled = true
//     }
//   }, [
//     board?.columns,
//     board?.id,
//     boardLoading,
//     closeTaskModal,
//     loadBoard,
//     loading,
//     modalVisible,
//     openTaskModal,
//     project,
//     projectId,
//     removeTaskIdFromUrl,
//     selectedTask?.id,
//     urlTaskId,
//   ])

//   // --- Đồng bộ Realtime khi có người khác sửa cùng Project / Kanban ---
//   const { viewers } = useProjectRealtime({
//     projectId,
//     isBusy: isDragging,
//     onProjectChanged: (payload) => {
//       if (
//         payload.eventType.includes('Project') ||
//         payload.eventType.includes('Board') ||
//         payload.eventType === 'ConcurrencyConflict'
//       ) {
//         void silentSyncProjectBoard(payload.boardId)
//       } else if (board?.id) {
//         void loadBoard(board.id, projectId, { silent: true })
//       } else {
//         void silentSyncProjectBoard(payload.boardId)
//       }

//       if (payload.eventType.includes('Label') || payload.eventType.includes('Member')) {
//         void loadProjectAuxData()
//       }
//     },
//   })

//   /** Tạo label mới cho dự án rồi reload danh sách */
//   const handleCreateLabel = async (name: string, color: string) => {
//     if (!projectId) return
//     try {
//       await labelService.createLabel(projectId, { name, color })
//       const response: any = await labelService.getProjectLabels(projectId)
//       const rawLabels = response?.data?.data || response?.data || response || []
//       if (Array.isArray(rawLabels)) {
//         setProjectLabels(
//           rawLabels.map((l: any) => ({ id: l.id, name: l.name, color: l.color || '#0d6efd' })),
//         )
//       }
//       toast.success('Đã tạo nhãn mới.')
//     } catch (err: any) {
//       const msg =
//         err?.response?.data?.message ||
//         err?.response?.data?.error?.description ||
//         err?.response?.data?.errors?.[0]?.description ||
//         err?.message ||
//         'Không thể tạo nhãn mới.'
//       if (!err?._toastShown) {
//         toast.error(msg)
//       }
//       throw err
//     }
//   }

//   /**
//    * Thả vào vùng xoá thì chỉ mở hộp xác nhận, KHÔNG gọi onDragEnd của hook
//    * (hook sẽ coi vùng xoá là một cột không tồn tại).
//    */
//   const handleDragEnd = (result: DropResult) => {
//     setIsDragging(false)

//     if (result.destination?.droppableId === TASK_DELETE_ZONE_ID) {
//       const task = (board?.columns ?? [])
//         .flatMap((column) => column.tasks || [])
//         .find((t) => t.id === result.draggableId)

//       if (task) setTaskToDelete(task)
//       return
//     }

//     void onDragEnd(result)
//   }

//   const confirmDeleteTask = async () => {
//     if (!taskToDelete) return

//     try {
//       setDeleting(true)
//       await deleteTask(taskToDelete.id)
//       toast.success('Đã xoá công việc')
//       if (urlTaskId && urlTaskId.toLowerCase() === taskToDelete.id.toLowerCase()) {
//         pushedTaskParamRef.current = false
//         closeTaskModal()
//         removeTaskIdFromUrl(true)
//       }
//       setTaskToDelete(null)

//       if (board?.id) await loadBoard(board.id)
//     } catch (err: any) {
//       if (!err?._toastShown) {
//         toast.error(err?.response?.data?.message || 'Không thể xoá công việc.')
//       }
//     } finally {
//       setDeleting(false)
//     }
//   }

//   const modalColumns = React.useMemo(
//     () =>
//       (board?.columns ?? []).map((column) => ({
//         id: column.id,
//         name: column.name,
//         columnType: (column as any).columnType,
//       })),
//     [board?.columns],
//   )

//   const stableBoardColumns = React.useMemo(
//     () => board?.columns ?? [],
//     [board?.columns],
//   )

//   const modalTaskMembers = React.useMemo(
//     () =>
//       projectMembers
//         .map((member: any) => mapProjectMemberToAssigneeOption(member))
//         .filter((m): m is NonNullable<typeof m> => m !== null)
//         .map((m) => ({ ...m, email: m.email || '' })),
//     [projectMembers],
//   )

//   const modalMembers = React.useMemo(
//     () =>
//       projectMembers
//         .map((member: any) => mapProjectMemberToAssigneeOption(member))
//         .filter((m): m is NonNullable<typeof m> => m !== null),
//     [projectMembers],
//   )

//   const modalInitialAssigneeIds = React.useMemo(
//     () =>
//       selectedTask?.assignees?.map((a: any) => a.id) ??
//       (selectedTask as any)?.assigneeIds ??
//       [],
//     [selectedTask],
//   )

//   const handleTaskDetailChanged = useCallback(() => {
//     if (board?.id) {
//       void loadBoard(board.id, projectId, { silent: true })
//     }
//   }, [board?.id, loadBoard, projectId])

//   if (loading) {
//     const currentUserIdLower = authStorage.getCurrentUserId()?.toLowerCase() ?? ''
//   const currentProjectMember = React.useMemo(
//     () =>
//       projectMembers.find((m: any) =>
//         [m.id, m.userId, m.employeeId]
//           .filter(Boolean)
//           .some((id) => String(id).toLowerCase() === currentUserIdLower),
//       ),
//     [projectMembers, currentUserIdLower],
//   )
//   const isCurrentUserViewerOnly =
//     !authStorage.isAdmin() &&
//     !isProjectManagerOrAdmin &&
//     String(currentProjectMember?.projectRole ?? '').toLowerCase() === 'viewer'
//   const canCreateLabelInProject =
//     !isProjectReadOnly &&
//     !isCurrentUserViewerOnly &&
//     (authStorage.isAdmin() || authStorage.hasPermission('TASK.CREATE'))

//   return (
//       <div className="text-center py-5">
//         <CSpinner color="primary" />
//         <div className="text-muted small mt-2">Đang tải bảng Kanban dự án...</div>
//       </div>
//     )
//   }

//   if (error || !project) {
//     return <ToastAlert message={error || 'Không tìm thấy thông tin dự án.'} />
//   }

//   const currentUserIdLower = authStorage.getCurrentUserId()?.toLowerCase() ?? ''
//   const currentProjectMember = React.useMemo(
//     () =>
//       projectMembers.find((m: any) =>
//         [m.id, m.userId, m.employeeId]
//           .filter(Boolean)
//           .some((id) => String(id).toLowerCase() === currentUserIdLower),
//       ),
//     [projectMembers, currentUserIdLower],
//   )
//   const isCurrentUserViewerOnly =
//     !authStorage.isAdmin() &&
//     !isProjectManagerOrAdmin &&
//     String(currentProjectMember?.projectRole ?? '').toLowerCase() === 'viewer'
//   const canCreateLabelInProject =
//     !isProjectReadOnly &&
//     !isCurrentUserViewerOnly &&
//     (authStorage.isAdmin() || authStorage.hasPermission('TASK.CREATE'))

//   return (
//     <div className="pb-4">
//       {/* Banner chế độ chỉ-đọc khi dự án OnHold / Completed / Cancelled */}
//       {isProjectReadOnly && (
//         <div className="alert alert-secondary border-secondary shadow-sm d-flex align-items-center gap-3 p-3 mb-4 rounded-3">
//           <div className="bg-secondary text-white p-2 rounded-circle d-flex align-items-center justify-content-center">
//             <CIcon icon={cilWarning} size="lg" />
//           </div>
//           <div>
//             <div className="fw-bold text-dark mb-1">
//               Dự án đang ở chế độ chỉ đọc — Trạng thái: {readOnlyStatusLabel}
//             </div>
//             <div className="small text-secondary">
//               Mọi thao tác tạo, chỉnh sửa, nhập hàng loạt và kéo thả công việc đều đang bị khóa theo trạng thái dự án.
//               {projectStatusLower === 'onhold'
//                 ? ' Hãy tiếp tục (Resume) dự án để mở khóa thao tác công việc.'
//                 : ' Quản lý dự án hoặc Quản trị viên cần Mở lại (Reopen) dự án trước nếu cần chỉnh sửa.'}
//             </div>
//           </div>
//         </div>
//       )}

//       {/* Banner thông báo khi dự án ở giai đoạn Lên kế hoạch (Planning) */}
//       {isProjectPlanning && (
//         <div className="alert alert-info border-info shadow-sm d-flex align-items-center justify-content-between p-3 mb-4 rounded-3 flex-wrap gap-2">
//           <div className="d-flex align-items-center gap-3">
//             <div className="bg-info text-white p-2 rounded-circle d-flex align-items-center justify-content-center flex-shrink-0">
//               <CIcon icon={cilInfo} size="lg" />
//             </div>
//             <div>
//               <div className="fw-bold text-dark mb-1">
//                 Dự án đang ở giai đoạn Lên kế hoạch (Planning)
//               </div>
//               <div className="small text-secondary">
//                 {isProjectManagerOrAdmin
//                   ? 'Các thành viên hiện chỉ có thể chuẩn bị đầu việc ở cột Cần làm (Todo) và chưa thể kéo chuyển thực thi. Bấm "Kích hoạt dự án" ở góc trên để mở khóa triển khai và thông báo cho toàn đội.'
//                   : `Bạn có thể chuẩn bị danh sách công việc ở cột Cần làm (Todo). Thao tác kéo chuyển tiến độ sang các cột khác sẽ mở khi Quản lý dự án${project?.managerName ? ` (${project.managerName})` : ''} kích hoạt dự án.`}
//               </div>
//             </div>
//           </div>
//         </div>
//       )}

//       {/* Banner cảnh báo dự án quá hạn */}
//       {isProjectExpired && (
//         <div className="alert alert-warning border-warning shadow-sm d-flex align-items-center justify-content-between p-3 mb-4 rounded-3 flex-wrap gap-2">
//           <div className="d-flex align-items-center gap-3">
//             <div className="bg-warning text-dark p-2 rounded-circle d-flex align-items-center justify-content-center">
//               <CIcon icon={cilWarning} size="lg" />
//             </div>
//             <div>
//               <div className="fw-bold text-dark mb-1">
//                 Dự án đã quá hạn kết thúc ({daysOverdue} ngày trước - Hạn chót: {project.endDate ? new Date(project.endDate).toLocaleDateString('vi-VN') : ''})
//               </div>
//               <div className="small text-secondary">
//                 Dự án đã quá hạn kết thúc. Bạn vẫn có thể tạo hoặc nhập công việc (hạn chót ≤ ngày kết thúc dự án); nếu cần đặt hạn muộn hơn, Quản lý dự án vui lòng gia hạn dự án.
//               </div>
//             </div>
//           </div>
//           {canExtendProject && (
//             <CButton
//               color="warning"
//               className="fw-semibold text-dark shadow-sm text-nowrap ms-auto d-flex align-items-center gap-1"
//               onClick={() => {
//                 const tomorrow = new Date()
//                 tomorrow.setDate(tomorrow.getDate() + 7)
//                 setNewEndDate(tomorrow.toISOString().slice(0, 10))
//                 setExtendModalVisible(true)
//               }}
//             >
//               <CIcon icon={cilCalendar} /> Gia hạn dự án nhanh
//             </CButton>
//           )}
//         </div>
//       )}

//       {/* Top Header and Filter Toolbar */}
//       <KanbanHeader
//         project={project}
//         boards={boards}
//         activeBoardId={board?.id}
//         boardLoading={boardLoading}
//         search={search}
//         priority={priority}
//         onlyMyTasks={onlyMyTasks}
//         isProjectExpired={isProjectExpired}
//         isProjectReadOnly={isProjectReadOnly}
//         isProjectPlanning={isProjectPlanning}
//         canCreateBoard={canCreateBoard}
//         canActivateProject={canStartProject}
//         activatingProject={activatingProject}
//         hasActivationRequest={Boolean((project as any)?.hasActivationRequest || localActivationRequested)}
//         requestingActivation={requestingActivation}
//         viewers={viewers}
//         onSelectBoard={(boardId) => void loadBoard(boardId)}
//         onOpenCreateBoard={() => setCreateBoardVisible(true)}
//         onOpenCreateTask={() => openCreateTaskModal()}
//         onOpenAICreateTask={() => setAiCreateTaskVisible(true)}
//         onOpenImportTask={() => setImportTaskVisible(true)}
//         onOpenRiskForecast={() => setRiskForecastVisible(true)}
//         onQuickActivateProject={() => void handleQuickActivateProject()}
//         onRequestActivation={() => void handleRequestActivation()}
//         onSearchChange={setSearch}
//         onPriorityChange={setPriority}
//         onToggleOnlyMyTasks={() => setOnlyMyTasks((prev) => !prev)}
//       />

//       {/* Empty State when no board exists */}
//       {!board && (
//         <CCard className="border-0 shadow-sm bg-white p-5 text-center">
//           <CCardBody>
//             <h5 className="fw-bold text-dark">Dự án chưa có bảng Kanban</h5>
//             <p className="text-muted mb-4">
//               {isProjectManagerOrAdmin
//                 ? 'Tạo board đầu tiên để bắt đầu quản lý và kéo thả công việc của dự án này.'
//                 : 'Vui lòng liên hệ Quản lý dự án hoặc Quản trị viên để khởi tạo bảng Kanban.'}
//             </p>
//             {isProjectManagerOrAdmin && (
//               <CButton color="primary" onClick={() => setCreateBoardVisible(true)}>
//                 <CIcon icon={cilPlus} className="me-2" /> Tạo board đầu tiên
//               </CButton>
//             )}
//           </CCardBody>
//         </CCard>
//       )}

//       {/* Kanban Board */}
//       {board && (
//         <div className="overflow-x-auto pb-3 w-100">
//           <DragDropContext
//             onDragStart={() => setIsDragging(true)}
//             onDragEnd={handleDragEnd}
//           >
//             <div className="d-flex gap-3 align-items-start">
//               {[...board.columns]
//                 .sort((a, b) => a.position - b.position)
//                 .map((column, _colIndex, sortedColumns) => {
//                   const myMatchIds = [
//                     authStorage.getCurrentUserId(),
//                     ...projectMembers
//                       .filter((m: any) =>
//                         [m.id, m.userId, m.employeeId]
//                           .filter(Boolean)
//                           .some((id) => String(id).toLowerCase() === (authStorage.getCurrentUserId() ?? '').toLowerCase()),
//                       )
//                       .flatMap((m: any) => [m.id, m.userId, m.employeeId]),
//                   ].filter((id): id is string => Boolean(id))

//                   const tasks = (column.tasks || []).filter((task) =>
//                     matchesTaskFilter(task, search, priority, onlyMyTasks, myMatchIds),
//                   )

//                   const currentUserIdLower = authStorage.getCurrentUserId()?.toLowerCase() ?? ''
//   const currentProjectMember = React.useMemo(
//     () =>
//       projectMembers.find((m: any) =>
//         [m.id, m.userId, m.employeeId]
//           .filter(Boolean)
//           .some((id) => String(id).toLowerCase() === currentUserIdLower),
//       ),
//     [projectMembers, currentUserIdLower],
//   )
//   const isCurrentUserViewerOnly =
//     !authStorage.isAdmin() &&
//     !isProjectManagerOrAdmin &&
//     String(currentProjectMember?.projectRole ?? '').toLowerCase() === 'viewer'
//   const canCreateLabelInProject =
//     !isProjectReadOnly &&
//     !isCurrentUserViewerOnly &&
//     (authStorage.isAdmin() || authStorage.hasPermission('TASK.CREATE'))

//   return (
//                     <KanbanColumnView
//                       key={column.id}
//                       column={column}
//                       tasks={tasks}
//                       members={projectMembers}
//                       isProjectExpired={isProjectExpired}
//                       isProjectReadOnly={isProjectReadOnly}
//                       isProjectPlanning={isProjectPlanning}
//                       isProjectManagerOrAdmin={isProjectManagerOrAdmin}
//                       allColumns={sortedColumns.map((c) => ({ id: c.id, name: c.name }))}
//                       onQuickMove={(t, targetColId) => void quickMoveTask(t, targetColId)}
//                       onTaskClick={handleOpenTaskModal}
//                       onAddTask={(columnId) => openCreateTaskModal(columnId)}
//                     />
//                   )
//                 })}
//             </div>

//             {/* Vùng thả xoá: chỉ hiện với PM/Admin khi dự án cho phép ghi */}
//             <TaskDeleteZone visible={isDragging && !isProjectReadOnly && isProjectManagerOrAdmin} />
//           </DragDropContext>
//         </div>
//       )}

//       {/* Modals */}
//       <TaskDetailModal
//         visible={modalVisible}
//         taskId={selectedTask?.id ?? null}
//         projectId={projectId}
//         columns={modalColumns}
//         members={modalMembers}
//         initialAssigneeIds={modalInitialAssigneeIds}
//         isProjectReadOnly={isProjectReadOnly}
//         isProjectPlanning={isProjectPlanning}
//         onClose={handleCloseTaskModal}
//         onNavigateToKanban={handleCloseTaskModal}
//         onChanged={handleTaskDetailChanged}
//       />

//       <CreateTaskModal
//         visible={createTaskVisible}
//         columns={stableBoardColumns}
//         defaultColumnId={targetColumnId}
//         projectId={projectId}
//         boardId={board?.id || ''}
//         projectStartDate={project?.startDate}
//         projectEndDate={project?.endDate}
//         isProjectPlanning={isProjectPlanning}
//         members={modalTaskMembers}
//         labels={projectLabels}
//         isCurrentUserManager={isProjectManagerOrAdmin}
//         onCreateLabel={canCreateLabelInProject ? handleCreateLabel : undefined}
//         onClose={closeCreateTaskModal}
//         onSubmit={createTask}
//       />

//       <AIQuickCreateTaskModal
//         visible={aiCreateTaskVisible}
//         projectName={project?.name}
//         projectId={projectId}
//         boardId={board?.id || ''}
//         columns={stableBoardColumns}
//         projectStartDate={project?.startDate}
//         projectEndDate={project?.endDate}
//         isProjectPlanning={isProjectPlanning}
//         members={modalTaskMembers}
//         labels={projectLabels}
//         isCurrentUserManager={isProjectManagerOrAdmin}
//         onCreateLabel={canCreateLabelInProject ? handleCreateLabel : undefined}
//         onClose={() => setAiCreateTaskVisible(false)}
//         onSubmit={createTask}
//       />

//       <CreateBoardModal
//         visible={createBoardVisible}
//         onClose={() => setCreateBoardVisible(false)}
//         onSubmit={createBoard}
//       />

//       <ImportTaskModal
//         visible={importTaskVisible}
//         projectId={projectId || ''}
//         boardId={board?.id}
//         onClose={() => setImportTaskVisible(false)}
//         onSuccess={() => {
//           if (board?.id && projectId) {
//             void loadBoard(board.id, projectId)
//           }
//         }}
//       />

//       <ProjectRiskForecastModal
//         visible={riskForecastVisible}
//         projectId={projectId || ''}
//         onClose={() => setRiskForecastVisible(false)}
//       />

//       {/* Modal Gia hạn dự án nhanh */}
//       <CModal
//         visible={extendModalVisible}
//         onClose={() => !extending && setExtendModalVisible(false)}
//         alignment="center"
//       >
//         <CModalHeader>
//           <CModalTitle className="fw-bold text-dark">Gia hạn dự án nhanh</CModalTitle>
//         </CModalHeader>
//         <CModalBody>
//           <p className="text-secondary small mb-3">
//             Chọn ngày kết thúc mới cho dự án <strong>{project?.name}</strong> để mở khóa chức năng tạo mới và nhập công việc trên bảng Kanban.
//           </p>
//           <div className="mb-2">
//             <label className="form-label small fw-semibold text-dark">Ngày kết thúc mới</label>
//             <CFormInput
//               type="date"
//               value={newEndDate}
//               min={new Date().toISOString().slice(0, 10)}
//               onChange={(e) => setNewEndDate(e.target.value)}
//             />
//           </div>
//         </CModalBody>
//         <CModalFooter>
//           <CButton
//             color="secondary"
//             variant="outline"
//             disabled={extending}
//             onClick={() => setExtendModalVisible(false)}
//           >
//             Hủy
//           </CButton>
//           <CButton
//             color="primary"
//             disabled={extending}
//             onClick={() => void handleExtendProject()}
//           >
//             {extending ? <CSpinner size="sm" /> : 'Xác nhận gia hạn'}
//           </CButton>
//         </CModalFooter>
//       </CModal>

//       {/* Xác nhận xoá task */}
//       <CModal
//         visible={!!taskToDelete}
//         onClose={() => !deleting && setTaskToDelete(null)}
//         alignment="center"
//       >
//         <CModalHeader>
//           <CModalTitle>Xoá công việc</CModalTitle>
//         </CModalHeader>
//         <CModalBody>
//           Bạn chắc chắn muốn xoá công việc <strong>{taskToDelete?.title}</strong>? Công việc sẽ được
//           chuyển vào Thùng rác và có thể khôi phục nếu cần.
//         </CModalBody>
//         <CModalFooter>
//           <CButton
//             color="secondary"
//             variant="outline"
//             disabled={deleting}
//             onClick={() => setTaskToDelete(null)}
//           >
//             Huỷ
//           </CButton>
//           <CButton color="danger" disabled={deleting} onClick={() => void confirmDeleteTask()}>
//             {deleting ? <CSpinner size="sm" /> : 'Xoá'}
//           </CButton>
//         </CModalFooter>
//       </CModal>
//     </div>
//   )
// }

// export default KanbanBoard


import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { DragDropContext, type DropResult } from '@hello-pangea/dnd'
import { useProjectRealtime } from 'src/hooks/useProjectRealtime'
import axiosClient from 'src/api/axiosClient'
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
import { cilCalendar, cilInfo, cilPlus, cilWarning } from '@coreui/icons'
import toast from 'react-hot-toast'
import { authStorage } from 'src/services/authStorage'
import { useKanban, matchesTaskFilter } from './hooks/useKanban'
import { KanbanHeader } from './components/KanbanHeader'

import { CreateTaskModal, TaskLabelOption } from './components/CreateTaskModal'
import { CreateBoardModal } from './components/CreateBoardModal'
import { ImportTaskModal } from './components/ImportTaskModal'
import { ProjectRiskForecastModal } from './components/ProjectRiskForecastModal'
import { AIQuickCreateTaskModal } from './components/AIQuickCreateTaskModal'

import { KanbanColumnView } from './components/KanbanColumnView'

import { ProjectMemberResponse, projectService } from 'src/services/projectService'
import { normalizeProjectPriority } from 'src/utils/projectPriority'
import { mapProjectMemberToAssigneeOption } from 'src/utils/taskAssigneePermissions'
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
    onlyMyTasks,
    setSearch,
    setPriority,
    setOnlyMyTasks,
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
    quickMoveTask,
    createBoard,
    createTask,
  } = useKanban()

  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const urlTaskId = searchParams.get('taskId')?.trim() || null
  // Ghi nhận khi mở modal từ thao tác click trên Kanban (push history) để nút Đóng không để dư lịch sử
  const pushedTaskParamRef = useRef(false)
  const resolvingTaskIdRef = useRef<string | null>(null)
  const isClosingTaskModalRef = useRef(false)

  const [projectMembers, setProjectMembers] = useState<ProjectMemberResponse[]>([])
  const [projectLabels, setProjectLabels] = useState<TaskLabelOption[]>([])
  const [importTaskVisible, setImportTaskVisible] = useState(false)
  const [riskForecastVisible, setRiskForecastVisible] = useState(false)
  const [aiCreateTaskVisible, setAiCreateTaskVisible] = useState(false)
  const [activatingProject, setActivatingProject] = useState(false)
  const [requestingActivation, setRequestingActivation] = useState(false)
  const [localActivationRequested, setLocalActivationRequested] = useState(false)

  // --- Gia hạn dự án nhanh khi quá hạn ---
  const [extendModalVisible, setExtendModalVisible] = useState(false)
  const [newEndDate, setNewEndDate] = useState('')
  const [extending, setExtending] = useState(false)

  const projectStatusLower = String(project?.status ?? '').toLowerCase()
  const isProjectPlanning = projectStatusLower === 'planning'
  const isProjectReadOnly =
    projectStatusLower === 'onhold' ||
    projectStatusLower === 'completed' ||
    projectStatusLower === 'cancelled'

  const readOnlyStatusLabel =
    projectStatusLower === 'onhold'
      ? 'Tạm dừng'
      : projectStatusLower === 'completed'
        ? 'Đã hoàn thành'
        : projectStatusLower === 'cancelled'
          ? 'Đã hủy'
          : ''

  const isProjectExpired = Boolean(
    !isProjectReadOnly && project?.endDate && new Date(project.endDate).getTime() < Date.now()
  )

  const daysOverdue = isProjectExpired && project?.endDate
    ? Math.max(1, Math.ceil((Date.now() - new Date(project.endDate).getTime()) / (1000 * 60 * 60 * 24)))
    : 0

  // R6: Frontend không tự suy diễn quyền, chỉ bám đúng project.allowedActions từ Backend
  const allowedActionSet = React.useMemo(
    () => new Set((project?.allowedActions ?? []).map((a) => String(a).trim().toLowerCase())),
    [project?.allowedActions],
  )
  const canStartProject = allowedActionSet.has('start')
  const canCreateBoard = allowedActionSet.has('create_board')
  const isProjectManagerOrAdmin =
    canCreateBoard ||
    canStartProject ||
    allowedActionSet.has('settings') ||
    allowedActionSet.has('edit')
  const canExtendProject = !isProjectReadOnly && allowedActionSet.has('edit')

  // Xác định thành viên hiện tại và quyền tạo nhãn ở cấp component.
  // Hooks luôn được gọi ở top-level, không đặt trong effect/điều kiện/map.
  const currentUserIdLower = authStorage.getCurrentUserId()?.toLowerCase() ?? ''
  const currentProjectMember = React.useMemo(
    () =>
      projectMembers.find((m: any) =>
        [m.id, m.userId, m.employeeId]
          .filter(Boolean)
          .some((id) => String(id).toLowerCase() === currentUserIdLower),
      ),
    [projectMembers, currentUserIdLower],
  )
  const isCurrentUserViewerOnly =
    !authStorage.isAdmin() &&
    !isProjectManagerOrAdmin &&
    String(currentProjectMember?.projectRole ?? '').toLowerCase() === 'viewer'
  const canCreateLabelInProject =
    !isProjectReadOnly &&
    !isCurrentUserViewerOnly &&
    (authStorage.isAdmin() || authStorage.hasPermission('TASK.CREATE'))


  const handleQuickActivateProject = async () => {
    if (!projectId) return
    try {
      setActivatingProject(true)
      await projectService.start(projectId)
      toast.success('Đã kích hoạt dự án sang Đang hoạt động và gửi thông báo cho toàn bộ thành viên!')
      await silentSyncProjectBoard()
      if (board?.id) {
        await loadBoard(board.id, projectId)
      }
    } catch (err: any) {
      if (!err?._toastShown) {
        toast.error(
          err?.response?.data?.message ||
            err?.response?.data?.error?.description ||
            'Không thể kích hoạt dự án.',
        )
      }
    } finally {
      setActivatingProject(false)
    }
  }

  const handleRequestActivation = async () => {
    if (!projectId) return
    try {
      setRequestingActivation(true)
      await projectService.requestActivation(projectId)
      setLocalActivationRequested(true)
      toast.success('Đã gửi thông báo đề xuất kích hoạt dự án tới Quản lý dự án!')
      await silentSyncProjectBoard()
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error?.description ||
        'Không thể gửi thông báo tới Quản lý dự án.'
      if (err?.response?.status === 409) {
        setLocalActivationRequested(true)
      }
      toast.error(msg)
    } finally {
      setRequestingActivation(false)
    }
  }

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
        priority: normalizeProjectPriority(project.priority),
      })

      toast.success('Gia hạn dự án thành công!')
      setExtendModalVisible(false)
      if (board?.id) {
        await loadBoard(board.id, projectId)
      } else {
        window.location.reload()
      }
    } catch (err: any) {
      if (!err?._toastShown) {
        toast.error(err?.response?.data?.message || 'Không thể gia hạn dự án.')
      }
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

  const removeTaskIdFromUrl = useCallback(
    (replace = true) => {
      const next = new URLSearchParams(searchParams)
      if (!next.has('taskId')) return
      next.delete('taskId')
      setSearchParams(next, { replace })
    },
    [searchParams, setSearchParams],
  )

  const handleOpenTaskModal = useCallback(
    (task: KanbanTask) => {
      isClosingTaskModalRef.current = false
      openTaskModal(task)
      if (urlTaskId?.toLowerCase() !== task.id.toLowerCase()) {
        const next = new URLSearchParams(searchParams)
        next.set('taskId', task.id)
        pushedTaskParamRef.current = !urlTaskId
        setSearchParams(next, { replace: Boolean(urlTaskId) })
      }
    },
    [openTaskModal, searchParams, setSearchParams, urlTaskId],
  )

  const handleCloseTaskModal = useCallback(() => {
    isClosingTaskModalRef.current = true
    closeTaskModal()
    if (!urlTaskId) {
      pushedTaskParamRef.current = false
      isClosingTaskModalRef.current = false
      return
    }
    if (pushedTaskParamRef.current) {
      pushedTaskParamRef.current = false
      navigate(-1)
    } else {
      removeTaskIdFromUrl(true)
    }
  }, [closeTaskModal, navigate, removeTaskIdFromUrl, urlTaskId])

  // Đồng bộ URL ?taskId=... <-> TaskDetailModal (hỗ trợ deep-link trực tiếp & nút Back trình duyệt)
  useEffect(() => {
    if (loading || boardLoading || !project) return

    if (!urlTaskId) {
      resolvingTaskIdRef.current = null
      pushedTaskParamRef.current = false
      isClosingTaskModalRef.current = false
      if (modalVisible) {
        closeTaskModal()
      }
      return
    }

    // Nếu người dùng đang chủ động đóng modal, không tự động mở lại task khi urlTaskId chưa kịp xóa
    if (isClosingTaskModalRef.current) {
      return
    }

    if (modalVisible && selectedTask?.id?.toLowerCase() === urlTaskId.toLowerCase()) {
      return
    }

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(urlTaskId)) {
      pushedTaskParamRef.current = false
      removeTaskIdFromUrl(true)
      toast.error('Đường dẫn công việc không hợp lệ.')
      return
    }

    const foundInCurrentBoard = (board?.columns ?? [])
      .flatMap((col) => col.tasks || [])
      .find((t) => t.id.toLowerCase() === urlTaskId.toLowerCase())

    if (foundInCurrentBoard) {
      resolvingTaskIdRef.current = null
      openTaskModal(foundInCurrentBoard)
      return
    }

    if (resolvingTaskIdRef.current?.toLowerCase() === urlTaskId.toLowerCase()) {
      return
    }

    let cancelled = false
    resolvingTaskIdRef.current = urlTaskId

    const verifyAndOpenDeepLinkTask = async () => {
      try {
        const res = await axiosClient.get(`/api/v1/tasks/${urlTaskId}`, {
          skipAuthRedirect403: true,
        } as any)
        if (cancelled) return

        const detail = res.data?.data ?? res.data
        if (
          !detail?.id ||
          !projectId ||
          String(detail.projectId ?? '').toLowerCase() !== projectId.toLowerCase()
        ) {
          pushedTaskParamRef.current = false
          closeTaskModal()
          removeTaskIdFromUrl(true)
          toast.error('Công việc không thuộc dự án này hoặc không tồn tại.')
          return
        }

        if (detail.boardId && board?.id && detail.boardId !== board.id) {
          await loadBoard(detail.boardId, projectId, { silent: true })
        }

        if (cancelled) return
        openTaskModal({
          id: detail.id,
          title: detail.title,
          description: detail.description ?? '',
          priority: String(detail.priority ?? 'Low'),
          position: detail.position ?? 0,
          boardId: detail.boardId,
          columnId: detail.columnId,
          startDate: detail.startDate ?? null,
          dueDate: detail.dueDate ?? null,
          assignees: (detail.assigneeIds ?? []).map((id: string) => ({ id, fullName: '' })),
        } as KanbanTask)
      } catch {
        if (cancelled) return
        pushedTaskParamRef.current = false
        closeTaskModal()
        removeTaskIdFromUrl(true)
        toast.error('Công việc không tồn tại hoặc bạn không có quyền xem công việc này.')
      } finally {
        if (!cancelled && resolvingTaskIdRef.current?.toLowerCase() === urlTaskId.toLowerCase()) {
          resolvingTaskIdRef.current = null
        }
      }
    }

    void verifyAndOpenDeepLinkTask()

    return () => {
      cancelled = true
    }
  }, [
    board?.columns,
    board?.id,
    boardLoading,
    closeTaskModal,
    loadBoard,
    loading,
    modalVisible,
    openTaskModal,
    project,
    projectId,
    removeTaskIdFromUrl,
    selectedTask?.id,
    urlTaskId,
  ])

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
      toast.success('Đã tạo nhãn mới.')
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error?.description ||
        err?.response?.data?.errors?.[0]?.description ||
        err?.message ||
        'Không thể tạo nhãn mới.'
      if (!err?._toastShown) {
        toast.error(msg)
      }
      throw err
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
      if (urlTaskId && urlTaskId.toLowerCase() === taskToDelete.id.toLowerCase()) {
        pushedTaskParamRef.current = false
        closeTaskModal()
        removeTaskIdFromUrl(true)
      }
      setTaskToDelete(null)

      if (board?.id) await loadBoard(board.id)
    } catch (err: any) {
      if (!err?._toastShown) {
        toast.error(err?.response?.data?.message || 'Không thể xoá công việc.')
      }
    } finally {
      setDeleting(false)
    }
  }

  const modalColumns = React.useMemo(
    () =>
      (board?.columns ?? []).map((column) => ({
        id: column.id,
        name: column.name,
        columnType: (column as any).columnType,
      })),
    [board?.columns],
  )

  const stableBoardColumns = React.useMemo(
    () => board?.columns ?? [],
    [board?.columns],
  )

  const modalTaskMembers = React.useMemo(
    () =>
      projectMembers
        .map((member: any) => mapProjectMemberToAssigneeOption(member))
        .filter((m): m is NonNullable<typeof m> => m !== null)
        .map((m) => ({ ...m, email: m.email || '' })),
    [projectMembers],
  )

  const modalMembers = React.useMemo(
    () =>
      projectMembers
        .map((member: any) => mapProjectMemberToAssigneeOption(member))
        .filter((m): m is NonNullable<typeof m> => m !== null),
    [projectMembers],
  )

  const modalInitialAssigneeIds = React.useMemo(
    () =>
      selectedTask?.assignees?.map((a: any) => a.id) ??
      (selectedTask as any)?.assigneeIds ??
      [],
    [selectedTask],
  )

  const handleTaskDetailChanged = useCallback(() => {
    if (board?.id) {
      void loadBoard(board.id, projectId, { silent: true })
    }
  }, [board?.id, loadBoard, projectId])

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
                : ' Quản lý dự án hoặc Quản trị viên cần Mở lại (Reopen) dự án trước nếu cần chỉnh sửa.'}
            </div>
          </div>
        </div>
      )}

      {/* Banner thông báo khi dự án ở giai đoạn Lên kế hoạch (Planning) */}
      {isProjectPlanning && (
        <div className="alert alert-info border-info shadow-sm d-flex align-items-center justify-content-between p-3 mb-4 rounded-3 flex-wrap gap-2">
          <div className="d-flex align-items-center gap-3">
            <div className="bg-info text-white p-2 rounded-circle d-flex align-items-center justify-content-center flex-shrink-0">
              <CIcon icon={cilInfo} size="lg" />
            </div>
            <div>
              <div className="fw-bold text-dark mb-1">
                Dự án đang ở giai đoạn Lên kế hoạch
              </div>
              <div className="small text-secondary">
                {isProjectManagerOrAdmin
                  ? 'Các thành viên hiện chỉ có thể chuẩn bị đầu việc ở cột Cần làm và chưa thể kéo chuyển thực thi. Bấm "Kích hoạt dự án" ở góc trên để mở khóa triển khai và thông báo cho toàn đội.'
                  : `Bạn có thể chuẩn bị danh sách công việc ở cột Cần làm. Thao tác kéo chuyển tiến độ sang các cột khác sẽ mở khi Quản lý dự án${project?.managerName ? ` (${project.managerName})` : ''} kích hoạt dự án.`}
              </div>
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
        onlyMyTasks={onlyMyTasks}
        isProjectExpired={isProjectExpired}
        isProjectReadOnly={isProjectReadOnly}
        isProjectPlanning={isProjectPlanning}
        canCreateBoard={canCreateBoard}
        canActivateProject={canStartProject}
        activatingProject={activatingProject}
        hasActivationRequest={Boolean((project as any)?.hasActivationRequest || localActivationRequested)}
        requestingActivation={requestingActivation}
        viewers={viewers}
        onSelectBoard={(boardId) => void loadBoard(boardId)}
        onOpenCreateBoard={() => setCreateBoardVisible(true)}
        onOpenCreateTask={() => openCreateTaskModal()}
        onOpenAICreateTask={() => setAiCreateTaskVisible(true)}
        onOpenImportTask={() => setImportTaskVisible(true)}
        onOpenRiskForecast={() => setRiskForecastVisible(true)}
        onQuickActivateProject={() => void handleQuickActivateProject()}
        onRequestActivation={() => void handleRequestActivation()}
        onSearchChange={setSearch}
        onPriorityChange={setPriority}
        onToggleOnlyMyTasks={() => setOnlyMyTasks((prev) => !prev)}
      />

      {/* Empty State when no board exists */}
      {!board && (
        <CCard className="border-0 shadow-sm bg-white p-5 text-center">
          <CCardBody>
            <h5 className="fw-bold text-dark">Dự án chưa có bảng Kanban</h5>
            <p className="text-muted mb-4">
              {isProjectManagerOrAdmin
                ? 'Tạo board đầu tiên để bắt đầu quản lý và kéo thả công việc của dự án này.'
                : 'Vui lòng liên hệ Quản lý dự án hoặc Quản trị viên để khởi tạo bảng Kanban.'}
            </p>
            {isProjectManagerOrAdmin && (
              <CButton color="primary" onClick={() => setCreateBoardVisible(true)}>
                <CIcon icon={cilPlus} className="me-2" /> Tạo board đầu tiên
              </CButton>
            )}
          </CCardBody>
        </CCard>
      )}

      {/* Kanban Board */}
      {board && (
        <div className="overflow-x-auto pb-3 w-100">
          <DragDropContext
            onDragStart={() => setIsDragging(true)}
            onDragEnd={handleDragEnd}
          >
            <div className="d-flex gap-3 align-items-start">
              {[...board.columns]
                .sort((a, b) => a.position - b.position)
                .map((column, _colIndex, sortedColumns) => {
                  const myMatchIds = [
                    authStorage.getCurrentUserId(),
                    ...projectMembers
                      .filter((m: any) =>
                        [m.id, m.userId, m.employeeId]
                          .filter(Boolean)
                          .some((id) => String(id).toLowerCase() === (authStorage.getCurrentUserId() ?? '').toLowerCase()),
                      )
                      .flatMap((m: any) => [m.id, m.userId, m.employeeId]),
                  ].filter((id): id is string => Boolean(id))

                  const tasks = (column.tasks || []).filter((task) =>
                    matchesTaskFilter(task, search, priority, onlyMyTasks, myMatchIds),
                  )

                  return (
                    <KanbanColumnView
                      key={column.id}
                      column={column}
                      tasks={tasks}
                      members={projectMembers}
                      isProjectExpired={isProjectExpired}
                      isProjectReadOnly={isProjectReadOnly}
                      isProjectPlanning={isProjectPlanning}
                      isProjectManagerOrAdmin={isProjectManagerOrAdmin}
                      isCurrentUserViewerOnly={isCurrentUserViewerOnly}
                      currentUserMatchIds={myMatchIds}
                      allColumns={sortedColumns.map((c) => ({ id: c.id, name: c.name }))}
                      onQuickMove={(t, targetColId) => void quickMoveTask(t, targetColId)}
                      onTaskClick={handleOpenTaskModal}
                      onAddTask={(columnId) => openCreateTaskModal(columnId)}
                    />
                  )
                })}
            </div>

            {/* Vùng thả xoá: chỉ hiện với PM/Admin khi dự án cho phép ghi */}
            <TaskDeleteZone visible={isDragging && !isProjectReadOnly && isProjectManagerOrAdmin} />
          </DragDropContext>
        </div>
      )}

      {/* Modals */}
      <TaskDetailModal
        visible={modalVisible}
        taskId={selectedTask?.id ?? null}
        projectId={projectId}
        columns={modalColumns}
        members={modalMembers}
        initialAssigneeIds={modalInitialAssigneeIds}
        isProjectReadOnly={isProjectReadOnly}
        isProjectPlanning={isProjectPlanning}
        onClose={handleCloseTaskModal}
        onNavigateToKanban={handleCloseTaskModal}
        onChanged={handleTaskDetailChanged}
      />

      <CreateTaskModal
        visible={createTaskVisible}
        columns={stableBoardColumns}
        defaultColumnId={targetColumnId}
        projectId={projectId}
        boardId={board?.id || ''}
        projectStartDate={project?.startDate}
        projectEndDate={project?.endDate}
        isProjectPlanning={isProjectPlanning}
        members={modalTaskMembers}
        labels={projectLabels}
        isCurrentUserManager={isProjectManagerOrAdmin}
        onCreateLabel={canCreateLabelInProject ? handleCreateLabel : undefined}
        onClose={closeCreateTaskModal}
        onSubmit={createTask}
      />

      <AIQuickCreateTaskModal
        visible={aiCreateTaskVisible}
        projectName={project?.name}
        projectId={projectId}
        boardId={board?.id || ''}
        columns={stableBoardColumns}
        projectStartDate={project?.startDate}
        projectEndDate={project?.endDate}
        isProjectPlanning={isProjectPlanning}
        members={modalTaskMembers}
        labels={projectLabels}
        isCurrentUserManager={isProjectManagerOrAdmin}
        onCreateLabel={canCreateLabelInProject ? handleCreateLabel : undefined}
        onClose={() => setAiCreateTaskVisible(false)}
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
        boardId={board?.id}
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
          Bạn chắc chắn muốn xoá công việc <strong>{taskToDelete?.title}</strong>? Công việc sẽ được
          chuyển vào Thùng rác và có thể khôi phục nếu cần.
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