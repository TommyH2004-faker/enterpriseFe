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
import { addDays, format, parseISO } from 'date-fns'
import { AlertTriangle } from 'lucide-react'
import toast from 'react-hot-toast'
import { authStorage } from 'src/services/authStorage'
import { ProjectMemberResponse, projectService } from 'src/services/projectService'
import taskService from 'src/services/taskService'
import { ProjectSummary } from 'src/types/ProjectType/project'
import {
  canAssignMember,
  mapProjectMemberToAssigneeOption,
} from 'src/utils/taskAssigneePermissions'
import type { TaskAssigneeOption } from 'src/views/TaskDetail/components/TaskAssigneesSection'

interface QuickCreateCalendarTaskModalProps {
  visible: boolean
  initialDate: Date | null
  projects: ProjectSummary[]
  defaultProjectId?: string
  onClose: () => void
  onCreated: () => void | Promise<void>
}

const isInitialCreateColumn = (col: any): boolean => {
  const t = String(col?.columnType ?? '').trim().toLowerCase()
  const n = String(col?.name ?? '').trim().toLowerCase()
  if (t === 'done' || t === '4' || n.includes('hoàn thành') || n === 'done') return false
  if (t === 'review' || t === '3' || n.includes('review') || n.includes('duyệt')) return false
  return true
}

const toYmd = (iso?: string | null): string | null => {
  if (!iso) return null
  const s = String(iso).slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null
}

const formatViShort = (ymd: string | null): string => {
  if (!ymd) return 'Không giới hạn'
  const [y, m, d] = ymd.split('-')
  return `${d}/${m}/${y}`
}

const doesProjectCoverDate = (p: ProjectSummary, dateYmd: string): boolean => {
  const pStart = toYmd(p.startDate)
  const pEnd = toYmd(p.endDate)
  if (pStart && dateYmd < pStart) return false
  if (pEnd && dateYmd > pEnd) return false
  return true
}

