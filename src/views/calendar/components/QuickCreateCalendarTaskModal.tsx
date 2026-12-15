import React, { useEffect, useMemo, useState } from 'react'
import {
  CAlert,
  CButton,
  CFormCheck,
  CFormInput,
  CFormLabel,
  CFormSelect,
  CFormTextarea,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilCalendar, cilPlus } from '@coreui/icons'
import { format } from 'date-fns'
import { AlertTriangle } from 'lucide-react'
import toast from 'react-hot-toast'
import { ProjectMemberResponse, projectService } from 'src/services/projectService'
import taskService from 'src/services/taskService'
import { ProjectSummary } from 'src/types/ProjectType/project'

interface QuickCreateCalendarTaskModalProps {
  visible: boolean
  initialDate: Date | null
  projects: ProjectSummary[]
  defaultProjectId?: string
  onClose: () => void
  onCreated: () => void | Promise<void>
}

export const QuickCreateCalendarTaskModal: React.FC<QuickCreateCalendarTaskModalProps> = ({
  visible,
  initialDate,
  projects,
  defaultProjectId,
  onClose,
  onCreated,
}) => {
  const writableProjects = useMemo(
    () =>
      projects.filter((p) => {
        const st = String(p.status ?? '').toLowerCase()
        return st === 'planning' || st === 'active' || st === '1' || st === '2'
      }),
    [projects],
  )

  const [projectId, setProjectId] = useState('')
  const [boardId, setBoardId] = useState('')
  const [columnId, setColumnId] = useState('')
  const [columns, setColumns] = useState<Array<{ id: string; name: string }>>([])
  const [members, setMembers] = useState<Array<{ id: string; name: string; email: string }>>([])
  const [loadingProjectMeta, setLoadingProjectMeta] = useState(false)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<number>(2)
  const [startDate, setStartDate] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [assigneeIds, setAssigneeIds] = useState<string[]>([])

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Khởi tạo form mỗi khi mở modal
  useEffect(() => {
    if (!visible) return

    const dateStr = format(initialDate ?? new Date(), 'yyyy-MM-dd')
    setTitle('')
    setDescription('')
    setPriority(2)
    setStartDate(dateStr)
    setDueDate(dateStr)
    setAssigneeIds([])
    setError(null)

    const preferredProject =
      writableProjects.find((p) => p.id === defaultProjectId)?.id ??
      writableProjects[0]?.id ??
      ''
    setProjectId(preferredProject)
  }, [visible, initialDate, defaultProjectId, writableProjects])

  // Tải Board / Cột Todo / Thành viên khi đổi dự án
  useEffect(() => {
    if (!visible || !projectId) {
      setBoardId('')
      setColumnId('')
      setColumns([])
      setMembers([])
      return
    }

    let cancelled = false
    const loadMeta = async () => {
      try {
        setLoadingProjectMeta(true)
        setError(null)
        const [boards, rawMembers] = await Promise.all([
          projectService.getBoards(projectId),
          projectService.getProjectMembers(projectId).catch(() => [] as ProjectMemberResponse[]),
        ])

        if (cancelled) return

        const mappedMembers = (rawMembers ?? [])
          .map((m) => ({
            id: m.employeeId || m.id || '',
            name: m.name || 'Thành viên',
            email: m.email || '',
          }))
          .filter((m) => Boolean(m.id))
        setMembers(mappedMembers)

        const targetBoard = boards?.find((b) => b.isDefault) ?? boards?.[0]
        if (!targetBoard) {
          setBoardId('')
          setColumnId('')
          setColumns([])
          setError('Dự án này chưa có bảng Kanban để thêm công việc.')
          return
        }

        setBoardId(targetBoard.id)
        const boardDetail = await projectService.getBoard(projectId, targetBoard.id)
        if (cancelled) return

        const boardCols = (boardDetail?.columns ?? []).map((c: any) => ({
          id: c.id,
          name: c.name,
        }))
        setColumns(boardCols)
        setColumnId(boardCols[0]?.id ?? '')
      } catch (err: any) {
        if (!cancelled) {
          setError(
            err?.response?.data?.message ||
              'Không thể tải cấu hình bảng Kanban của dự án đã chọn.',
          )
        }
      } finally {
        if (!cancelled) setLoadingProjectMeta(false)
      }
    }

    void loadMeta()
    return () => {
      cancelled = true
    }
  }, [visible, projectId])

  const toggleAssignee = (id: string) => {
    setAssigneeIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!projectId) {
      setError('Vui lòng chọn dự án.')
      return
    }
    if (!boardId || !columnId) {
      setError('Không tìm thấy cột Kanban hợp lệ cho dự án đã chọn.')
      return
    }
    if (!title.trim()) {
      setError('Vui lòng nhập tiêu đề công việc.')
      return
    }
    if (startDate && dueDate && dueDate < startDate) {
      setError('Hạn hoàn thành không được nhỏ hơn ngày bắt đầu.')
      return
    }

    try {
      setSubmitting(true)
      setError(null)

      const created = await taskService.createTask({
        projectId,
        boardId,
        columnId,
        title: title.trim(),
        description: description.trim(),
        taskType: 1,
        priority,
        startDate: startDate ? `${startDate}T00:00:00Z` : null,
        dueDate: dueDate ? `${dueDate}T00:00:00Z` : null,
        storyPoint: 0,
        estimateHour: 0,
        assigneeIds,
        labelIds: [],
      })

      toast.success('Đã tạo công việc mới trên lịch!')
      if (created?.warnings && created.warnings.length > 0) {
        created.warnings.forEach((w) =>
          toast(w, {
            icon: <AlertTriangle size={16} className="text-warning flex-shrink-0" />,
          }),
        )
      }

      onClose()
      await onCreated()
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Không thể tạo công việc. Vui lòng kiểm tra lại ngày thực hiện hoặc quyền dự án.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <CModal visible={visible} onClose={onClose} alignment="center" size="lg">
      <form onSubmit={(e) => void handleSubmit(e)}>
        <CModalHeader>
          <CModalTitle className="d-flex align-items-center gap-2 fs-5 fw-bold">
            <CIcon icon={cilCalendar} className="text-primary" />
            <span>
              Tạo nhanh công việc
              {initialDate ? ` (${format(initialDate, 'dd/MM/yyyy')})` : ''}
            </span>
          </CModalTitle>
        </CModalHeader>

        <CModalBody className="p-4">
          {error && (
            <CAlert color="danger" className="py-2 small">
              {error}
            </CAlert>
          )}

          {writableProjects.length === 0 ? (
            <CAlert color="warning" className="mb-0">
              Hiện chưa có dự án nào ở trạng thái Đang lập kế hoạch hoặc Đang thực hiện để tạo công việc mới.
            </CAlert>
          ) : (
            <div className="row g-3">
              <div className="col-12 col-md-7">
                <CFormLabel className="fw-semibold small">
                  Dự án <span className="text-danger">*</span>
                </CFormLabel>
                <CFormSelect
                  value={projectId}
                  onChange={(e) => {
                    setProjectId(e.target.value)
                    setAssigneeIds([])
                  }}
                  style={{ minHeight: '38px' }}
                >
                  {writableProjects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.code ? `(${p.code})` : ''}
                    </option>
                  ))}
                </CFormSelect>
              </div>

              <div className="col-12 col-md-5">
                <CFormLabel className="fw-semibold small">Cột trạng thái ban đầu</CFormLabel>
                <CFormSelect
                  value={columnId}
                  onChange={(e) => setColumnId(e.target.value)}
                  disabled={loadingProjectMeta || columns.length === 0}
                  style={{ minHeight: '38px' }}
                >
                  {columns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </CFormSelect>
              </div>

              <div className="col-12">
                <CFormLabel className="fw-semibold small">
                  Tiêu đề công việc <span className="text-danger">*</span>
                </CFormLabel>
                <CFormInput
                  placeholder="Nhập tên đầu việc cần thực hiện..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  autoFocus
                  style={{ minHeight: '38px' }}
                />
              </div>

              <div className="col-12 col-sm-4">
                <CFormLabel className="fw-semibold small">Ngày bắt đầu</CFormLabel>
                <CFormInput
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  style={{ minHeight: '38px' }}
                />
              </div>

              <div className="col-12 col-sm-4">
                <CFormLabel className="fw-semibold small">Hạn hoàn thành</CFormLabel>
                <CFormInput
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  style={{ minHeight: '38px' }}
                />
              </div>

              <div className="col-12 col-sm-4">
                <CFormLabel className="fw-semibold small">Mức độ ưu tiên</CFormLabel>
                <CFormSelect
                  value={priority}
                  onChange={(e) => setPriority(Number(e.target.value))}
                  style={{ minHeight: '38px' }}
                >
                  <option value={3}>Cao</option>
                  <option value={2}>Trung bình</option>
                  <option value={1}>Thấp</option>
                </CFormSelect>
              </div>

              <div className="col-12">
                <CFormLabel className="fw-semibold small">Mô tả ngắn (tùy chọn)</CFormLabel>
                <CFormTextarea
                  rows={2}
                  placeholder="Ghi chú nội dung hoặc kết quả cần đạt..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="col-12">
                <CFormLabel className="fw-semibold small">
                  Giao cho thành viên ({assigneeIds.length} đã chọn)
                </CFormLabel>
                {loadingProjectMeta ? (
                  <div className="small text-secondary py-2">
                    <CSpinner size="sm" className="me-2" />
                    Đang tải danh sách thành viên dự án...
                  </div>
                ) : members.length === 0 ? (
                  <div className="small text-secondary">
                    Chưa có thành viên nào trong dự án này.
                  </div>
                ) : (
                  <div
                    className="p-2 rounded-2 border bg-light d-flex flex-wrap gap-3"
                    style={{ maxHeight: '130px', overflowY: 'auto' }}
                  >
                    {members.map((m) => (
                      <CFormCheck
                        key={m.id}
                        id={`qc-member-${m.id}`}
                        label={m.name}
                        checked={assigneeIds.includes(m.id)}
                        onChange={() => toggleAssignee(m.id)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </CModalBody>

        <CModalFooter>
          <CButton
            color="secondary"
            variant="outline"
            onClick={onClose}
            disabled={submitting}
            style={{ minHeight: '38px' }}
          >
            Hủy
          </CButton>
          <CButton
            type="submit"
            color="primary"
            disabled={submitting || loadingProjectMeta || writableProjects.length === 0}
            style={{ minHeight: '38px' }}
          >
            {submitting ? (
              <>
                <CSpinner size="sm" className="me-2" />
                Đang lưu...
              </>
            ) : (
              <>
                <CIcon icon={cilPlus} className="me-1" />
                Tạo công việc
              </>
            )}
          </CButton>
        </CModalFooter>
      </form>
    </CModal>
  )
}
