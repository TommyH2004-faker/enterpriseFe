import React, { useEffect, useRef, useState } from 'react'
import {
  CButton,
  CCard,
  CCardBody,
  CSpinner,
} from '@coreui/react'
import {
  Outlet,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom'

import { useProjectDetail } from './hooks/useProjectDetail'
import ProjectDetailHeader from './components/ProjectDetailHeader'
import ProjectDetailTabs from './components/ProjectDetailTabs'

import ProjectDeleteModal from '../projects/components/ProjectDeleteModal'
import ProjectEditDrawer from '../projects/components/ProjectEditDrawer'
import ProjectStatusModal from '../projects/components/ProjectStatusModal'

import { useProjectActions } from '../projects/hooks/useProjectActions'
import { projectService } from 'src/services/projectService'
import { useProjectRealtime } from 'src/hooks/useProjectRealtime'

import type {
  ProjectPriority,
  ProjectPriorityLabel,
} from 'src/types/ProjectType/project'
import toast from 'react-hot-toast'
import { confirmToast } from 'src/utils/confirmToast'
import { useProjectPermissions } from '../projects/hooks/useProjectPermissions'
import { toProjectPriorityLabel } from 'src/utils/projectPriority'
import ErrorStatusPage from 'src/components/ErrorStatusPage'

/**
 * Project priority:
 *
 * Backend enum:
 * Low      = 1
 * Medium   = 2
 * High     = 3
 * Critical = 4
 */

/**
 * Convert backend priority number -> display label
 */
const PRIORITY_LABEL_MAP: Record<
  ProjectPriority,
  ProjectPriorityLabel
> = {
  1: 'Low',
  2: 'Medium',
  3: 'High',
  4: 'Critical',
}

/**
 * Convert display label -> backend priority number
 */
const PRIORITY_NUM_MAP: Record<
  ProjectPriorityLabel,
  ProjectPriority
> = {
  Low: 1,
  Medium: 2,
  High: 3,
  Critical: 4,
}

const ProjectDetailInner: React.FC<{
  projectId: string
}> = ({ projectId }) => {
  const navigate = useNavigate()
  const location = useLocation()
  const mountedRef = useRef(false)

  const {
    project,
    progress,
    statistics,
    loading,
    error,
    errorInfo,
    refetch,
    silentRefetch,
  } = useProjectDetail(projectId)



  const [showEdit, setShowEdit] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showStatusModal, setShowStatusModal] = useState(false)
  const [requestingActivation, setRequestingActivation] = useState(false)
  const [localActivationRequested, setLocalActivationRequested] = useState(false)

  const [formLoading, setFormLoading] = useState(false)

  // =========================================================
  // Edit form state
  // =========================================================

  const [editName, setEditName] = useState('')
  const [editDesc, setEditDesc] = useState('')
  const [editStart, setEditStart] = useState('')
  const [editEnd, setEditEnd] = useState('')

  /**
   * UI sử dụng label để hiển thị:
   * Low / Medium / High / Critical
   *
   * Khi submit sẽ convert lại thành:
   * 1 / 2 / 3 / 4
   */
  const [editPriority, setEditPriority] =
    useState<ProjectPriorityLabel>('Medium')

  const [editErrors, setEditErrors] =
    useState<Record<string, string>>({})

  const actions = useProjectActions()
  const permissions = useProjectPermissions()

  // Tự động làm mới tiến độ khi người dùng chuyển từ tab Kanban/Công việc quay về tab Tổng quan
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true
      return
    }
    const normalizedPath = location.pathname.replace(/\/+$/, '').toLowerCase()
    const baseProjectPath = `/projects/${projectId}`.toLowerCase()
    if (
      normalizedPath === baseProjectPath ||
      normalizedPath === `${baseProjectPath}/overview`
    ) {
      void silentRefetch()
    }
  }, [location.pathname, projectId, silentRefetch])

  useProjectRealtime({
    projectId,
    onProjectChanged: () => {
      // Mọi thay đổi dự án, thành viên, hoặc tạo/kéo/duyệt công việc đều đồng bộ ngầm tiến độ mà không làm nháy UI Kanban
      void silentRefetch()
    },
  })

  // =========================================================
  // Loading
  // =========================================================

  if (loading) {
    return (
      <CCard className="shadow-sm border-0">
        <CCardBody className="text-center py-5">
          <CSpinner color="primary" />

          <div className="text-body-secondary mt-2 small">
            Đang tải dữ liệu chi tiết dự án...
          </div>
        </CCardBody>
      </CCard>
    )
  }

  // =========================================================
  // Error
  // =========================================================

  if (error || !project) {
    const resolvedError = errorInfo ?? {
      status: 404,
      code: 'Project.NotFound',
      title: 'Không thể mở dự án',
      message:
        error ||
        'Dự án không tồn tại hoặc bạn chưa phải thành viên của dự án này.',
    }

    return (
      <ErrorStatusPage
        statusCode={resolvedError.status ?? 404}
        defaultTitle="Không thể mở dự án"
        errorInfo={resolvedError}
        embedded
        showReload
        onRetry={() => void refetch()}
        secondaryAction={{
          label: 'Quay lại danh sách dự án',
          onClick: () => navigate('/projects'),
        }}
      />
    )
  }

  // =========================================================
  // Navigation
  // =========================================================

  const handleBack = () => {
    navigate('/projects')
  }

  const handleKanban = () => {
    navigate(`/projects/${projectId}/kanban`)
  }

  // =========================================================
  // Open edit drawer
  // =========================================================

  const handleEditOpen = () => {
    if (!permissions.can(project, 'edit')) {
      toast.error(permissions.getDeniedMessage(project))
      return
    }

    setEditName(project.name || '')

    setEditDesc(project.description || '')

    setEditStart(
      project.startDate
        ? project.startDate.substring(0, 10)
        : '',
    )

    setEditEnd(
      project.endDate
        ? project.endDate.substring(0, 10)
        : '',
    )

    /**
     * Backend trả priority:
     *
     * 1 = Low
     * 2 = Medium
     * 3 = High
     * 4 = Critical
     *
     * Nếu API không trả priority thì mặc định Medium.
     */
    setEditPriority(
      toProjectPriorityLabel(project.priority),
    )

    setEditErrors({})
    setShowEdit(true)
  }

    // =========================================================
    // Submit edit
    // =========================================================

  const handleEditSubmit = async () => {
    const errs: Record<string, string> = {}

    if (!editName.trim()) {
      errs.name = 'Tên dự án không được để trống.'
    }

    if (
      editStart &&
      editEnd &&
      editEnd < editStart
    ) {
      errs.endDate =
        'Ngày kết thúc phải lớn hơn ngày bắt đầu.'
    }

    if (Object.keys(errs).length > 0) {
      setEditErrors(errs)
      return
    }

    try {
      setFormLoading(true)

      const priority: ProjectPriority =
        PRIORITY_NUM_MAP[editPriority]

      await projectService.updateProject(
        project.id,
        {
          name: editName.trim(),
          description: editDesc.trim() || undefined,
          startDate: editStart || null,
          endDate: editEnd || null,
          priority,
        },
      )

      setShowEdit(false)

      toast.success(
        'Cập nhật thông tin dự án thành công.',
      )

      await refetch()
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ||
          'Không thể cập nhật thông tin dự án.',
      )
    } finally {
      setFormLoading(false)
    }
  }

  // =========================================================
  // Delete project
  // =========================================================

  const handleDeleteConfirm = async () => {
    if (!permissions.can(project, 'delete')) {
      setShowDeleteModal(false)
      toast.error(permissions.getDeniedMessage(project))
      return
    }

    const result =
      await actions.deleteProject(project.id)

    if (result.success) {
      setShowDeleteModal(false)

      navigate('/projects')
    } else {
      toast.error(
        result.error ||
          'Không thể xóa dự án.',
      )
    }
  }

  // =========================================================
  // Status / Complete project
  // =========================================================

  const allowedSet = new Set(
    (project.allowedActions ?? []).map((a) => String(a).trim().toLowerCase()),
  )
  const canStartProject = allowedSet.has('start')
  const canReturnToPlanning = allowedSet.has('planning')
  const canManageStatus = ['start', 'planning', 'complete', 'hold', 'resume', 'cancel', 'reopen'].some((a) =>
    allowedSet.has(a),
  )
  const canEditProject = permissions.can(project, 'edit')

  const runDetailStatusAction = async (
    action: () => Promise<{
      success: boolean
      error: string | null
      errorCode?: string | null
    }>,
  ) => {
    const result = await action()
    if (result.success) {
      setShowStatusModal(false)
      toast.success('Cập nhật trạng thái dự án thành công.')
      await refetch()
    } else if (result.error) {
      toast.error(result.error)
    }
  }

  const handleCompleteProjectInDetail = async () => {
    const result = await actions.complete(project.id, false)
    if (result.success) {
      setShowStatusModal(false)
      toast.success('Đã hoàn thành dự án thành công.')
      await refetch()
      return
    }

    if (result.errorCode === 'Project.IncompleteTasksExist') {
      const match = result.error?.match(/(\d+)/)
      const countText = match ? `${match[1]} công việc` : 'một số công việc'
      const confirmed = await confirmToast({
        title: `Dự án "${project.name}" vẫn còn ${countText} chưa hoàn thành`,
        description: 'Bạn vẫn muốn đánh dấu hoàn thành dự án này ngay bây giờ?',
        confirmText: 'Vẫn hoàn thành',
        cancelText: 'Hủy',
        variant: 'warning',
      })
      if (!confirmed) return

      const forcedResult = await actions.complete(project.id, true)
      if (forcedResult.success) {
        setShowStatusModal(false)
        toast.success('Đã hoàn thành dự án thành công.')
        await refetch()
      } else if (forcedResult.error) {
        toast.error(forcedResult.error)
      }
      return
    }

    if (result.error) {
      toast.error(result.error)
    }
  }

  // =========================================================
  // Render
  // =========================================================

  return (
    <div>
      {/* =====================================================
          Project Header
      ===================================================== */}

      <ProjectDetailHeader
        project={project}
        canEdit={canEditProject}
        canManageStatus={canManageStatus}
        onBack={handleBack}
        onOpenKanban={handleKanban}
        onEdit={handleEditOpen}
        onStatus={() => setShowStatusModal(true)}
      />

      {/* =====================================================
          Global message
      ===================================================== */}

   

      {project.hasInvalidManager && canManageStatus && (
        <div className="alert alert-warning border-warning d-flex align-items-start gap-2 mb-3 py-2 px-3 small">
          <span className="fw-semibold">Cảnh báo PM hiện không còn hợp lệ:</span>
          <span>
            Quản lý dự án hiện tại đã chuyển phòng ban, ngừng hoạt động hoặc không còn chức vụ quản lý trong phòng ban chủ quản.
            Quản trị viên và Trưởng phòng chủ quản vẫn có thể điều hành dự án; vui lòng chuyển giao PM hợp lệ mới.
          </span>
        </div>
      )}

      {/* =====================================================
          Project Detail Tabs
      ===================================================== */}

      <ProjectDetailTabs
        projectId={projectId}
        isPlanning={String(project.status).toLowerCase() === 'planning'}
        canActivate={canStartProject}
        activating={actions.loading}
        hasActivationRequest={Boolean(project.hasActivationRequest || localActivationRequested)}
        requestingActivation={requestingActivation}
        showSettings={canEditProject || canManageStatus || permissions.can(project, 'delete')}
        onQuickActivate={() => {
          void (async () => {
            const res = await actions.start(project.id)
            if (res.success) {
              toast.success('Đã kích hoạt dự án sang Đang hoạt động và gửi thông báo cho toàn bộ thành viên!')
              await refetch()
            } else if (res.error) {
              toast.error(res.error)
            }
          })()
        }}
        onRequestActivation={() => {
          void (async () => {
            try {
              setRequestingActivation(true)
              await projectService.requestActivation(project.id)
              setLocalActivationRequested(true)
              toast.success('Đã gửi thông báo đề xuất kích hoạt dự án tới Quản lý dự án!')
              await refetch()
            } catch (err: any) {
              const msg =
                err?.response?.data?.message ||
                err?.response?.data?.error?.description ||
                'Không thể gửi yêu cầu kích hoạt dự án.'
              if (err?.response?.status === 409) {
                setLocalActivationRequested(true)
              }
              toast.error(msg)
            } finally {
              setRequestingActivation(false)
            }
          })()
        }}
      />

      {/* =====================================================
          Nested pages
      ===================================================== */}

      <Outlet
        context={{
          project,
          progress,
          statistics,
          loading,
          error,
          refetch,
          onEdit: canEditProject ? handleEditOpen : undefined,
          onChangeManager: () => navigate(`/projects/${project.id}/members`),
          onLifecycle: canManageStatus ? () => setShowStatusModal(true) : undefined,
          onDelete: permissions.can(project, 'delete')
            ? () => setShowDeleteModal(true)
            : undefined,
        }}
      />

      {/* =====================================================
          Edit Project Drawer
      ===================================================== */}

      {showEdit && (
        <ProjectEditDrawer
          visible={showEdit}
          projectCode={project.code}

          name={editName}
          description={editDesc}

          startDate={editStart}
          endDate={editEnd}

          priority={editPriority}

          errors={editErrors}
          loading={formLoading}

          onClose={() =>
            setShowEdit(false)
          }

          onSubmit={handleEditSubmit}

          onNameChange={setEditName}

          onDescriptionChange={
            setEditDesc
          }

          onStartDateChange={
            setEditStart
          }

          onEndDateChange={
            setEditEnd
          }

          onPriorityChange={
            setEditPriority
          }
        />
      )}

      {/* =====================================================
          Delete Modal
      ===================================================== */}

      {showDeleteModal && (
        <ProjectDeleteModal
          visible={showDeleteModal}
          projectName={project.name}
          loading={actions.loading}

          onClose={() =>
            setShowDeleteModal(false)
          }

          onConfirm={
            handleDeleteConfirm
          }
        />
      )}

      <ProjectStatusModal
        visible={showStatusModal}
        projectName={project.name}
        projectCode={project.code}
        currentStatus={project.status as any}
        allowedActions={project.allowedActions}
        progress={progress?.overallProgress ?? 0}
        loading={actions.loading}
        onClose={() => setShowStatusModal(false)}
        onStart={() => void runDetailStatusAction(() => actions.start(project.id))}
        onHold={(reason) => void runDetailStatusAction(() => actions.hold(project.id, reason))}
        onResume={() => void runDetailStatusAction(() => actions.resume(project.id))}
        onReturnToPlanning={
          canReturnToPlanning
            ? () => void runDetailStatusAction(() => actions.returnToPlanning(project.id))
            : undefined
        }
        onComplete={() => void handleCompleteProjectInDetail()}
        onCancel={(reason) => void runDetailStatusAction(() => actions.cancel(project.id, reason))}
        onReopen={() => void runDetailStatusAction(() => actions.reopen(project.id))}
      />
    </div>
  )
}

// =============================================================
// Route component
// =============================================================

const ProjectDetail: React.FC = () => {
  const { projectId } =
    useParams<{ projectId: string }>()

  if (!projectId) {
    return (
      <ErrorStatusPage
        statusCode={404}
        defaultTitle="Không tìm thấy dự án"
        errorInfo={{
          status: 404,
          code: 'Project.InvalidId',
          message: 'Không tìm thấy mã dự án hợp lệ trong đường dẫn.',
        }}
        embedded
      />
    )
  }

  return (
    <ProjectDetailInner
      projectId={projectId}
    />
  )
}

export default ProjectDetail