import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  CBadge,
  CButton,
  CCard,
  CCardBody,
  CFormInput,
  CFormLabel,
  CFormSelect,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilCommentSquare, cilPaperclip } from '@coreui/icons'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'

import { projectService } from 'src/services/projectService'
import taskService from 'src/services/taskService'
import type { ProjectSummary } from 'src/types/ProjectType/project'
import type { KanbanColumn, KanbanBoardSummary } from 'src/types/KanbanType/kanban'
import type { CreateTaskRequest, TaskListItem } from 'src/types/task'
import { CreateTaskModal, type TaskLabelOption, type TaskMemberOption } from '../kanban/components/CreateTaskModal'
import { employeeService } from 'src/services/employeeService'
import { authStorage } from 'src/services/authStorage'
import labelService from 'src/services/labelService'
import toast from 'react-hot-toast'
import { confirmToast } from 'src/utils/confirmToast'
import { mapProjectMemberToAssigneeOption } from 'src/utils/taskAssigneePermissions'
import { isDueDateOverdue } from 'src/utils/dateOverdue'
import AppPagination from 'src/components/common/AppPagination'

interface TaskListPageProps {
  projectId?: string
}

type EditableTask = TaskListItem

const dateOnly = (value?: string | null) => value?.slice(0, 10) ?? ''

const formatStatusBadge = (status: string | number) => {
  const normalized = String(status ?? '').toLowerCase()
  switch (normalized) {
    case 'todo':
    case '1':
      return { label: 'Cần làm', color: 'secondary' }
    case 'inprogress':
    case '2':
      return { label: 'Đang thực hiện', color: 'info' }
    case 'review':
    case '3':
      return { label: 'Chờ duyệt', color: 'warning' }
    case 'done':
    case '4':
      return { label: 'Hoàn thành', color: 'success' }
    case 'cancelled':
      return { label: 'Đã hủy', color: 'dark' }
    default:
      return { label: String(status || '-'), color: 'secondary' }
  }
}

const formatPriorityBadge = (priority: string | number) => {
  const normalized = String(priority ?? '').toLowerCase()
  switch (normalized) {
    case 'high':
    case '3':
      return { label: 'Cao', color: 'danger' }
    case 'medium':
    case '2':
      return { label: 'Trung bình', color: 'warning' }
    case 'low':
    case '1':
      return { label: 'Thấp', color: 'secondary' }
    default:
      return { label: String(priority || '-'), color: 'secondary' }
  }
}

