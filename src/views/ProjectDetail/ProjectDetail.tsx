import React, { Suspense, useEffect, useRef, useState } from 'react'
import {
  CAlert,
  CButton,
  CCard,
  CCardBody,
  CFormInput,
  CFormLabel,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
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
import ProjectStatusModal, {
  ForceCompletePromptState,
} from '../projects/components/ProjectStatusModal'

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

const getTodayLocalYmd = () => {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const toYmd = (value?: string | null) => {
  if (!value) return ''
  return value.length >= 10 ? value.slice(0, 10) : ''
}

const formatViDate = (value?: string | null) => {
  const ymd = toYmd(value)
  if (!ymd) return ''
  const [y, m, d] = ymd.split('-')
  return `${d}/${m}/${y}`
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
  const [forceCompletePrompt, setForceCompletePrompt] =
    useState<ForceCompletePromptState | null>(null)
  const [showExtendModal, setShowExtendModal] = useState(false)
  const [extendEndDate, setExtendEndDate] = useState('')
  const [extendingProject, setExtendingProject] = useState(false)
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

  if (loading && !project) {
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
  const canCompleteProject = allowedSet.has('complete') && project.status === 'Active'
  const canManageStatus = ['start', 'complete', 'hold', 'resume', 'cancel', 'reopen'].some((a) =>
    allowedSet.has(a),
  )
  const canEditProject = permissions.can(project, 'edit')
  const allTasksCompleted =
    Boolean(progress) &&
    (progress?.totalTasks ?? 0) > 0 &&
    progress?.completedTasks === progress?.totalTasks &&
    (progress?.incompleteTaskCount ?? 0) === 0 &&
    progress?.overallProgress === 100

  const handleQuickCompleteProject = async () => {
    const confirmed = await confirmToast({
      title: `Hoàn thành dự án "${project.name}"?`,
      description: `Tất cả ${progress?.totalTasks ?? 0} công việc trong dự án đã hoàn thành. Sau khi đóng, dự án sẽ chuyển sang chế độ chỉ đọc (có thể mở lại sau nếu cần).`,
      confirmText: 'Xác nhận hoàn thành',
      cancelText: 'Để sau',
      variant: 'info',
    })
    if (!confirmed) return

    const result = await actions.complete(project.id, false)
    if (result.success) {
      toast.success('Đã đánh dấu hoàn thành dự án thành công.')
      await refetch()
    } else if (result.error) {
      toast.error(result.error)
    }
  }
  const todayLocalYmd = getTodayLocalYmd()
  const projectEndYmd = toYmd(project.endDate)
  const isProjectExpired =
    (project.status === 'Active' || project.status === 'Planning') &&
    Boolean(projectEndYmd) &&
    projectEndYmd < todayLocalYmd

  const handleOpenExtendModal = () => {
    setExtendEndDate(todayLocalYmd)
    setShowExtendModal(true)
  }

  const handleExtendProjectSubmit = async () => {
    if (!extendEndDate) {
      toast.error('Vui lòng chọn ngày kết thúc mới cho dự án.')
      return
    }
    if (extendEndDate < todayLocalYmd) {
      toast.error('Ngày kết thúc mới phải từ hôm nay trở đi.')
      return
    }
    if (project.startDate && extendEndDate < toYmd(project.startDate)) {
      toast.error('Ngày kết thúc mới không được nhỏ hơn ngày bắt đầu dự án.')
      return
    }

    try {
      setExtendingProject(true)
      const priority: ProjectPriority =
        PRIORITY_NUM_MAP[toProjectPriorityLabel(project.priority)]
      await projectService.updateProject(project.id, {
        name: project.name,
        description: project.description || undefined,
        startDate: project.startDate ? `${toYmd(project.startDate)}T00:00:00Z` : null,
        endDate: `${extendEndDate}T00:00:00Z`,
        priority,
      })
      setShowExtendModal(false)
      toast.success('Đã gia hạn dự án thành công.')
      await refetch()
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ||
          err?.response?.data?.error?.description ||
          'Không thể gia hạn dự án.',
      )
    } finally {
      setExtendingProject(false)
    }
  }

  const runDetailStatusAction = async (
    action: () => Promise<{
      success: boolean
      error: string | null
      errorCode?: string | null
    }>,
  ) => {
    const result = await action()
    if (result.success) {
      setForceCompletePrompt(null)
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
      setForceCompletePrompt(null)
      setShowStatusModal(false)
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

    if (result.error) {
      toast.error(result.error)
    }
  }

  const handleConfirmForceCompleteInDetail = async (reason: string) => {
    const forcedResult = await actions.complete(project.id, true, reason)
    if (forcedResult.success) {
      setForceCompletePrompt(null)
      setShowStatusModal(false)
      toast.success('Đã hoàn thành dự án thành công.')
      await refetch()
    } else if (forcedResult.error) {
      toast.error(forcedResult.error)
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

   

      {canCompleteProject && allTasksCompleted && (
        <CAlert
          color="success"
          className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 py-2 px-3 small"
        >
          <div>
            <strong>Tất cả {progress?.totalTasks}/{progress?.totalTasks} công việc đã hoàn thành (100%):</strong>{' '}
            Bạn có thể đóng và đánh dấu Hoàn thành dự án ngay, hoặc bỏ qua nếu vẫn cần thêm công việc mới.
          </div>
          <CButton
            color="success"
            size="sm"
            className="text-white fw-semibold flex-shrink-0"
            disabled={actions.loading}
            onClick={() => void handleQuickCompleteProject()}
          >
            {actions.loading ? <CSpinner size="sm" /> : 'Đánh dấu Hoàn thành dự án'}
          </CButton>
        </CAlert>
      )}

      {isProjectExpired && (
        <CAlert
          color="warning"
          className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 py-2 px-3 small"
        >
          <div>
            <strong>Dự án đã quá hạn (hạn kết thúc: {formatViDate(project.endDate)}):</strong>{' '}
            Hệ thống tạm khóa tạo/nhập công việc mới và dời hạn công việc vượt quá ngày kết thúc dự án.
            Các công việc hiện có vẫn được phép xử lý, duyệt và hoàn thành bình thường.
          </div>
          {canEditProject && (
            <CButton
              color="warning"
              size="sm"
              className="fw-semibold flex-shrink-0"
              onClick={handleOpenExtendModal}
            >
              Gia hạn dự án nhanh
            </CButton>
          )}
        </CAlert>
      )}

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

      <Suspense
        fallback={
          <CCard className="shadow-sm border-0">
            <CCardBody className="text-center py-5">
              <CSpinner color="primary" />
            </CCardBody>
          </CCard>
        }
      >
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
      </Suspense>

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
        forceCompletePrompt={forceCompletePrompt}
        onClose={() => {
          setForceCompletePrompt(null)
          setShowStatusModal(false)
        }}
        onStart={() => void runDetailStatusAction(() => actions.start(project.id))}
        onHold={(reason) => void runDetailStatusAction(() => actions.hold(project.id, reason))}
        onResume={() => void runDetailStatusAction(() => actions.resume(project.id))}
        onComplete={() => void handleCompleteProjectInDetail()}
        onConfirmForceComplete={(reason) => void handleConfirmForceCompleteInDetail(reason)}
        onCancelForceComplete={() => setForceCompletePrompt(null)}
        onCancel={(reason) => void runDetailStatusAction(() => actions.cancel(project.id, reason))}
        onReopen={() => void runDetailStatusAction(() => actions.reopen(project.id))}
      />

      <CModal
        visible={showExtendModal}
        onClose={() => !extendingProject && setShowExtendModal(false)}
        alignment="center"
      >
        <CModalHeader>
          <CModalTitle>Gia hạn thời gian dự án</CModalTitle>
        </CModalHeader>
        <CModalBody>
          <div className="small text-body-secondary mb-3">
            Dự án <strong>{project.name}</strong> đã hết hạn vào ngày{' '}
            <strong>{formatViDate(project.endDate)}</strong>. Chọn ngày kết thúc mới để mở khóa tạo
            công việc mới và dời hạn công việc.
          </div>
          <CFormLabel htmlFor="detail-extend-end-date" className="fw-semibold">
            Ngày kết thúc mới <span className="text-danger">*</span>
          </CFormLabel>
          <CFormInput
            id="detail-extend-end-date"
            type="date"
            min={todayLocalYmd}
            value={extendEndDate}
            disabled={extendingProject}
            onChange={(e) => setExtendEndDate(e.target.value)}
          />
        </CModalBody>
        <CModalFooter>
          <CButton
            color="light"
            disabled={extendingProject}
            onClick={() => setShowExtendModal(false)}
          >
            Hủy
          </CButton>
          <CButton
            color="primary"
            disabled={extendingProject || !extendEndDate}
            onClick={() => void handleExtendProjectSubmit()}
          >
            {extendingProject ? <CSpinner size="sm" /> : 'Lưu gia hạn'}
          </CButton>
        </CModalFooter>
      </CModal>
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