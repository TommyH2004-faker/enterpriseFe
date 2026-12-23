import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { CCard, CCardBody, CSpinner } from '@coreui/react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import AppPagination from 'src/components/common/AppPagination'
import ToastAlert from 'src/components/ToastAlert'
import { useProjectsListRealtime } from 'src/hooks/useProjectRealtime'
import { departmentService } from 'src/services/departmentService'
import { employeeService } from 'src/services/employeeService'
import { projectService } from 'src/services/projectService'
import { DepartmentResponse } from 'src/types/Department'
import { EmployeeResponse } from 'src/types/Employee'
import { ProjectFilter, ProjectOption, ProjectSummary } from 'src/types/ProjectType/project'
import {
  enrichDepartmentsWithManagers,
  isEligibleManagerPosition,
} from 'src/utils/departmentManagerHelper'
import { authStorage } from 'src/services/authStorage'
import ProjectCreateDrawer from './components/ProjectCreateDrawer'
import ProjectDeleteModal from './components/ProjectDeleteModal'
import ProjectEmptyState from './components/ProjectEmptyState'
import ProjectFiltersComponent from './components/ProjectFilters'
import ProjectGrid from './components/ProjectGrid'
import ProjectList from './components/ProjectList'
import ProjectStatusModal, {
  ForceCompletePromptState,
} from './components/ProjectStatusModal'
import ProjectToolbar from './components/ProjectToolbar'
import { useProjectActions } from './hooks/useProjectActions'
import { buildSuggestedProjectCode, useProjectForm } from './hooks/useProjectForm'
import { useProjectPermissions } from './hooks/useProjectPermissions'
import { useProjects } from './hooks/useProjects'

const DEFAULT_FILTERS: ProjectFilter = {
  page: 1,
  pageSize: 12,
  search: '',
  status: '',
  departmentId: '',
  managerId: '',
  sortBy: 'CreatedAt',
  sortDirection: 'desc',
}