const TaskListPage: React.FC<TaskListPageProps> = ({ projectId: projectIdProp }) => {
  const navigate = useNavigate()
  const { projectId: routeProjectId } = useParams<{ projectId: string }>()
  const [searchParams] = useSearchParams()
  const projectId = projectIdProp ?? routeProjectId
  const isProjectPage = Boolean(projectId)
  const initialStatusFromUrl = searchParams.get('status') ?? ''
  const initialMineFromUrl = searchParams.get('mine') === '1'

  const [tasks, setTasks] = useState<EditableTask[]>([])
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false)
  const hasLoadedOnceRef = useRef(false)
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [boards, setBoards] = useState<KanbanBoardSummary[]>([])
  const [columns, setColumns] = useState<KanbanColumn[]>([])
  const [members, setMembers] = useState<TaskMemberOption[]>([])
  const [modalMembers, setModalMembers] = useState<TaskMemberOption[]>([])
  const [labels, setLabels] = useState<TaskLabelOption[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState(projectId ?? '')
  const [selectedBoardId, setSelectedBoardId] = useState('')
  const [selectedColumnId, setSelectedColumnId] = useState('')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [status, setStatus] = useState(initialStatusFromUrl)
  const [filterProjectId, setFilterProjectId] = useState('')
  const [assigneeId, setAssigneeId] = useState(
    initialMineFromUrl ? authStorage.getCurrentUserId() ?? '' : '',
  )
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(12)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [saving, setSaving] = useState(false)

  // Đồng bộ khi điều hướng từ thẻ KPI trên Dashboard (?status=...&mine=1)
  useEffect(() => {
    const urlStatus = searchParams.get('status')
    const urlMine = searchParams.get('mine') === '1'
    if (urlStatus !== null) {
      setStatus(urlStatus)
      setPage(1)
    }
    if (urlMine) {
      const uid = authStorage.getCurrentUserId()
      if (uid) {
        setAssigneeId(uid)
        setPage(1)
      }
    }
  }, [searchParams])

  // Khi chuyển dự án phải reset page về 1 và đồng bộ projectId đang chọn
  useEffect(() => {
    setPage(1)
    setSelectedProjectId(projectId ?? '')
  }, [projectId])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim())
    }, 250)
    return () => window.clearTimeout(timer)
  }, [search])

  const loadTasks = useCallback(async () => {
    try {
      setLoading(true)
      const effectiveProjectId = projectId || filterProjectId || undefined
      const data = await taskService.getAllTasks({
        page,
        pageSize,
        search: debouncedSearch || undefined,
        status: status || undefined,
        projectId: effectiveProjectId,
        assigneeId: assigneeId || undefined,
      })
      setTasks(data.items ?? [])
      setTotalPages(data.totalPages ?? 1)
      setTotalCount(data.totalCount ?? 0)
      hasLoadedOnceRef.current = true
      setHasLoadedOnce(true)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Không thể tải danh sách công việc.')
      if (!hasLoadedOnceRef.current) {
        setTasks([])
        setTotalPages(1)
        setTotalCount(0)
      }
    } finally {
      setLoading(false)
    }
  }, [assigneeId, debouncedSearch, filterProjectId, page, pageSize, projectId, status])

  const loadBoards = useCallback(async (currentProjectId: string) => {
    if (!currentProjectId) {
      setBoards([])
      setColumns([])
      setSelectedBoardId('')
      setSelectedColumnId('')
      return
    }

    try {
      const result = await projectService.getBoards(currentProjectId)
      setBoards(result)
      const board = result[0]
      setSelectedBoardId(board?.id ?? '')
      if (board) {
        const detail = await projectService.getBoard(currentProjectId, board.id)
        setColumns(detail.columns ?? [])
        setSelectedColumnId(detail.columns?.[0]?.id ?? '')
      } else {
        setColumns([])
        setSelectedColumnId('')
      }
    } catch {
      setBoards([])
      setColumns([])
      setSelectedBoardId('')
      setSelectedColumnId('')
    }
  }, [])

  useEffect(() => {
    void loadTasks()
  }, [loadTasks])

  useEffect(() => {
    const loadInitialData = async () => {
      try {
        if (isProjectPage && projectId) {
          const [projectMembers, projectInfo] = await Promise.all([
            projectService.getProjectMembers(projectId).catch(() => []),
            projectService.getProjectById(projectId).catch(() => null),
          ])
          if (projectInfo) {
            setProjects([projectInfo as unknown as ProjectSummary])
          }
          const mappedMembers = projectMembers
            .map((member: any) => mapProjectMemberToAssigneeOption(member))
            .filter((m): m is NonNullable<typeof m> => m !== null)
            .map((m) => ({ ...m, email: m.email || '' }))
          setMembers(mappedMembers)
          setModalMembers(mappedMembers)
          await loadBoards(projectId)
        } else {
          const [projectResult, employeeResult] = await Promise.all([
            projectService.getProjects({ page: 1, pageSize: 100 }),
            employeeService
              .getEmployees(undefined, { skipAuthRedirect403: true })
              .catch(() => []),
          ])
          setProjects(projectResult.items)
          setMembers(
            employeeResult
              .filter((employee) => employee.isActive)
              .map((employee) => ({
                id: employee.id,
                name: employee.fullName,
                email: employee.email,
              })),
          )
        }
      } catch {
        setProjects([])
        setMembers([])
      }
    }
    void loadInitialData()
  }, [isProjectPage, loadBoards, projectId])

  useEffect(() => {
    const currentProjectId = projectId ?? selectedProjectId
    if (!currentProjectId) {
      setLabels([])
      return
    }

    labelService
      .getProjectLabels(currentProjectId)
      .then((result) =>
        setLabels(
          result.map((label) => ({
            id: label.id,
            name: label.name,
            color: label.color || '#0d6efd',
          })),
        ),
      )
      .catch(() => setLabels([]))
  }, [projectId, selectedProjectId])

  useEffect(() => {
    if (isProjectPage) return
    if (!selectedProjectId) {
      setBoards([])
      setColumns([])
      setSelectedBoardId('')
      setSelectedColumnId('')
      setModalMembers([])
      return
    }
    void loadBoards(selectedProjectId)
    projectService
      .getProjectMembers(selectedProjectId)
      .then((projectMembers) => {
        setModalMembers(
          projectMembers
            .map((member: any) => mapProjectMemberToAssigneeOption(member))
            .filter((m): m is NonNullable<typeof m> => m !== null)
            .map((m) => ({ ...m, email: m.email || '' })),
        )
      })
      .catch(() => setModalMembers([]))
  }, [isProjectPage, loadBoards, selectedProjectId])

  const editableProjects = projects.filter((p) => {
    const st = String(p.status ?? '').toLowerCase()
    return st !== 'onhold' && st !== 'completed' && st !== 'cancelled' && st !== '3' && st !== '4' && st !== '5'
  })

  const openCreate = () => {
    const initialPid =
      projectId ||
      filterProjectId ||
      selectedProjectId ||
      editableProjects[0]?.id ||
      projects[0]?.id ||
      ''
    setSelectedProjectId(initialPid)
    setShowCreate(true)
  }

  const createLabel = async (name: string, color: string) => {
    const currentProjectId = projectId ?? selectedProjectId
    if (!currentProjectId) return

    try {
      await labelService.createLabel(currentProjectId, { name, color })
      const result = await labelService.getProjectLabels(currentProjectId)
      setLabels(
        result.map((label) => ({
          id: label.id,
          name: label.name,
          color: label.color || '#0d6efd',
        })),
      )
      toast.success('Tạo nhãn thành công.')
    } catch (err: any) {
      if (!err?._toastShown) {
        toast.error(err?.response?.data?.message || 'Không thể tạo nhãn.')
      }
      throw err
    }
  }

  const handleCreate = async (request: CreateTaskRequest) => {
    try {
      setSaving(true)
      await projectService.createTask(request)
      setShowCreate(false)
      toast.success('Tạo công việc thành công.')
      await loadTasks()
    } catch (err: any) {
      if (!err?._toastShown) {
        toast.error(err?.response?.data?.message || 'Không thể tạo công việc.')
      }
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (task: EditableTask) => {
    const confirmed = await confirmToast({
      title: 'Chuyển công việc vào Thùng rác?',
      description: `Công việc "${task.title}" sẽ được chuyển vào Thùng rác và có thể khôi phục lại sau.`,
      confirmText: 'Chuyển vào Thùng rác',
      cancelText: 'Hủy',
      variant: 'danger',
    })
    if (!confirmed) return
    try {
      setSaving(true)
      await taskService.deleteTask(task.id)
      toast.success('Đã chuyển công việc vào Thùng rác.')
      await loadTasks()
    } catch (err: any) {
      if (!err?._toastShown) {
        toast.error(err?.response?.data?.message || 'Không thể xóa công việc.')
      }
    } finally {
      setSaving(false)
    }
  }

  const activeProjectId = projectId ?? selectedProjectId
  const selectedProjectObj = projects.find((p) => p.id === activeProjectId)
  const selectedProjectStatus = String(selectedProjectObj?.status ?? '').toLowerCase()
  const isSelectedProjectPlanning = selectedProjectStatus === 'planning' || selectedProjectStatus === '1'
  const currentUserIdLower = authStorage.getCurrentUserId()?.toLowerCase() ?? ''
  const modalSelfMember = modalMembers.find((m) =>
    [m.id, m.userId, m.employeeId]
      .filter(Boolean)
      .some((id) => String(id).toLowerCase() === currentUserIdLower),
  )
  const isModalProjectManager =
    authStorage.isAdmin() ||
    Boolean(modalSelfMember?.isProjectManager) ||
    Boolean(modalSelfMember?.isDepartmentManager) ||
    (Boolean(currentUserIdLower) &&
      Boolean(selectedProjectObj?.managerId) &&
      String(selectedProjectObj!.managerId).toLowerCase() === currentUserIdLower)
  const isModalViewerOnly =
    !isModalProjectManager &&
    String(modalSelfMember?.projectRole ?? '').toLowerCase() === 'viewer'
  const canCreateLabelInTaskModal =
    !isModalViewerOnly && (authStorage.isAdmin() || authStorage.hasPermission('TASK.CREATE'))

  const canCreateTaskPermission =
    authStorage.isAdmin() || authStorage.hasPermission('TASK.CREATE')
  const canDeleteTaskPermission =
    authStorage.isAdmin() || authStorage.hasPermission('TASK.DELETE')
  const pageTitle = isProjectPage ? 'Công việc của dự án' : 'Tất cả công việc'

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3 gap-3 flex-wrap">
        <div>
          <h4 className="mb-1">{pageTitle}</h4>
          <div className="text-body-secondary">Quản lý, cập nhật và theo dõi công việc.</div>
        </div>
        {canCreateTaskPermission && (isProjectPage || editableProjects.length > 0 || projects.length > 0) && (
          <CButton color="primary" onClick={openCreate} disabled={saving}>
            + Tạo công việc
          </CButton>
        )}
      </div>

      <CCard className="mb-3">
        <CCardBody className="row g-3">
          <div className={isProjectPage ? 'col-md-5' : 'col-md-3'}>
            <CFormLabel>Tìm kiếm</CFormLabel>
            <CFormInput
              value={search}
              placeholder="Tiêu đề hoặc mô tả..."
              onChange={(event) => {
                setPage(1)
                setSearch(event.target.value)
              }}
            />
          </div>
          <div className={isProjectPage ? 'col-md-3' : 'col-md-2'}>
            <CFormLabel>Trạng thái</CFormLabel>
            <CFormSelect
              value={status}
              onChange={(event) => {
                setPage(1)
                setStatus(event.target.value)
              }}
            >
              <option value="">Tất cả</option>
              <option value="Todo">Cần làm</option>
              <option value="InProgress">Đang thực hiện</option>
              <option value="Review">Chờ duyệt</option>
              <option value="Done">Hoàn thành</option>
              <option value="Overdue">Quá hạn</option>
            </CFormSelect>
          </div>
          {!isProjectPage && (
            <div className="col-md-3">
              <CFormLabel>Lọc theo dự án</CFormLabel>
              <CFormSelect
                value={filterProjectId}
                onChange={(event) => {
                  setPage(1)
                  setFilterProjectId(event.target.value)
                }}
              >
                <option value="">Tất cả dự án</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </CFormSelect>
            </div>
          )}
          <div className="col-md-4">
            <CFormLabel>Lọc theo người thực hiện</CFormLabel>
            <CFormSelect
              value={assigneeId}
              onChange={(event) => {
                setPage(1)
                setAssigneeId(event.target.value)
              }}
            >
              <option value="">Tất cả người thực hiện</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </CFormSelect>
          </div>
        </CCardBody>
      </CCard>

      <CCard>
        <CCardBody>
          {loading && !hasLoadedOnce ? (
            <div className="text-center py-5">
              <CSpinner />
            </div>
          ) : tasks.length === 0 ? (
            <div className="text-center text-body-secondary py-5">Chưa có công việc.</div>
          ) : (
            <div style={{ opacity: loading ? 0.6 : 1, transition: 'opacity 150ms ease' }}>
            <CTable responsive hover align="middle">
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>Tiêu đề</CTableHeaderCell>
                  <CTableHeaderCell>Người thực hiện</CTableHeaderCell>
                  <CTableHeaderCell>Nhãn</CTableHeaderCell>
                  <CTableHeaderCell>Trạng thái</CTableHeaderCell>
                  <CTableHeaderCell>Ưu tiên</CTableHeaderCell>
                  <CTableHeaderCell>Tiến độ & Đính kèm</CTableHeaderCell>
                  <CTableHeaderCell>Hạn</CTableHeaderCell>
                  <CTableHeaderCell className="text-end">Thao tác</CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {tasks.map((task) => {
                  const statusBadge = formatStatusBadge(task.status)
                  const priorityBadge = formatPriorityBadge(task.priority)
                  const taskAssignees = task.assignees ?? []
                  const taskLabels = task.labels ?? []
                  const statusNormalized = String(task.status ?? '').toLowerCase()
                  const isDoneTask = statusNormalized === 'done' || statusNormalized === '4'
                  const isTaskOverdue = isDueDateOverdue(task.dueDate, isDoneTask)

                  return (
                    <CTableRow key={task.id}>
                      <CTableDataCell style={{ minWidth: 220 }}>
                        <div className="fw-semibold">{task.title}</div>
                        <div className="small text-body-secondary text-truncate" style={{ maxWidth: 320 }}>
                          {task.description || 'Không có mô tả'}
                        </div>
                      </CTableDataCell>

                      <CTableDataCell>
                        {taskAssignees.length > 0 ? (
                          <div className="d-flex flex-wrap gap-1">
                            {taskAssignees.map((assignee) => (
                              <CBadge
                                key={assignee.id}
                                color="light"
                                className="text-dark border fw-normal d-inline-flex align-items-center gap-1"
                              >
                                <span>{assignee.fullName || assignee.username || 'Thành viên'}</span>
                                {(assignee as any).isFormerMember && (
                                  <span
                                    className="badge bg-secondary text-white fw-normal"
                                    style={{ fontSize: '9px' }}
                                  >
                                    Đã rời dự án
                                  </span>
                                )}
                              </CBadge>
                            ))}
                          </div>
                        ) : (
                          <span className="small text-body-secondary">Chưa phân công</span>
                        )}
                      </CTableDataCell>

                      <CTableDataCell>
                        {taskLabels.length > 0 ? (
                          <div className="d-flex flex-wrap gap-1">
                            {taskLabels.map((lbl) => {
                              const hex = lbl.color && /^#[0-9a-fA-F]{3,8}$/.test(lbl.color.trim())
                                ? lbl.color.trim()
                                : '#0d6efd'
                              return (
                                <span
                                  key={lbl.id}
                                  className="d-inline-flex align-items-center gap-1 rounded-pill px-2 py-0 fw-semibold"
                                  style={{
                                    fontSize: '11px',
                                    lineHeight: '20px',
                                    color: hex,
                                    backgroundColor: `${hex}18`,
                                    border: `1px solid ${hex}44`,
                                  }}
                                >
                                  <span
                                    className="rounded-circle flex-shrink-0"
                                    style={{ width: 6, height: 6, backgroundColor: hex }}
                                  />
                                  <span>{lbl.name}</span>
                                </span>
                              )
                            })}
                          </div>
                        ) : (
                          <span className="small text-body-secondary">-</span>
                        )}
                      </CTableDataCell>

                      <CTableDataCell>
                        <CBadge color={statusBadge.color}>{statusBadge.label}</CBadge>
                      </CTableDataCell>

                      <CTableDataCell>
                        <CBadge color={priorityBadge.color} shape="rounded-pill">
                          {priorityBadge.label}
                        </CBadge>
                      </CTableDataCell>

                      <CTableDataCell>
                        <div className="fw-semibold small">{task.progress ?? 0}%</div>
                        <div className="d-flex align-items-center gap-2 small text-body-secondary mt-1 text-nowrap">
                          <span className="d-inline-flex align-items-center gap-1" title="Số bình luận">
                            <CIcon icon={cilCommentSquare} size="sm" />
                            {task.commentCount ?? 0} bình luận
                          </span>
                          <span className="d-inline-flex align-items-center gap-1" title="Số tệp đính kèm">
                            <CIcon icon={cilPaperclip} size="sm" />
                            {task.attachmentCount ?? 0} tệp
                          </span>
                        </div>
                      </CTableDataCell>

                      <CTableDataCell className="text-nowrap">
                        {task.dueDate ? (
                          <div className="d-flex align-items-center gap-1">
                            <span className={isTaskOverdue ? 'text-danger fw-bold' : ''}>
                              {dateOnly(task.dueDate)}
                            </span>
                            {isTaskOverdue && (
                              <CBadge
                                color="danger"
                                className="ms-1 px-1 py-0"
                                style={{ fontSize: '10px' }}
                              >
                                Quá hạn {task.daysOverdue ? `${task.daysOverdue} ngày` : ''}
                              </CBadge>
                            )}
                          </div>
                        ) : (
                          '-'
                        )}
                      </CTableDataCell>

                      <CTableDataCell className="text-end text-nowrap">
                        <CButton
                          size="sm"
                          color="info"
                          variant="outline"
                          className="me-2"
                          onClick={() => navigate(`/tasks/${task.id}`)}
                        >
                          Chi tiết
                        </CButton>
                        {canDeleteTaskPermission && !isDoneTask && (
                          <CButton
                            size="sm"
                            color="danger"
                            variant="outline"
                            onClick={() => void handleDelete(task)}
                            disabled={saving}
                          >
                            Xóa
                          </CButton>
                        )}
                      </CTableDataCell>
                    </CTableRow>
                  )
                })}
              </CTableBody>
            </CTable>
            </div>
          )}

          {hasLoadedOnce && tasks.length > 0 && (
            <AppPagination
              page={page}
              pageSize={pageSize}
              totalCount={totalCount}
              totalPages={totalPages}
              unitLabel="công việc"
              pageSizeOptions={[10, 12, 20, 50]}
              loading={loading}
              className="px-0 pb-0 mt-2"
              onPageChange={setPage}
              onPageSizeChange={(nextSize) => {
                setPageSize(nextSize)
                setPage(1)
              }}
            />
          )}
        </CCardBody>
      </CCard>

      {canCreateTaskPermission && (
        <CreateTaskModal
          visible={showCreate}
          columns={columns}
          projectId={activeProjectId}
          boardId={selectedBoardId}
          defaultColumnId={selectedColumnId}
          projectStartDate={selectedProjectObj?.startDate}
          projectEndDate={selectedProjectObj?.endDate}
          isProjectPlanning={isSelectedProjectPlanning}
          members={modalMembers}
          labels={labels}
          isCurrentUserManager={isModalProjectManager}
          allowProjectSwitch={!isProjectPage}
          projects={editableProjects.map((p) => ({ id: p.id, name: p.name }))}
          boards={boards.map((b) => ({ id: b.id, name: b.name }))}
          onProjectChange={(nextPid) => setSelectedProjectId(nextPid)}
          onBoardChange={async (nextBoardId) => {
            setSelectedBoardId(nextBoardId)
            if (!nextBoardId || !activeProjectId) {
              setColumns([])
              setSelectedColumnId('')
              return
            }
            const detail = await projectService.getBoard(activeProjectId, nextBoardId)
            setColumns(detail.columns ?? [])
            setSelectedColumnId(detail.columns?.[0]?.id ?? '')
          }}
          onCreateLabel={canCreateLabelInTaskModal ? createLabel : undefined}
          onClose={() => setShowCreate(false)}
          onSubmit={(request) => void handleCreate(request)}
        />
      )}
    </div>
  )
}

export default TaskListPage
