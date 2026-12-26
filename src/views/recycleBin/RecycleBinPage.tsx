import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import {
  CAlert,
  CBadge,
  CButton,
  CCard,
  CCardBody,
  CCardHeader,
  CFormInput,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CNav,
  CNavItem,
  CNavLink,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilFolder, cilHistory, cilReload, cilSearch, cilTask, cilTrash } from '@coreui/icons'
import toast from 'react-hot-toast'
import AppPagination from 'src/components/common/AppPagination'
import { authStorage } from 'src/services/authStorage'
import { recycleBinService } from 'src/services/recycleBinService'
import { DeletedProjectDto, DeletedTaskDto } from 'src/types/recycleBin'
import { confirmToast } from 'src/utils/confirmToast'
import { saveLastErrorContext, type ErrorContextPayload } from 'src/utils/errorContext'

const RECYCLE_BIN_PERMISSIONS = ['PROJECT.RESTORE', 'PROJECT.DELETE', 'TASK.DELETE']

const RecycleBinPageInner: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'projects' | 'tasks'>('projects')
  const [projects, setProjects] = useState<DeletedProjectDto[]>([])
  const [tasks, setTasks] = useState<DeletedTaskDto[]>([])
  const [totalDeletedProjects, setTotalDeletedProjects] = useState(0)
  const [totalDeletedTasks, setTotalDeletedTasks] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [totalCount, setTotalCount] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const hasLoadedOnceRef = useRef(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [hardDeleteTarget, setHardDeleteTarget] = useState<{
    type: 'project' | 'task'
    id: string
    name: string
  } | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim())
    }, 250)
    return () => window.clearTimeout(timer)
  }, [search])

  const loadData = useCallback(async () => {
    try {
      if (!hasLoadedOnceRef.current) {
        setLoading(true)
      }
      const res = await recycleBinService.getPagedRecycleBin({
        tab: activeTab,
        pageNumber: page,
        pageSize,
        search: debouncedSearch || undefined,
      })
      setTotalDeletedProjects(res.totalDeletedProjects ?? 0)
      setTotalDeletedTasks(res.totalDeletedTasks ?? 0)

      if (activeTab === 'projects') {
        const slice = res.projectsPage
        setProjects(slice?.items ?? [])
        setTotalCount(slice?.totalCount ?? 0)
        setTotalPages(Math.max(1, slice?.totalPages ?? 1))
      } else {
        const slice = res.tasksPage
        setTasks(slice?.items ?? [])
        setTotalCount(slice?.totalCount ?? 0)
        setTotalPages(Math.max(1, slice?.totalPages ?? 1))
      }
      hasLoadedOnceRef.current = true
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể tải thùng rác')
    } finally {
      setLoading(false)
    }
  }, [activeTab, debouncedSearch, page, pageSize])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const executeRestoreProject = async (id: string, name: string) => {
    try {
      setActionLoading(true)
      await recycleBinService.restoreProject(id)
      toast.success(`Đã khôi phục dự án "${name}"`)
      await loadData()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể khôi phục dự án')
    } finally {
      setActionLoading(false)
    }
  }

  const handleRestoreProject = async (id: string, name: string) => {
    const confirmed = await confirmToast({
      title: `Khôi phục dự án "${name}"?`,
      description: 'Dự án và các công việc trước đó sẽ được khôi phục lại vào danh sách hoạt động.',
      confirmText: 'Khôi phục',
      cancelText: 'Hủy',
      variant: 'info',
    })
    if (confirmed) {
      await executeRestoreProject(id, name)
    }
  }

  const executeHardDeleteProject = async (id: string, name: string) => {
    try {
      setActionLoading(true)
      await recycleBinService.hardDeleteProject(id)
      toast.success(`Đã xóa vĩnh viễn dự án "${name}"`)
      setHardDeleteTarget(null)
      await loadData()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể xóa vĩnh viễn dự án')
    } finally {
      setActionLoading(false)
    }
  }

  const handleHardDeleteProject = (id: string, name: string) => {
    setHardDeleteTarget({ type: 'project', id, name })
  }

  const executeRestoreTask = async (id: string, title: string) => {
    try {
      setActionLoading(true)
      await recycleBinService.restoreTask(id)
      toast.success(`Đã khôi phục công việc "${title}"`)
      await loadData()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể khôi phục công việc')
    } finally {
      setActionLoading(false)
    }
  }

  const handleRestoreTask = async (id: string, title: string) => {
    const confirmed = await confirmToast({
      title: `Khôi phục công việc "${title}"?`,
      description: 'Công việc sẽ được khôi phục về bảng công việc ban đầu.',
      confirmText: 'Khôi phục',
      cancelText: 'Hủy',
      variant: 'info',
    })
    if (confirmed) {
      await executeRestoreTask(id, title)
    }
  }

  const executeHardDeleteTask = async (id: string, title: string) => {
    try {
      setActionLoading(true)
      await recycleBinService.hardDeleteTask(id)
      toast.success(`Đã xóa vĩnh viễn công việc "${title}"`)
      setHardDeleteTarget(null)
      await loadData()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể xóa công việc')
    } finally {
      setActionLoading(false)
    }
  }

  const handleHardDeleteTask = (id: string, title: string) => {
    setHardDeleteTarget({ type: 'task', id, name: title })
  }

  return (
    <div className="pb-2">
      <CCard className="shadow-sm border-0 overflow-hidden">
        <CCardHeader className="bg-white py-3 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div className="d-flex align-items-center gap-2">
            <CIcon icon={cilTrash} size="lg" className="text-danger" />
            <h4 className="mb-0 fw-bold text-dark">Thùng rác &amp; Khôi phục (Recycle Bin)</h4>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-2 flex-grow-1 flex-sm-grow-0 justify-content-end">
            <div className="position-relative flex-grow-1" style={{ minWidth: 'min(100%, 220px)' }}>
              <CIcon
                icon={cilSearch}
                size="sm"
                className="text-secondary position-absolute"
                style={{ left: '10px', top: '10px' }}
              />
              <CFormInput
                size="sm"
                placeholder="Tìm dự án hoặc công việc đã xóa..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                style={{ paddingLeft: '30px', minHeight: '34px' }}
              />
            </div>
            <CButton
              color="light"
              size="sm"
              onClick={() => void loadData()}
              disabled={loading}
              className="d-flex align-items-center gap-1 border text-nowrap"
            >
              <CIcon icon={cilReload} size="sm" />
              Làm mới
            </CButton>
          </div>
        </CCardHeader>

        <CCardBody className="p-3 p-md-4 pb-0">
          <CNav variant="tabs" className="mb-3">
            <CNavItem>
              <CNavLink
                active={activeTab === 'projects'}
                onClick={() => {
                  setActiveTab('projects')
                  setPage(1)
                }}
                style={{ cursor: 'pointer' }}
                className="d-flex align-items-center gap-2 fw-semibold"
              >
                <CIcon icon={cilFolder} />
                Dự án đã xóa
                <CBadge color="danger" shape="rounded-pill">
                  {totalDeletedProjects}
                </CBadge>
              </CNavLink>
            </CNavItem>
            <CNavItem>
              <CNavLink
                active={activeTab === 'tasks'}
                onClick={() => {
                  setActiveTab('tasks')
                  setPage(1)
                }}
                style={{ cursor: 'pointer' }}
                className="d-flex align-items-center gap-2 fw-semibold"
              >
                <CIcon icon={cilTask} />
                Công việc đã xóa
                <CBadge color="warning" shape="rounded-pill">
                  {totalDeletedTasks}
                </CBadge>
              </CNavLink>
            </CNavItem>
          </CNav>

          {loading && (
            <div className="text-center py-5">
              <CSpinner color="primary" />
            </div>
          )}

          {!loading && activeTab === 'projects' && (
            <div>
              {projects.length === 0 ? (
                <div className="text-center py-5 text-muted fst-italic">
                  Thùng rác dự án đang trống.
                </div>
              ) : (
                <CTable hover responsive align="middle" className="mb-0">
                  <CTableHead color="light">
                    <CTableRow>
                      <CTableHeaderCell>Mã dự án</CTableHeaderCell>
                      <CTableHeaderCell>Tên dự án</CTableHeaderCell>
                      <CTableHeaderCell>Người xóa</CTableHeaderCell>
                      <CTableHeaderCell>Thời điểm xóa</CTableHeaderCell>
                      <CTableHeaderCell className="text-end">Hành động</CTableHeaderCell>
                    </CTableRow>
                  </CTableHead>
                  <CTableBody>
                    {projects.map((p) => (
                      <CTableRow key={p.id}>
                        <CTableDataCell>
                          <CBadge color="secondary">{p.code}</CBadge>
                        </CTableDataCell>
                        <CTableDataCell className="fw-semibold text-dark">{p.name}</CTableDataCell>
                        <CTableDataCell className="text-muted">{p.deletedByName}</CTableDataCell>
                        <CTableDataCell className="text-muted small">
                          {p.deletedAt ? new Date(p.deletedAt).toLocaleString('vi-VN') : '—'}
                        </CTableDataCell>
                        <CTableDataCell className="text-end">
                          <div className="d-flex justify-content-end gap-2">
                            <CButton
                              color="success"
                              variant="outline"
                              size="sm"
                              disabled={actionLoading}
                              onClick={() => handleRestoreProject(p.id, p.name)}
                              className="d-flex align-items-center gap-1"
                            >
                              <CIcon icon={cilHistory} size="sm" />
                              Khôi phục
                            </CButton>
                            <CButton
                              color="danger"
                              variant="outline"
                              size="sm"
                              disabled={actionLoading}
                              onClick={() => handleHardDeleteProject(p.id, p.name)}
                              className="d-flex align-items-center gap-1"
                            >
                              <CIcon icon={cilTrash} size="sm" />
                              Xóa vĩnh viễn
                            </CButton>
                          </div>
                        </CTableDataCell>
                      </CTableRow>
                    ))}
                  </CTableBody>
                </CTable>
              )}
            </div>
          )}

          {!loading && activeTab === 'tasks' && (
            <div>
              {tasks.length === 0 ? (
                <div className="text-center py-5 text-muted fst-italic">
                  Thùng rác công việc đang trống.
                </div>
              ) : (
                <CTable hover responsive align="middle" className="mb-0">
                  <CTableHead color="light">
                    <CTableRow>
                      <CTableHeaderCell>Tiêu đề công việc</CTableHeaderCell>
                      <CTableHeaderCell>Dự án</CTableHeaderCell>
                      <CTableHeaderCell>Người xóa</CTableHeaderCell>
                      <CTableHeaderCell>Thời điểm xóa</CTableHeaderCell>
                      <CTableHeaderCell className="text-end">Hành động</CTableHeaderCell>
                    </CTableRow>
                  </CTableHead>
                  <CTableBody>
                    {tasks.map((t) => (
                      <CTableRow key={t.id}>
                        <CTableDataCell className="fw-semibold text-dark">{t.title}</CTableDataCell>
                        <CTableDataCell>
                          <CBadge color="info">{t.projectName}</CBadge>
                        </CTableDataCell>
                        <CTableDataCell className="text-muted">{t.deletedByName}</CTableDataCell>
                        <CTableDataCell className="text-muted small">
                          {t.deletedAt ? new Date(t.deletedAt).toLocaleString('vi-VN') : '—'}
                        </CTableDataCell>
                        <CTableDataCell className="text-end">
                          <div className="d-flex justify-content-end gap-2">
                            <CButton
                              color="success"
                              variant="outline"
                              size="sm"
                              disabled={actionLoading}
                              onClick={() => handleRestoreTask(t.id, t.title)}
                              className="d-flex align-items-center gap-1"
                            >
                              <CIcon icon={cilHistory} size="sm" />
                              Khôi phục
                            </CButton>
                            <CButton
                              color="danger"
                              variant="outline"
                              size="sm"
                              disabled={actionLoading}
                              onClick={() => handleHardDeleteTask(t.id, t.title)}
                              className="d-flex align-items-center gap-1"
                            >
                              <CIcon icon={cilTrash} size="sm" />
                              Xóa vĩnh viễn
                            </CButton>
                          </div>
                        </CTableDataCell>
                      </CTableRow>
                    ))}
                  </CTableBody>
                </CTable>
              )}
            </div>
          )}
        </CCardBody>

        {!loading && (
          <AppPagination
            page={page}
            pageSize={pageSize}
            totalCount={totalCount}
            totalPages={totalPages}
            unitLabel={activeTab === 'projects' ? 'dự án đã xóa' : 'công việc đã xóa'}
            loading={loading}
            onPageChange={setPage}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize)
              setPage(1)
            }}
          />
        )}
      </CCard>

      <CModal
        visible={!!hardDeleteTarget}
        backdrop="static"
        alignment="center"
        onClose={() => !actionLoading && setHardDeleteTarget(null)}
      >
        <CModalHeader className="bg-danger text-white">
          <CModalTitle>Xác nhận xóa vĩnh viễn</CModalTitle>
        </CModalHeader>
        <CModalBody>
          <CAlert color="danger" className="mb-3">
            <strong>Cảnh báo:</strong> Thao tác này sẽ xóa dữ liệu vĩnh viễn khỏi hệ thống và{' '}
            <strong>không thể khôi phục lại</strong>.
          </CAlert>
          <p className="mb-0">
            Bạn có chắc chắn muốn xóa vĩnh viễn{' '}
            {hardDeleteTarget?.type === 'project' ? 'dự án' : 'công việc'}{' '}
            <strong>{hardDeleteTarget?.name}</strong>
            {hardDeleteTarget?.type === 'project' ? ' cùng toàn bộ công việc liên quan' : ''}?
          </p>
        </CModalBody>
        <CModalFooter>
          <CButton
            color="secondary"
            variant="outline"
            disabled={actionLoading}
            onClick={() => setHardDeleteTarget(null)}
          >
            Hủy
          </CButton>
          <CButton
            color="danger"
            disabled={actionLoading}
            onClick={() => {
              if (!hardDeleteTarget) return
              if (hardDeleteTarget.type === 'project') {
                void executeHardDeleteProject(hardDeleteTarget.id, hardDeleteTarget.name)
              } else {
                void executeHardDeleteTask(hardDeleteTarget.id, hardDeleteTarget.name)
              }
            }}
          >
            {actionLoading ? <CSpinner size="sm" /> : 'Xóa vĩnh viễn'}
          </CButton>
        </CModalFooter>
      </CModal>
    </div>
  )
}

export const RecycleBinPage: React.FC = () => {
  const location = useLocation()
  const canAccess =
    authStorage.isAdmin() || authStorage.hasAnyPermission(RECYCLE_BIN_PERMISSIONS)
  if (!canAccess) {
    const payload: ErrorContextPayload = {
      status: 403,
      code: 'Auth.Forbidden',
      title: 'Bạn không có quyền truy cập trang này',
      message: 'Tài khoản của bạn không có quyền truy cập trang "Thùng rác".',
      detail: 'Vui lòng liên hệ quản trị viên nếu bạn cần được hỗ trợ.',
      path: `${location.pathname}${location.search}`,
      timestamp: Date.now(),
    }
    saveLastErrorContext(payload)
    return <Navigate to="/403" replace state={payload} />
  }
  return <RecycleBinPageInner />
}

export default RecycleBinPage