const Projects: React.FC = () => {
  const navigate = useNavigate()

  const [filters, setFilters] = useState<ProjectFilter>(DEFAULT_FILTERS)
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [showCreate, setShowCreate] = useState(false)
  const [deletingProject, setDeletingProject] = useState<ProjectSummary | null>(null)
  const [statusProject, setStatusProject] = useState<ProjectSummary | null>(null)
  const [forceCompletePrompt, setForceCompletePrompt] =
    useState<ForceCompletePromptState | null>(null)
  const [formLoading, setFormLoading] = useState(false)

  const { data, loading, error, refetch, silentRefetch } = useProjects(filters)

  useProjectsListRealtime(() => {
    void silentRefetch()
  })

  const createForm = useProjectForm()

  const actions = useProjectActions()
  const permissions = useProjectPermissions()
  const [projectMembers, setProjectMembers] = useState<EmployeeResponse[]>([])
  const [rawDepartments, setRawDepartments] = useState<DepartmentResponse[]>([])
  const [departments, setDepartments] = useState<ProjectOption[]>([])
  const [employees, setEmployees] = useState<EmployeeResponse[]>([])

  const isSystemAdmin = authStorage.isAdmin()
  const currentUserId = authStorage.getCurrentUserId()

  const isCurrentUserDepartmentLeader = useMemo(() => {
    if (!currentUserId) return false
    const uid = currentUserId.toLowerCase()
    return (
      rawDepartments.some((dept) => dept.managerUserId?.toLowerCase() === uid) ||
      employees.some((emp) => {
        if (emp.userId?.toLowerCase() !== uid) return false
        const combined = `${emp.positionCode ?? ''} ${emp.positionName ?? ''}`.toLowerCase()
        return (
          isEligibleManagerPosition(emp.positionCode, emp.positionName) ||
          combined.includes('phó phòng') ||
          combined.includes('deputy')
        )
      })
    )
  }, [currentUserId, employees, rawDepartments])

  const canCreateProject =
    isSystemAdmin ||
    authStorage.hasPermission('PROJECT.CREATE') ||
    isCurrentUserDepartmentLeader

  const loadOptions = useCallback(async () => {
    try {
      const employeeResult = await employeeService
        .getEmployees(undefined, { skipAuthRedirect403: true })
        .catch(() => [] as EmployeeResponse[])

      const uid = currentUserId?.toLowerCase() ?? ''
      const looksLikeLeaderFromProfile =
        Boolean(uid) &&
        employeeResult.some((emp) => {
          if (!emp.isActive || emp.userId?.toLowerCase() !== uid) return false
          const combined = `${emp.positionCode ?? ''} ${emp.positionName ?? ''}`.toLowerCase()
          return (
            isEligibleManagerPosition(emp.positionCode, emp.positionName) ||
            combined.includes('phó phòng') ||
            combined.includes('deputy')
          )
        })

      const shouldFetchDepartments =
        isSystemAdmin ||
        authStorage.hasPermission('PROJECT.CREATE') ||
        looksLikeLeaderFromProfile

      const departmentResult = shouldFetchDepartments
        ? await departmentService
            .getAllDepartments(1, 200, undefined, { skipAuthRedirect403: true })
            .catch(() => ({ items: [] as DepartmentResponse[] }))
        : { items: [] as DepartmentResponse[] }

      let baseDepartments = (departmentResult.items ?? []).filter(
        (department) => department.isActive !== false,
      )

      // Fallback an toàn từ hồ sơ nhân viên nếu API phòng ban trả rỗng nhưng user là cấp quản lý phòng ban
      if (baseDepartments.length === 0 && looksLikeLeaderFromProfile) {
        const myLeaderProfiles = employeeResult.filter(
          (emp) =>
            emp.isActive &&
            emp.userId?.toLowerCase() === uid &&
            Boolean(emp.departmentId),
        )
        const seen = new Set<string>()
        baseDepartments = myLeaderProfiles
          .filter((emp) => {
            const did = String(emp.departmentId)
            if (!did || seen.has(did)) return false
            seen.add(did)
            return true
          })
          .map((emp) => ({
            id: String(emp.departmentId),
            code: '',
            name: emp.departmentName || 'Phòng ban chủ quản',
            description: '',
            isActive: true,
            managerUserId: emp.userId,
            managerName: emp.fullName,
            createdAt: '',
          })) as DepartmentResponse[]
      }

      const activeDepts = enrichDepartmentsWithManagers(
        baseDepartments,
        employeeResult,
      )

      setRawDepartments(activeDepts)
      setDepartments(
        activeDepts.map((department) => ({
          id: department.id,
          name: department.managerName
            ? `${department.name} (QL: ${department.managerName})`
            : department.name,
        })),
      )

      const validActiveEmployees = employeeResult.filter(
        (employee) => employee.isActive && Boolean(employee.userId),
      )
      setEmployees(validActiveEmployees)
      setProjectMembers(validActiveEmployees)
    } catch (err) {
      console.error('Failed to load project options:', err)
      setRawDepartments([])
      setDepartments([])
      setEmployees([])
      setProjectMembers([])
    }
  }, [currentUserId, isSystemAdmin])

  useEffect(() => {
    void loadOptions()
  }, [loadOptions])

  // Tải lại danh sách phòng ban & quản lý mới nhất mỗi khi mở Drawer Tạo dự án
  useEffect(() => {
    if (showCreate) {
      void loadOptions()
    }
  }, [showCreate, loadOptions])

  // Mục 1.1: Manager chỉ chọn được phòng ban mình quản lý làm phòng ban chủ quản; Admin chọn phòng ban bất kỳ
  const createDepartmentOptions = useMemo<ProjectOption[]>(() => {
    if (isSystemAdmin || !currentUserId) {
      return departments
    }
    const uid = currentUserId.toLowerCase()
    const managedDepts = rawDepartments.filter(
      (dept) =>
        (dept.managerUserId && dept.managerUserId.toLowerCase() === uid) ||
        employees.some((emp) => {
          if (emp.userId?.toLowerCase() !== uid || emp.departmentId !== dept.id) return false
          const combined = `${emp.positionCode ?? ''} ${emp.positionName ?? ''}`.toLowerCase()
          return (
            isEligibleManagerPosition(emp.positionCode, emp.positionName) ||
            combined.includes('phó phòng') ||
            combined.includes('deputy')
          )
        }),
    )
    const list = managedDepts.length > 0 ? managedDepts : rawDepartments
    return list.map((department) => ({
      id: department.id,
      name: department.managerName
        ? `${department.name} (QL: ${department.managerName})`
        : department.name,
    }))
  }, [currentUserId, departments, employees, isSystemAdmin, rawDepartments])

  const filterManagerOptions = useMemo<ProjectOption[]>(() => {
    return employees
      .filter((emp) => emp.isActive && emp.userId)
      .map((emp) => ({ id: emp.userId, name: emp.fullName }))
  }, [employees])

  const selectedCreateDeptManagerUserId = useMemo(() => {
    if (!createForm.departmentId) return null
    return (
      rawDepartments.find((d) => d.id === createForm.departmentId)?.managerUserId ?? null
    )
  }, [createForm.departmentId, rawDepartments])

  // Dropdown PM liệt kê toàn bộ nhân sự chính thức đang hoạt động thuộc phòng ban chủ quản (ưu tiên Trưởng phòng & cấp quản lý lên đầu)
  const managers = useMemo<ProjectOption[]>(() => {
    const deptId = createForm.departmentId
    if (!deptId) return []

    const selectedDept = rawDepartments.find((d) => d.id === deptId)
    const deptHeadUserId = selectedDept?.managerUserId ?? null

    const eligibleInDept = employees.filter((emp) => {
      if (!emp.isActive || !emp.userId) return false
      const isDeptHead = Boolean(deptHeadUserId && emp.userId === deptHeadUserId)
      if (isDeptHead) return true
      if (emp.departmentId !== deptId) return false
      const combined = `${emp.positionCode ?? ''} ${emp.positionName ?? ''}`.toLowerCase()
      return !combined.includes('intern') && !combined.includes('thực tập')
    })

    const sortedManagers: ProjectOption[] = [...eligibleInDept]
      .sort((a, b) => {
        const aHead = deptHeadUserId && a.userId === deptHeadUserId ? 0 : 1
        const bHead = deptHeadUserId && b.userId === deptHeadUserId ? 0 : 1
        if (aHead !== bHead) return aHead - bHead
        const aLead = isEligibleManagerPosition(a.positionCode, a.positionName) ? 0 : 1
        const bLead = isEligibleManagerPosition(b.positionCode, b.positionName) ? 0 : 1
        if (aLead !== bLead) return aLead - bLead
        return a.fullName.localeCompare(b.fullName, 'vi')
      })
      .map((emp) => ({
        id: emp.userId,
        name:
          deptHeadUserId && emp.userId === deptHeadUserId
            ? `${emp.fullName} (Trưởng phòng chủ quản)`
            : `${emp.fullName}${emp.positionName ? ` · ${emp.positionName}` : ''}`,
      }))

    if (deptHeadUserId && !sortedManagers.some((m) => m.id === deptHeadUserId)) {
      sortedManagers.unshift({
        id: deptHeadUserId,
        name: `${selectedDept?.managerName || 'Trưởng phòng chủ quản'} (Trưởng phòng chủ quản)`,
      })
    }

    return sortedManagers
  }, [createForm.departmentId, employees, rawDepartments])

  const {
    departmentId: createDepartmentId,
    managerId: createManagerId,
    setDepartmentId: setCreateDepartmentId,
    setManagerId: setCreateManagerId,
    setMemberIds: setCreateMemberIds,
  } = createForm

  // Nếu người tạo chỉ quản lý đúng 1 phòng ban, tự động chọn sẵn phòng ban đó khi mở Drawer Tạo dự án
  useEffect(() => {
    if (!showCreate || createDepartmentId || createDepartmentOptions.length !== 1) return
    handleCreateDepartmentChange(createDepartmentOptions[0].id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showCreate, createDepartmentId, createDepartmentOptions])

  // Đồng bộ PM mặc định khi phòng ban đã chọn vừa load xong dữ liệu (KHÔNG đưa object createForm vào deps để tránh render loop)
  useEffect(() => {
    if (!showCreate || !createDepartmentId || rawDepartments.length === 0) return
    if (selectedCreateDeptManagerUserId && !createManagerId) {
      setCreateManagerId(selectedCreateDeptManagerUserId)
      setCreateMemberIds((prev) => {
        const merged = new Set<string>(prev)
        merged.add(selectedCreateDeptManagerUserId)
        return Array.from(merged)
      })
    }
  }, [
    showCreate,
    createDepartmentId,
    createManagerId,
    rawDepartments.length,
    selectedCreateDeptManagerUserId,
    setCreateManagerId,
    setCreateMemberIds,
  ])

  const handleCreateDepartmentChange = (departmentId: string) => {
    setCreateDepartmentId(departmentId)

    if (!departmentId) {
      setCreateManagerId('')
      return
    }

    const selectedDept = rawDepartments.find((d) => d.id === departmentId)
    if (!createForm.codeTouched) {
      createForm.setCode(buildSuggestedProjectCode(selectedDept?.code || selectedDept?.name, createForm.name))
    }

    const deptHeadUserId = selectedDept?.managerUserId ?? ''
    setCreateManagerId(deptHeadUserId)

    // Giữ nguyên các thành viên tùy chọn người dùng đã tích, chỉ bổ sung thêm thành viên bắt buộc mới
    if (deptHeadUserId) {
      setCreateMemberIds((prev) => {
        const merged = new Set<string>(prev)
        merged.add(deptHeadUserId)
        return Array.from(merged)
      })
    }
  }

  const handleCreateManagerChange = (nextManagerId: string) => {
    setCreateManagerId(nextManagerId)
    setCreateMemberIds((prev) => {
      const merged = new Set<string>(prev)
      if (nextManagerId) merged.add(nextManagerId)
      if (selectedCreateDeptManagerUserId) merged.add(selectedCreateDeptManagerUserId)
      return Array.from(merged)
    })
  }

  const hasFilter = useMemo(() => {
    return Boolean(
      filters.search || filters.status || filters.departmentId || filters.managerId,
    )
  }, [filters])

  const openDetail = (projectId: string) => {
    navigate(`/projects/${projectId}`)
  }

  const openKanban = (projectId: string) => {
    navigate(`/projects/${projectId}/kanban`)
  }

  const runProjectPermission = (
    project: ProjectSummary,
    permission: Parameters<typeof permissions.can>[1],
    action: () => void,
  ) => {
    if (permissions.can(project, permission)) {
      action()
      return
    }
    toast.error(permissions.getDeniedMessage(project))
  }

  const handleCreate = async () => {
    if (!createForm.validate(true)) {
      return
    }

    try {
      setFormLoading(true)
      const payload = createForm.buildCreateRequest()
      const mandatorySet = new Set<string>(payload.memberIds ?? [])
      if (payload.managerId) mandatorySet.add(payload.managerId)
      if (selectedCreateDeptManagerUserId) mandatorySet.add(selectedCreateDeptManagerUserId)

      const project = await projectService.createProject({
        ...payload,
        memberIds: Array.from(mandatorySet),
      })

      setShowCreate(false)
      toast.success('Đã tạo dự án! Bạn có thể thêm và giao công việc ngay trên bảng Kanban.')
      await refetch()

      if (project?.id) {
        navigate(`/projects/${project.id}/kanban`)
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể tạo dự án.')
    } finally {
      setFormLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!deletingProject) {
      return
    }

    const result = await actions.deleteProject(deletingProject.id)
    if (result.success) {
      setDeletingProject(null)
      toast.success('Xóa dự án thành công.')
      await refetch()
    } else {
      toast.error(result.error || 'Không thể xóa dự án.')
    }
  }

  const runStatusAction = async (
    action: () => Promise<{
      success: boolean
      error: string | null
      errorCode?: string | null
    }>,
  ) => {
    const result = await action()
    if (result.success) {
      setForceCompletePrompt(null)
      setStatusProject(null)
      toast.success('Cập nhật trạng thái thành công.')
      await refetch()
    } else {
      toast.error(result.error || 'Không thể cập nhật trạng thái.')
    }
  }

  const handleCompleteProject = async () => {
    if (!statusProject) return

    const result = await actions.complete(statusProject.id, false)
    if (result.success) {
      setForceCompletePrompt(null)
      setStatusProject(null)
      toast.success('Đã hoàn thành dự án thành công.')
      await refetch()
      return
    }

    if (result.errorCode === 'Project.IncompleteTasksExist') {
      const match = result.error?.match(/(\d+)/)
      const incompleteCount = match ? Number(match[1]) : 0
      setForceCompletePrompt({
        incompleteCount,
        message: result.error ?? undefined,
      })
      return
    }

    toast.error(result.error || 'Không thể hoàn thành dự án.')
  }

  const handleConfirmForceComplete = async (reason: string) => {
    if (!statusProject) return
    const forcedResult = await actions.complete(statusProject.id, true, reason)
    if (forcedResult.success) {
      setForceCompletePrompt(null)
      setStatusProject(null)
      toast.success('Đã hoàn thành dự án thành công.')
      await refetch()
    } else {
      toast.error(forcedResult.error || 'Không thể hoàn thành dự án.')
    }
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h4 className="mb-1">Quản lý dự án</h4>
          <div className="text-body-secondary">
            Quản lý và theo dõi các dự án trong hệ thống.
          </div>
        </div>
      </div>

      <ToastAlert message={error} />

      <ProjectToolbar
        search={filters.search || ''}
        onSearchChange={(value) =>
          setFilters({
            ...filters,
            page: 1,
            search: value,
          })
        }
        view={view}
        onViewChange={setView}
        canCreate={canCreateProject}
        onCreate={() => setShowCreate(true)}
      />

      <ProjectFiltersComponent
        filters={filters}
        departments={departments}
        managers={filterManagerOptions}
        onChange={setFilters}
      />

      {loading ? (
        <CCard>
          <CCardBody className="text-center py-5">
            <CSpinner />
          </CCardBody>
        </CCard>
      ) : data.items.length === 0 ? (
        <ProjectEmptyState
          hasFilter={hasFilter}
          canCreate={canCreateProject}
          onCreate={() => setShowCreate(true)}
        />
      ) : view === 'grid' ? (
        <>
          <ProjectGrid
            projects={data.items}
            onOpen={openDetail}
            onEdit={(proj) => {
              runProjectPermission(proj, 'edit', () => navigate(`/projects/${proj.id}`))
            }}
            onStatus={(proj) => setStatusProject(proj)}
            onSettings={(id) => {
              const project = data.items.find((item) => item.id === id)
              if (project) {
                runProjectPermission(project, 'settings', () =>
                  navigate(`/projects/${id}/settings`),
                )
              }
            }}
            onDelete={(proj) => {
              runProjectPermission(proj, 'delete', () => setDeletingProject(proj))
            }}
            onOpenKanban={openKanban}
          />
          <AppPagination
            page={filters.page ?? 1}
            pageSize={filters.pageSize ?? 12}
            totalCount={data.totalCount}
            totalPages={data.totalPages}
            pageSizeOptions={[12, 24, 48]}
            unitLabel="dự án"
            loading={loading}
            className="rounded-3 shadow-sm border mt-3"
            onPageChange={(nextPage) =>
              setFilters((prev) => ({ ...prev, page: nextPage }))
            }
            onPageSizeChange={(nextSize) =>
              setFilters((prev) => ({ ...prev, page: 1, pageSize: nextSize }))
            }
          />
        </>
      ) : (
        <CCard className="overflow-hidden border-0 shadow-sm">
          <CCardBody className="pb-0">
            <ProjectList
              projects={data.items}
              onOpen={openDetail}
              onEdit={(proj) => {
                runProjectPermission(proj, 'edit', () => navigate(`/projects/${proj.id}`))
              }}
              onStatus={(proj) => setStatusProject(proj)}
              onSettings={(id) => {
                const project = data.items.find((item) => item.id === id)
                if (project) {
                  runProjectPermission(project, 'settings', () =>
                    navigate(`/projects/${id}/settings`),
                  )
                }
              }}
              onDelete={(proj) => {
                runProjectPermission(proj, 'delete', () => setDeletingProject(proj))
              }}
            />
          </CCardBody>
          <AppPagination
            page={filters.page ?? 1}
            pageSize={filters.pageSize ?? 12}
            totalCount={data.totalCount}
            totalPages={data.totalPages}
            pageSizeOptions={[12, 24, 48]}
            unitLabel="dự án"
            loading={loading}
            onPageChange={(nextPage) =>
              setFilters((prev) => ({ ...prev, page: nextPage }))
            }
            onPageSizeChange={(nextSize) =>
              setFilters((prev) => ({ ...prev, page: 1, pageSize: nextSize }))
            }
          />
        </CCard>
      )}

      <ProjectCreateDrawer
        visible={showCreate}
        code={createForm.code}
        name={createForm.name}
        description={createForm.description}
        departmentId={createForm.departmentId}
        departmentManagerUserId={selectedCreateDeptManagerUserId}
        managerId={createForm.managerId}
        memberIds={createForm.memberIds}
        projectMembers={projectMembers}
        startDate={createForm.startDate}
        endDate={createForm.endDate}
        priority={createForm.priority}
        departments={createDepartmentOptions}
        managers={managers}
        isAdmin={isSystemAdmin}
        onNavigateDepartments={() => {
          setShowCreate(false)
          navigate('/departments')
        }}
        errors={createForm.errors}
        loading={formLoading}
        onClose={() => setShowCreate(false)}
        onSubmit={() => void handleCreate()}
        onCodeChange={(val) => {
          createForm.setCodeTouched(Boolean(val.trim()))
          createForm.setCode(val)
        }}
        onNameChange={(val) => {
          createForm.setName(val)
          if (!createForm.codeTouched) {
            const selectedDept = rawDepartments.find((d) => d.id === createForm.departmentId)
            createForm.setCode(buildSuggestedProjectCode(selectedDept?.code || selectedDept?.name, val))
          }
        }}
        onDescriptionChange={createForm.setDescription}
        onDepartmentChange={handleCreateDepartmentChange}
        onManagerChange={handleCreateManagerChange}
        onMemberIdsChange={createForm.setMemberIds}
        onStartDateChange={createForm.setStartDate}
        onEndDateChange={createForm.setEndDate}
        onPriorityChange={createForm.setPriority}
      />

      {deletingProject && (
        <ProjectDeleteModal
          visible
          projectName={deletingProject.name}
          loading={actions.loading}
          onClose={() => setDeletingProject(null)}
          onConfirm={() => void handleDelete()}
        />
      )}

      <ProjectStatusModal
        visible={!!statusProject}
        projectName={statusProject?.name ?? ''}
        projectCode={statusProject?.code ?? ''}
        currentStatus={statusProject?.status ?? 'Planning'}
        allowedActions={statusProject?.allowedActions}
        progress={statusProject?.progress ?? 0}
        loading={actions.loading}
        forceCompletePrompt={forceCompletePrompt}
        onClose={() => {
          setForceCompletePrompt(null)
          setStatusProject(null)
        }}
        onStart={() => runStatusAction(() => actions.start(statusProject!.id))}
        onHold={(reason) => runStatusAction(() => actions.hold(statusProject!.id, reason))}
        onResume={() => runStatusAction(() => actions.resume(statusProject!.id))}
        onComplete={() => void handleCompleteProject()}
        onConfirmForceComplete={(reason) => void handleConfirmForceComplete(reason)}
        onCancelForceComplete={() => setForceCompletePrompt(null)}
        onCancel={(reason) => runStatusAction(() => actions.cancel(statusProject!.id, reason))}
        onReopen={() => runStatusAction(() => actions.reopen(statusProject!.id))}
      />
    </div>
  )
}

export default Projects
