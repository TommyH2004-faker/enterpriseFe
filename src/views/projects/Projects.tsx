// src/views/projects/Projects.tsx

import React, {
  useEffect,
  useMemo,
  useState,
} from 'react'

import {
  CButton,
  CCard,
  CCardBody,
  CSpinner,
} from '@coreui/react'

import { useNavigate } from 'react-router-dom'



import { projectService } from 'src/services/projectService'

import {
  useProjects,
} from './hooks/useProjects'
import { useProjectsListRealtime } from 'src/hooks/useProjectRealtime'

import {
  useProjectForm,
} from './hooks/useProjectForm'

import {
  useProjectActions,
} from './hooks/useProjectActions'

import ProjectToolbar from './components/ProjectToolbar'
import ProjectFiltersComponent from './components/ProjectFilters'
import ProjectGrid from './components/ProjectGrid'
import ProjectList from './components/ProjectList'
import ProjectCreateDrawer from './components/ProjectCreateDrawer'

import ProjectDeleteModal from './components/ProjectDeleteModal'
import ProjectEmptyState from './components/ProjectEmptyState'
import ProjectStatusModal from './components/ProjectStatusModal'
import { ProjectFilter, ProjectOption, ProjectSummary } from 'src/types/ProjectType/project'
import { departmentService } from 'src/services/departmentService'
import { employeeService } from 'src/services/employeeService'
import { EmployeeResponse } from 'src/types/Employee'
import toast from 'react-hot-toast'
import ToastAlert from 'src/components/ToastAlert'
import { useProjectPermissions } from './hooks/useProjectPermissions'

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

  const [
    filters,
    setFilters,
  ] = useState<ProjectFilter>(
    DEFAULT_FILTERS,
  )

  const [
    view,
    setView,
  ] = useState<'grid' | 'list'>(
    'grid',
  )

  const [
    showCreate,
    setShowCreate,
  ] = useState(false)

  const [
    editingProject,
    setEditingProject,
  ] = useState<ProjectSummary | null>(
    null,
  )

  const [
    deletingProject,
    setDeletingProject,
  ] = useState<ProjectSummary | null>(
    null,
  )

  const [
    statusProject,
    setStatusProject,
  ] = useState<ProjectSummary | null>(
    null,
  )

  const [
    formLoading,
    setFormLoading,
  ] = useState(false)

  const {
    data,
    loading,
    error,
    refetch,
    silentRefetch,
  } = useProjects(filters)

  useProjectsListRealtime(() => {
    void silentRefetch()
  })

  const createForm =
    useProjectForm()

  const editForm =
    useProjectForm({
      project: editingProject
        ? {
            ...editingProject,
          }
        : null,
    })

  const actions =useProjectActions()
  const permissions = useProjectPermissions()
  const [projectMembers, setProjectMembers] =useState<EmployeeResponse[]>([])
  const [departments, setDepartments] = useState<ProjectOption[]>([])
  const [employees, setEmployees] = useState<EmployeeResponse[]>([])
  const [managers, setManagers] = useState<ProjectOption[]>([])

  useEffect(() => {
    const loadOptions = async () => {
      try {
        const [
          departmentResult,
          employeeResult,
        ] = await Promise.all([
          departmentService
            .getAllDepartments(1, 100, undefined, { skipAuthRedirect403: true })
            .catch(() => ({ items: [] as any[] })),
          // Lấy danh sách nhân viên cho bộ lọc / tạo dự án; không redirect /403 nếu tài khoản chỉ đọc dự án
          employeeService
            .getEmployees(undefined, { skipAuthRedirect403: true })
            .catch(() => [] as EmployeeResponse[]),
        ])

        setDepartments(
          departmentResult.items
            .filter((department) => department.isActive !== false)
            .map(
            (department) => ({
              id: department.id,
              name: department.name,
            }),
          ),
        )

        setEmployees(employeeResult)
        // Project members có thể đến từ bất kỳ
        // phòng ban nào, chỉ cần employee đang active.
        setProjectMembers(
          employeeResult.filter(
            (employee) => employee.isActive,
          ),
        )
      } catch (error) {
        console.error(
          'Failed to load project options:',
          error,
        )

        setDepartments([])
        setEmployees([])
        setProjectMembers([])
        setManagers([])
      }
    }

    loadOptions()
  }, [])



  const hasFilter = useMemo(() => {
    return Boolean(
      filters.search ||
        filters.status ||
        filters.departmentId ||
        filters.managerId,
    )
  }, [filters])
  const handleCreateDepartmentChange = (
    departmentId: string,
  ) => {
    // ==========================================
    // PROJECT DEPARTMENT
    // ==========================================

    createForm.setDepartmentId(
      departmentId,
    )

    // Đổi phòng ban Project
    // => Manager phải chọn lại
    createForm.setManagerId('')

    // ==========================================
    // KHÔNG RESET MEMBER
    // ==========================================
    //
    // Member không phụ thuộc department của Project.
    //
    // Ví dụ:
    // Project Department = Backend
    //
    // Members:
    // - Backend A
    // - Frontend B
    // - QA C
    //
    // Nếu đổi Project Department:
    // Backend -> Product
    //
    // Các member trên vẫn được giữ.
    //
    // KHÔNG được:
    // createForm.setMemberIds([])

    // ==========================================
    // MANAGER
    // ==========================================
    //
    // Manager vẫn bị giới hạn theo department
    // của Project.
    //

    const departmentManagers = employees
      .filter(
        (employee) =>
          employee.isActive &&
          employee.departmentId ===
            departmentId &&
          employee.positionName
            ?.toUpperCase() ===
            'MANAGER',
      )
      .map((employee) => ({
        id: employee.userId,
        name: employee.fullName,
      }))

    setManagers(
      departmentManagers,
    )
  }
  const openDetail = (
    projectId: string,
  ) => {
    navigate(
      `/projects/${projectId}`,
    )
  }

  const openKanban = (
    projectId: string,
  ) => {
    navigate(
      `/projects/${projectId}/kanban`,
    )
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
    if (
      !createForm.validate(true)
    ) {
      return
    }

    try {
      setFormLoading(true)

        const project =
    await projectService.createProject(
      createForm.buildCreateRequest(),
    )

  setShowCreate(false)

  toast.success('Tạo dự án thành công.')

  await refetch()

  if (project?.id) {
    navigate(
      `/projects/${project.id}`,
    )
  }
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ||
          'Không thể tạo dự án.',
      )
    } finally {
      setFormLoading(false)
    }
  }

  const handleEdit = async () => {
    if (
      !editingProject ||
      !editForm.validate(false)
    ) {
      return
    }

    try {
      setFormLoading(true)

      await projectService.updateProject(
        editingProject.id,
        editForm.buildUpdateRequest(),
      )

      setEditingProject(null)

      toast.success('Cập nhật dự án thành công.')

      await refetch()
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ||
          'Không thể cập nhật dự án.',
      )
    } finally {
      setFormLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!deletingProject) {
      return
    }

    const result =
      await actions.deleteProject(
        deletingProject.id,
      )

    if (result.success) {
      setDeletingProject(null)

      toast.success('Xóa dự án thành công.')

      await refetch()
    } else {
      toast.error(
        result.error ||
          'Không thể xóa dự án.',
      )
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
      setStatusProject(null)

      toast.success('Cập nhật trạng thái thành công.')

      await refetch()
    } else {
      toast.error(
        result.error ||
          'Không thể cập nhật trạng thái.',
      )
    }
  }

  // S7: Hoàn thành dự án — nếu còn N công việc chưa xong thì hiện hộp xác nhận, xác nhận -> gửi force=true
  const handleCompleteProject = async () => {
    if (!statusProject) return

    const result = await actions.complete(statusProject.id, false)
    if (result.success) {
      setStatusProject(null)
      toast.success('Đã hoàn thành dự án thành công.')
      await refetch()
      return
    }

    if (result.errorCode === 'Project.IncompleteTasksExist') {
      const match = result.error?.match(/(\d+)/)
      const countText = match ? `${match[1]} công việc` : 'một số công việc'
      const confirmed = window.confirm(
        `Dự án "${statusProject.name}" vẫn còn ${countText} chưa hoàn thành. Bạn vẫn muốn hoàn thành dự án?`,
      )
      if (!confirmed) return

      const forcedResult = await actions.complete(statusProject.id, true)
      if (forcedResult.success) {
        setStatusProject(null)
        toast.success('Đã hoàn thành dự án thành công.')
        await refetch()
      } else {
        toast.error(forcedResult.error || 'Không thể hoàn thành dự án.')
      }
      return
    }

    toast.error(result.error || 'Không thể hoàn thành dự án.')
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h4 className="mb-1">
            Quản lý dự án
          </h4>

          <div className="text-body-secondary">
            Quản lý và theo dõi các dự án
            trong hệ thống.
          </div>
        </div>
      </div>

      <ToastAlert message={error} />

      <ProjectToolbar
        search={
          filters.search || ''
        }
        onSearchChange={(value) =>
          setFilters({
            ...filters,
            page: 1,
            search: value,
          })
        }
        view={view}
        onViewChange={setView}
        canCreate
        onCreate={() =>
          setShowCreate(true)
        }
      />

      <ProjectFiltersComponent
        filters={filters}
        departments={departments}
        managers={managers}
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
          onCreate={() =>
            setShowCreate(true)
          }
        />
      ) : view === 'grid' ? (
        <ProjectGrid
          projects={data.items}
          onOpen={openDetail}
          onEdit={(proj) => {
            runProjectPermission(proj, 'edit', () => setEditingProject(proj))
          }}
          onStatus={(proj) => setStatusProject(proj)}
          onSettings={(id) => {
            const project = data.items.find((item) => item.id === id)
            if (project) {
              runProjectPermission(project, 'settings', () => navigate(`/projects/${id}/settings`))
            }
          }}
          onDelete={(proj) => {
            runProjectPermission(proj, 'delete', () => setDeletingProject(proj))
          }}
          onOpenKanban={openKanban}
        />
      ) : (
        <CCard>
          <CCardBody>
            <ProjectList
              projects={data.items}
              onOpen={openDetail}
              onEdit={(proj) => {
                runProjectPermission(proj, 'edit', () => setEditingProject(proj))
              }}
              onStatus={(proj) => setStatusProject(proj)}
              onSettings={(id) => {
                const project = data.items.find((item) => item.id === id)
                if (project) {
                  runProjectPermission(project, 'settings', () => navigate(`/projects/${id}/settings`))
                }
              }}
              onDelete={(proj) => {
                runProjectPermission(proj, 'delete', () => setDeletingProject(proj))
              }}
            />
          </CCardBody>
        </CCard>
      )}

      <ProjectCreateDrawer
      visible={showCreate}
      code={createForm.code}
      name={createForm.name}
      description={createForm.description}
      departmentId={createForm.departmentId}
      managerId={createForm.managerId}

      memberIds={createForm.memberIds}
      projectMembers={projectMembers}

      startDate={createForm.startDate}
      endDate={createForm.endDate}
      priority={createForm.priority}

      departments={departments}
      managers={managers}

      errors={createForm.errors}
      loading={formLoading}

      onClose={() => setShowCreate(false)}
      onSubmit={handleCreate}

      onCodeChange={createForm.setCode}
      onNameChange={createForm.setName}
      onDescriptionChange={createForm.setDescription}

      onDepartmentChange={
        handleCreateDepartmentChange
      }

      onManagerChange={
        createForm.setManagerId
      }

      onMemberIdsChange={
        createForm.setMemberIds
      }

      onStartDateChange={
        createForm.setStartDate
      }

      onEndDateChange={
        createForm.setEndDate
      }

      onPriorityChange={
        createForm.setPriority
      }
    />

     

      {deletingProject && (
        <ProjectDeleteModal
          visible
          projectName={
            deletingProject.name
          }
          loading={
            actions.loading
          }
          onClose={() =>
            setDeletingProject(null)
          }
          onConfirm={
            handleDelete
          }
        />
      )}

      <ProjectStatusModal
        visible={!!statusProject}
        projectName={statusProject?.name ?? ''}
        projectCode={statusProject?.code ?? ''}
        currentStatus={statusProject?.status ?? 'Planning'}
        progress={statusProject?.progress ?? 0}
        loading={actions.loading}
        onClose={() => setStatusProject(null)}
        onStart={() =>
          runStatusAction(() => actions.start(statusProject!.id))
        }
        onHold={() =>
          runStatusAction(() => actions.hold(statusProject!.id))
        }
        onResume={() =>
          runStatusAction(() => actions.resume(statusProject!.id))
        }
        onComplete={() => void handleCompleteProject()}
        onCancel={() =>
          runStatusAction(() => actions.cancel(statusProject!.id))
        }
        onReopen={() =>
          runStatusAction(() => actions.reopen(statusProject!.id))
        }
      />
    </div>
  )
}




export default Projects