const clampDatesToProject = (
  targetYmd: string,
  todayYmd: string,
  project?: ProjectSummary,
): { start: string; due: string; adjustedNote: string | null } => {
  let start = targetYmd
  let due = targetYmd < todayYmd ? todayYmd : targetYmd
  let adjusted = false

  const pStart = toYmd(project?.startDate)
  const pEnd = toYmd(project?.endDate)

  if (pStart && start < pStart) {
    start = pStart
    adjusted = true
  }
  if (pStart && due < pStart) {
    due = pStart
    adjusted = true
  }
  if (pEnd) {
    if (due > pEnd) {
      due = pEnd
      adjusted = true
    }
    if (start > pEnd) {
      start = pEnd
      adjusted = true
    }
  }
  if (due < start) {
    due = start
    adjusted = true
  }

  return {
    start,
    due,
    adjustedNote: adjusted
      ? `Đã tự động căn ngày theo khung thời gian của dự án (${formatViShort(pStart)} – ${formatViShort(pEnd)}).`
      : null,
  }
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

  const todayYmd = useMemo(() => format(new Date(), 'yyyy-MM-dd'), [])

  const [projectId, setProjectId] = useState('')
  const [boardId, setBoardId] = useState('')
  const [columnId, setColumnId] = useState('')
  const [columns, setColumns] = useState<Array<{ id: string; name: string }>>([])
  const [members, setMembers] = useState<TaskAssigneeOption[]>([])
  const [loadingProjectMeta, setLoadingProjectMeta] = useState(false)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<number>(2)
  const [startDate, setStartDate] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [dateHint, setDateHint] = useState<string | null>(null)
  const [assigneeIds, setAssigneeIds] = useState<string[]>([])

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const selectedProject = useMemo(
    () => writableProjects.find((p) => p.id === projectId),
    [writableProjects, projectId],
  )

  // Khởi tạo form mỗi khi mở modal: ưu tiên dự án đang lọc hoặc dự án có khung ngày bao phủ ngày vừa bấm
  useEffect(() => {
    if (!visible) return

    const clickedYmd = format(initialDate ?? new Date(), 'yyyy-MM-dd')
    setTitle('')
    setDescription('')
    setPriority(2)
    setAssigneeIds([])
    setError(null)

    const isNotExpired = (p: ProjectSummary) => {
      const pEnd = toYmd(p.endDate)
      return !pEnd || pEnd >= todayYmd
    }
    const defaultProj = writableProjects.find((p) => p.id === defaultProjectId)
    const coveringProj =
      (defaultProj && isNotExpired(defaultProj) && doesProjectCoverDate(defaultProj, clickedYmd)
        ? defaultProj
        : undefined) ??
      writableProjects.find((p) => isNotExpired(p) && doesProjectCoverDate(p, clickedYmd)) ??
      (defaultProj && isNotExpired(defaultProj) ? defaultProj : undefined) ??
      writableProjects.find((p) => isNotExpired(p)) ??
      defaultProj ??
      writableProjects[0]

    const chosenId = coveringProj?.id ?? ''
    setProjectId(chosenId)

    const clamped = clampDatesToProject(clickedYmd, todayYmd, coveringProj)
    setStartDate(clamped.start)
    setDueDate(clamped.due)
    setDateHint(clamped.adjustedNote)
  }, [visible, initialDate, defaultProjectId, writableProjects, todayYmd])

  // Tải Board / Cột Todo-InProgress / Thành viên được phép giao khi đổi dự án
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

        const currentUserId = authStorage.getCurrentUserId()
        const isCurrentUserAdmin = authStorage.isAdmin()
        const proj = writableProjects.find((p) => p.id === projectId)
        const mappedOptions = (rawMembers ?? [])
          .map(mapProjectMemberToAssigneeOption)
          .filter((m): m is TaskAssigneeOption => Boolean(m))

        const isCurrentUserManager =
          isCurrentUserAdmin ||
          Boolean(
            currentUserId &&
              proj?.managerId &&
              proj.managerId.toLowerCase() === currentUserId.toLowerCase(),
          ) ||
          mappedOptions.some(
            (m) =>
              (m.isProjectManager || m.isDepartmentManager) &&
              [m.id, m.userId, m.employeeId]
                .filter(Boolean)
                .some((id) => String(id).toLowerCase() === (currentUserId || '').toLowerCase()),
          )

        const assignable = mappedOptions.filter((m) =>
          canAssignMember(m, {
            currentUserId,
            isCurrentUserAdmin,
            isCurrentUserManager,
          }),
        )
        setMembers(assignable)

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

        const validCols = (boardDetail?.columns ?? [])
          .filter(isInitialCreateColumn)
          .map((c: any) => ({
            id: c.id,
            name: c.name,
          }))
        setColumns(validCols)
        setColumnId(validCols[0]?.id ?? '')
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
  }, [visible, projectId, writableProjects])

  const handleChangeProject = (nextProjectId: string) => {
    setProjectId(nextProjectId)
    setAssigneeIds([])
    const nextProj = writableProjects.find((p) => p.id === nextProjectId)
    const baseYmd = startDate || format(initialDate ?? new Date(), 'yyyy-MM-dd')
    const clamped = clampDatesToProject(baseYmd, todayYmd, nextProj)
    setStartDate(clamped.start)
    setDueDate(clamped.due)
    setDateHint(clamped.adjustedNote)
  }

  const applyDurationDays = (daysToAdd: number) => {
    const base = startDate || todayYmd
    let targetDue = format(addDays(parseISO(base), daysToAdd), 'yyyy-MM-dd')
    if (targetDue < todayYmd) targetDue = todayYmd
    const pEnd = toYmd(selectedProject?.endDate)
    if (pEnd && targetDue > pEnd) {
      targetDue = pEnd
    }
    setDueDate(targetDue)
  }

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
      setError('Không tìm thấy cột Cần làm / Đang thực hiện cho dự án đã chọn.')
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

  const projStartYmd = toYmd(selectedProject?.startDate)
  const projEndYmd = toYmd(selectedProject?.endDate)
  const maxAllowedDate = projEndYmd ?? undefined
  const isSelectedProjectExpired = Boolean(projEndYmd && projEndYmd < todayYmd)

  return (
    <CModal visible={visible} onClose={onClose} alignment="center" size="lg">
      <form onSubmit={(e) => void handleSubmit(e)}>
        <CModalHeader>
          <CModalTitle className="d-flex align-items-center gap-2 fs-5 fw-bold">
            <CIcon icon={cilCalendar} className="text-primary" />
            <span>
              Tạo nhanh công việc trên Lịch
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

          {isSelectedProjectExpired && !error && (
            <CAlert color="warning" className="py-2 small">
              <strong>Dự án đã quá hạn ({formatViShort(projEndYmd)}):</strong> Hệ thống tạm khóa
              tạo công việc mới. Vui lòng chọn dự án khác hoặc nhờ Quản lý dự án gia hạn dự án này
              trước.
            </CAlert>
          )}

          {dateHint && !error && !isSelectedProjectExpired && (
            <CAlert color="info" className="py-2 small">
              {dateHint}
            </CAlert>
          )}

          {writableProjects.length === 0 ? (
            <CAlert color="warning" className="mb-0">
              Hiện chưa có dự án nào đang hoạt động để tạo công việc mới.
            </CAlert>
          ) : (
            <div className="row g-3">
              <div className="col-12 col-md-7">
                <CFormLabel className="fw-semibold small">
                  Dự án <span className="text-danger">*</span>
                </CFormLabel>
                <CFormSelect
                  value={projectId}
                  onChange={(e) => handleChangeProject(e.target.value)}
                  style={{ minHeight: '38px' }}
                >
                  {writableProjects.map((p) => {
                    const s = formatViShort(toYmd(p.startDate))
                    const eYmd = toYmd(p.endDate)
                    const e = formatViShort(eYmd)
                    const expiredTag = eYmd && eYmd < todayYmd ? ' [Quá hạn — cần gia hạn]' : ''
                    return (
                      <option key={p.id} value={p.id}>
                        {p.name} {p.code ? `(${p.code})` : ''} — [{s} → {e}]{expiredTag}
                      </option>
                    )
                  })}
                </CFormSelect>
              </div>

              <div className="col-12 col-md-5">
                <CFormLabel className="fw-semibold small">Cột quy trình ban đầu</CFormLabel>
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
                  min={projStartYmd ?? undefined}
                  max={maxAllowedDate}
                  onChange={(e) => {
                    setStartDate(e.target.value)
                    setDateHint(null)
                  }}
                  style={{ minHeight: '38px' }}
                />
              </div>

              <div className="col-12 col-sm-4">
                <CFormLabel className="fw-semibold small">Hạn hoàn thành</CFormLabel>
                <CFormInput
                  type="date"
                  value={dueDate}
                  min={startDate && startDate > todayYmd ? startDate : projStartYmd && projStartYmd > todayYmd ? projStartYmd : todayYmd}
                  max={maxAllowedDate}
                  onChange={(e) => {
                    setDueDate(e.target.value)
                    setDateHint(null)
                  }}
                  style={{ minHeight: '38px' }}
                />
                <div className="d-flex flex-wrap gap-1 mt-1">
                  <button
                    type="button"
                    className="btn btn-light border btn-sm py-0 px-2"
                    style={{ fontSize: '11px' }}
                    onClick={() => applyDurationDays(0)}
                  >
                    Trong ngày
                  </button>
                  <button
                    type="button"
                    className="btn btn-light border btn-sm py-0 px-2"
                    style={{ fontSize: '11px' }}
                    onClick={() => applyDurationDays(2)}
                  >
                    +3 ngày
                  </button>
                  <button
                    type="button"
                    className="btn btn-light border btn-sm py-0 px-2"
                    style={{ fontSize: '11px' }}
                    onClick={() => applyDurationDays(6)}
                  >
                    +1 tuần
                  </button>
                </div>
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
                    Không có thành viên khả dụng để phân công trong dự án này.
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
            disabled={
              submitting ||
              loadingProjectMeta ||
              writableProjects.length === 0 ||
              isSelectedProjectExpired
            }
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
