import React, { useEffect, useState } from 'react'
import {
  CBadge,
  CButton,
  CFormSelect,
  CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import {
  cilArrowRight,
  cilCheckCircle,
  cilClock,
  cilLayers,
  cilLink,
  cilLockLocked,
  cilPlus,
  cilTrash,
  cilWarning,
  cilX,
} from '@coreui/icons'
import toast from 'react-hot-toast'
import { showWarningToasts } from 'src/utils/warningToast'
import { taskDependencyService } from 'src/services/taskDependencyService'
import { projectService } from 'src/services/projectService'
import { DependencyTaskDto, DependencyType, TaskDependenciesSummaryDto } from 'src/types/dependency'
import { ProjectTask } from 'src/types/ProjectType/project'

interface DependencySectionProps {
  taskId: string
  projectId: string
  canEdit?: boolean
}

export const DependencySection: React.FC<DependencySectionProps> = ({
  taskId,
  projectId,
  canEdit = true,
}) => {
  const [data, setData] = useState<TaskDependenciesSummaryDto | null>(null)
  const [loading, setLoading] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [availableTasks, setAvailableTasks] = useState<ProjectTask[]>([])
  const [selectedTaskId, setSelectedTaskId] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loadDependencies = async () => {
    try {
      setLoading(true)
      const res = await taskDependencyService.getDependencies(taskId)
      setData(res)
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }

  const loadProjectTasks = async () => {
    try {
      const tasks = await projectService.getProjectTasks(projectId)
      // Loại trừ task hiện tại
      setAvailableTasks(tasks.filter((t) => t.id !== taskId))
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    if (taskId) {
      void loadDependencies()
    }
  }, [taskId])

  useEffect(() => {
    if (showAdd && availableTasks.length === 0 && projectId) {
      void loadProjectTasks()
    }
  }, [showAdd, projectId])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTaskId) {
      toast.error('Vui lòng chọn công việc tiền đề')
      return
    }

    try {
      setSubmitting(true)
      const res = await taskDependencyService.addDependency({
        predecessorTaskId: selectedTaskId,
        successorTaskId: taskId,
        dependencyType: DependencyType.FinishToStart,
      })
      toast.success('Đã thiết lập liên kết phụ thuộc thành công')
      showWarningToasts(res.warnings)
      setSelectedTaskId('')
      setShowAdd(false)
      await loadDependencies()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể thiết lập liên kết phụ thuộc')
    } finally {
      setSubmitting(false)
    }
  }

  const handleRemove = async (depId: string) => {
    if (!window.confirm('Bạn có chắc muốn gỡ bỏ liên kết phụ thuộc này không?')) return
    try {
      await taskDependencyService.removeDependency(depId)
      toast.success('Đã gỡ bỏ liên kết phụ thuộc')
      await loadDependencies()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể gỡ bỏ liên kết')
    }
  }

  const renderStatus = (status: number) => {
    if (status === 3) {
      return (
        <CBadge color="success" className="d-inline-flex align-items-center gap-1 fw-normal px-2 py-1">
          <CIcon icon={cilCheckCircle} size="sm" /> Hoàn thành
        </CBadge>
      )
    }
    if (status === 2) {
      return (
        <CBadge color="info" className="d-inline-flex align-items-center gap-1 fw-normal px-2 py-1 text-white">
          <CIcon icon={cilClock} size="sm" /> Đang kiểm duyệt
        </CBadge>
      )
    }
    if (status === 1) {
      return (
        <CBadge color="primary" className="d-inline-flex align-items-center gap-1 fw-normal px-2 py-1">
          <CIcon icon={cilClock} size="sm" /> Đang thực hiện
        </CBadge>
      )
    }
    return (
      <CBadge color="secondary" className="d-inline-flex align-items-center gap-1 fw-normal px-2 py-1 text-dark bg-light border">
        Cần làm
      </CBadge>
    )
  }

  const getStatusText = (status: number) => {
    if (status === 3) return 'Hoàn thành'
    if (status === 2) return 'Đang duyệt'
    if (status === 1) return 'Đang làm'
    return 'Cần làm'
  }

  const totalDeps = (data?.predecessors?.length || 0) + (data?.successors?.length || 0)

  return (
    <div className="mb-4 bg-white p-3 p-md-4 rounded-3 shadow-sm border border-light">
      {/* Header Section */}
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <div className="p-2 rounded-2 bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center">
            <CIcon icon={cilLink} />
          </div>
          <div>
            <div className="d-flex align-items-center gap-2">
              <span className="fw-bold text-dark fs-6">Liên kết phụ thuộc công việc</span>
              {totalDeps > 0 && (
                <span className="badge rounded-pill bg-light text-secondary border">
                  {totalDeps}
                </span>
              )}
            </div>
            <div className="text-muted small" style={{ fontSize: '11px' }}>
              Quy tắc luồng thực hiện theo thứ tự Hoàn thành mới Bắt đầu (Finish-to-Start)
            </div>
          </div>
        </div>

        <div className="d-flex align-items-center gap-2">
          {data?.hasUnfinishedPredecessors ? (
            <CBadge color="danger" className="d-inline-flex align-items-center gap-1 px-2.5 py-1.5 shadow-sm text-white">
              <CIcon icon={cilLockLocked} size="sm" /> Tiến độ đang bị chặn
            </CBadge>
          ) : data && data.predecessors.length > 0 ? (
            <CBadge color="success" className="d-inline-flex align-items-center gap-1 px-2.5 py-1.5 shadow-sm text-white">
              <CIcon icon={cilCheckCircle} size="sm" /> Tiền đề hoàn tất
            </CBadge>
          ) : null}

          {canEdit && (
            <CButton
              color="primary"
              variant={showAdd ? 'solid' : 'outline'}
              size="sm"
              onClick={() => setShowAdd(!showAdd)}
              className="d-inline-flex align-items-center gap-1 rounded-2 shadow-xs"
            >
              <CIcon icon={showAdd ? cilX : cilPlus} size="sm" />
              {showAdd ? 'Đóng form' : 'Thiết lập liên kết'}
            </CButton>
          )}
        </div>
      </div>

      {/* Form Thiết lập liên kết mới */}
      {showAdd && (
        <form onSubmit={handleAdd} className="p-3 bg-light bg-opacity-75 rounded-3 mb-3 border border-primary border-opacity-25 shadow-sm">
          <div className="fw-semibold text-primary small mb-1 d-flex align-items-center gap-1.5">
            <CIcon icon={cilLayers} size="sm" /> Thêm công việc tiền đề mới (Finish-to-Start: FS)
          </div>
          <div className="text-muted small mb-2" style={{ fontSize: '11px' }}>
            Công việc hiện tại chỉ được phép bắt đầu hoặc nghiệm thu hoàn thành sau khi công việc được chọn dưới đây đã hoàn tất:
          </div>

          <div className="d-flex gap-2 flex-wrap flex-sm-nowrap">
            <CFormSelect
              size="sm"
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              required
              className="bg-white border shadow-xs"
            >
              <option value="">-- Chọn công việc tiền đề trong cùng dự án --</option>
              {availableTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  [{getStatusText(t.status)}] {t.title}
                </option>
              ))}
            </CFormSelect>

            <div className="d-flex gap-1 ms-auto">
              <CButton
                size="sm"
                color="secondary"
                variant="ghost"
                onClick={() => setShowAdd(false)}
                disabled={submitting}
              >
                Hủy
              </CButton>
              <CButton
                size="sm"
                color="primary"
                type="submit"
                disabled={submitting}
                className="d-flex align-items-center gap-1 text-nowrap"
              >
                {submitting ? <CSpinner size="sm" /> : <CIcon icon={cilLink} size="sm" />}
                Lưu liên kết
              </CButton>
            </div>
          </div>
        </form>
      )}

      {loading && (
        <div className="text-center py-3">
          <CSpinner size="sm" color="primary" />
          <span className="ms-2 small text-muted">Đang tải quan hệ phụ thuộc...</span>
        </div>
      )}

      {!loading && data && (
        <div className="d-flex flex-column gap-3">
          {/* Nhóm 1: Điều kiện tiên quyết (Predecessors) */}
          <div>
            <div className="d-flex align-items-center justify-content-between mb-2 pb-1 border-bottom">
              <div className="fw-semibold text-secondary text-uppercase small d-flex align-items-center gap-1" style={{ fontSize: '11px', letterSpacing: '0.3px' }}>
                <CIcon icon={cilArrowRight} size="sm" className="text-primary" />
                Điều kiện tiên quyết ({data.predecessors.length}) — Phải hoàn thành trước:
              </div>
              <span className="text-muted small" style={{ fontSize: '10px' }}>
                Finish-to-Start (FS)
              </span>
            </div>

            {data.predecessors.length > 0 ? (
              <div className="d-flex flex-column gap-2">
                {data.predecessors.map((p) => {
                  const isFinished = p.status === 3
                  return (
                    <div
                      key={p.dependencyId}
                      className={`p-2.5 px-3 border rounded-3 d-flex justify-content-between align-items-center transition-all ${
                        isFinished
                          ? 'bg-success bg-opacity-10 border-success border-opacity-25'
                          : p.isOverdue
                          ? 'bg-danger bg-opacity-10 border-danger border-opacity-25'
                          : 'bg-white shadow-xs'
                      }`}
                    >
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        {isFinished ? (
                          <CIcon icon={cilCheckCircle} className="text-success" />
                        ) : p.isOverdue ? (
                          <CIcon icon={cilWarning} className="text-danger" />
                        ) : (
                          <CIcon icon={cilClock} className="text-warning" />
                        )}

                        <span
                          className={`fw-semibold small ${
                            isFinished ? 'text-decoration-line-through text-secondary' : 'text-dark'
                          }`}
                        >
                          {p.title}
                        </span>

                        {renderStatus(p.status)}

                        {p.isOverdue && !isFinished && (
                          <CBadge color="danger" className="d-inline-flex align-items-center gap-1 px-1.5 py-0.5">
                            <CIcon icon={cilWarning} size="sm" /> Quá hạn
                          </CBadge>
                        )}

                        {p.dueDate && (
                          <span className="text-muted small" style={{ fontSize: '10px' }}>
                            Hạn: {new Date(p.dueDate).toLocaleDateString('vi-VN')}
                          </span>
                        )}
                      </div>

                      {canEdit && (
                        <CButton
                          color="danger"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemove(p.dependencyId)}
                          title="Gỡ bỏ ràng buộc phụ thuộc này"
                          className="p-1 text-danger ms-2"
                        >
                          <CIcon icon={cilTrash} size="sm" />
                        </CButton>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="p-3 text-center bg-light rounded-2 text-muted small border border-dashed">
                Chưa có công việc tiền đề nào ràng buộc. Công việc này có thể tiến hành độc lập.
              </div>
            )}
          </div>

          {/* Nhóm 2: Công việc kế tiếp (Successors) */}
          <div>
            <div className="d-flex align-items-center justify-content-between mb-2 pb-1 border-bottom">
              <div className="fw-semibold text-secondary text-uppercase small d-flex align-items-center gap-1" style={{ fontSize: '11px', letterSpacing: '0.3px' }}>
                <CIcon icon={cilArrowRight} size="sm" className="text-secondary" />
                Công việc kế tiếp ({data.successors.length}) — Phải chờ việc này hoàn thành:
              </div>
              <span className="text-muted small" style={{ fontSize: '10px' }}>
                Bị chặn bởi công việc này
              </span>
            </div>

            {data.successors.length > 0 ? (
              <div className="d-flex flex-column gap-2">
                {data.successors.map((s) => (
                  <div
                    key={s.dependencyId}
                    className="p-2.5 px-3 border rounded-3 d-flex justify-content-between align-items-center bg-white shadow-xs"
                  >
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      <CIcon icon={cilArrowRight} size="sm" className="text-muted" />
                      <span className="fw-semibold text-dark small">{s.title}</span>
                      {renderStatus(s.status)}
                      {s.dueDate && (
                        <span className="text-muted small" style={{ fontSize: '10px' }}>
                          Hạn: {new Date(s.dueDate).toLocaleDateString('vi-VN')}
                        </span>
                      )}
                    </div>

                    {canEdit && (
                      <CButton
                        color="danger"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemove(s.dependencyId)}
                        title="Gỡ bỏ ràng buộc phụ thuộc này"
                        className="p-1 text-danger ms-2"
                      >
                        <CIcon icon={cilTrash} size="sm" />
                      </CButton>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 text-center bg-light rounded-2 text-muted small border border-dashed">
                Công việc này không chặn tiến độ của công việc nào khác trong dự án.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
