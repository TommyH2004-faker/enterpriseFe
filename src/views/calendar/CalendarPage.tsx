import React, { useEffect, useState } from 'react'
import {
  CBadge,
  CButton,
  CCard,
  CCardBody,
  CCardHeader,
  CCol,
  CFormCheck,
  CFormSelect,
  CRow,
  CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilArrowLeft, cilArrowRight, cilCalendar, cilFilter, cilWarning } from '@coreui/icons'
import {
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  format,
} from 'date-fns'
import { vi } from 'date-fns/locale'
import { calendarService } from 'src/services/calendarService'
import { projectService, type ProjectMemberResponse } from 'src/services/projectService'
import taskService from 'src/services/taskService'
import { CalendarTaskDto } from 'src/types/calendar'
import { ProjectSummary } from 'src/types/ProjectType/project'
import type { TaskAssigneeOption } from 'src/views/TaskDetail/components/TaskAssigneesSection'
import { TaskDetailModal } from 'src/views/TaskDetail/components/TaskDetailModal'

export const CalendarPage: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [tasks, setTasks] = useState<CalendarTaskDto[]>([])
  const [loading, setLoading] = useState(false)
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState<string>('')
  const [onlyMine, setOnlyMine] = useState(false)

  // TaskDetailModal state (S15b: nạp đầy đủ columns và members của dự án chứa task)
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)
  const [activeProjectId, setActiveProjectId] = useState<string>('')
  const [activeColumns, setActiveColumns] = useState<Array<{ id: string; name: string }>>([])
  const [activeMembers, setActiveMembers] = useState<TaskAssigneeOption[]>([])

  const handleOpenTask = async (task: CalendarTaskDto) => {
    setActiveTaskId(task.id)
    setActiveProjectId(task.projectId)
    setActiveColumns([])
    setActiveMembers([])

    try {
      const [detail, membersRaw, boards] = await Promise.all([
        taskService.getTaskDetail(task.id).catch(() => null),
        projectService.getProjectMembers(task.projectId).catch(() => [] as ProjectMemberResponse[]),
        projectService.getBoards(task.projectId).catch(() => []),
      ])

      const mappedMembers: TaskAssigneeOption[] = (membersRaw ?? [])
        .map((m: ProjectMemberResponse) => ({
          id: m.id || (m as any).employeeId || '',
          name: m.name || (m as any).fullName || 'Thành viên',
          email: m.email || '',
        }))
        .filter((m) => Boolean(m.id))
      setActiveMembers(mappedMembers)

      const boardId = detail?.boardId || boards?.[0]?.id
      if (boardId) {
        const boardDetail = await projectService.getBoard(task.projectId, boardId).catch(() => null)
        const cols = (boardDetail?.columns ?? []).map((c: any) => ({
          id: c.id,
          name: c.name,
        }))
        setActiveColumns(cols)
      }
    } catch {
      // Giữ modal mở ngay cả khi không nạp được metadata phụ
    }
  }

  // Load project list for dropdown filter
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const res = await projectService.getProjects()
        setProjects(res.items || [])
      } catch {
        // ignore
      }
    }
    void fetchProjects()
  }, [])

  // Load calendar tasks
  const loadCalendarTasks = async () => {
    try {
      setLoading(true)
      const monthStart = startOfMonth(currentDate)
      const monthEnd = endOfMonth(currentDate)
      const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 })
      const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 })

      const data = await calendarService.getCalendarTasks({
        startDate: gridStart.toISOString(),
        endDate: gridEnd.toISOString(),
        projectId: selectedProjectId || undefined,
        onlyMine,
      })
      setTasks(data)
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadCalendarTasks()
  }, [currentDate, selectedProjectId, onlyMine])

  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1))
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1))
  const today = () => setCurrentDate(new Date())

  // Grid calculation
  const monthStart = startOfMonth(currentDate)
  const monthEnd = endOfMonth(currentDate)
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 })
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 })
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd })

  const getTasksForDay = (day: Date) => {
    return tasks.filter((t) => {
      if (t.dueDate && isSameDay(new Date(t.dueDate), day)) return true
      if (t.startDate && isSameDay(new Date(t.startDate), day)) return true
      // S15a: Task không có cả StartDate và DueDate -> hiển thị theo createdAt khớp điều kiện lọc BE
      if (!t.startDate && !t.dueDate && t.createdAt && isSameDay(new Date(t.createdAt), day)) return true
      return false
    })
  }

  const renderPriorityBadge = (priority: number) => {
    if (priority === 3) return <CBadge color="danger">Cao</CBadge>
    if (priority === 2) return <CBadge color="warning">TB</CBadge>
    return <CBadge color="secondary">Thấp</CBadge>
  }

  return (
    <div className="calendar-page p-3">
      <CCard className="shadow-sm border-0 mb-3">
        <CCardHeader className="bg-white py-3 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div className="d-flex align-items-center gap-2">
            <CIcon icon={cilCalendar} size="lg" className="text-primary" />
            <h4 className="mb-0 fw-bold text-dark">Lịch công việc (Calendar View)</h4>
          </div>

          {/* Navigation */}
          <div className="d-flex align-items-center gap-2">
            <CButton color="light" size="sm" onClick={prevMonth}>
              <CIcon icon={cilArrowLeft} size="sm" />
            </CButton>
            <span className="fw-bold fs-6 text-dark px-2 text-capitalize" style={{ minWidth: '160px', textAlign: 'center' }}>
              {format(currentDate, 'MMMM yyyy', { locale: vi })}
            </span>
            <CButton color="light" size="sm" onClick={nextMonth}>
              <CIcon icon={cilArrowRight} size="sm" />
            </CButton>
            <CButton color="primary" variant="outline" size="sm" onClick={today}>
              Hôm nay
            </CButton>
          </div>

          {/* Filters */}
          <div className="d-flex align-items-center gap-3">
            <div className="d-flex align-items-center gap-1" style={{ minWidth: '220px' }}>
              <CIcon icon={cilFilter} size="sm" className="text-muted" />
              <CFormSelect
                size="sm"
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
              >
                <option value="">-- Tất cả dự án --</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </CFormSelect>
            </div>
            <CFormCheck
              id="onlyMineCheck"
              label="Việc của tôi"
              checked={onlyMine}
              onChange={(e) => setOnlyMine(e.target.checked)}
              className="small fw-semibold text-dark mb-0"
            />
          </div>
        </CCardHeader>

        <CCardBody className="p-0">
          {loading && (
            <div className="text-center py-5">
              <CSpinner color="primary" />
            </div>
          )}

          {!loading && (
            <div className="calendar-grid">
              {/* Day header */}
              <div className="d-grid text-center fw-bold bg-light py-2 text-muted border-bottom" style={{ gridTemplateColumns: 'repeat(7, 1fr)' }}>
                <div>Thứ Hai</div>
                <div>Thứ Ba</div>
                <div>Thứ Tư</div>
                <div>Thứ Năm</div>
                <div>Thứ Sáu</div>
                <div>Thứ Bảy</div>
                <div>Chủ Nhật</div>
              </div>

              {/* Day cells */}
              <div
                className="d-grid"
                style={{
                  gridTemplateColumns: 'repeat(7, 1fr)',
                  minHeight: '650px',
                }}
              >
                {days.map((day) => {
                  const dayTasks = getTasksForDay(day)
                  const isCurrentMonth = isSameMonth(day, currentDate)
                  const isToday = isSameDay(day, new Date())

                  return (
                    <div
                      key={day.toISOString()}
                      className={`p-2 border-end border-bottom d-flex flex-column ${
                        isCurrentMonth ? 'bg-white' : 'bg-light bg-opacity-50 text-muted'
                      } ${isToday ? 'border-primary border-2' : ''}`}
                      style={{ minHeight: '120px' }}
                    >
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span
                          className={`small fw-bold px-2 py-0 rounded-circle ${
                            isToday ? 'bg-primary text-white' : ''
                          }`}
                        >
                          {format(day, 'd')}
                        </span>
                        {dayTasks.length > 0 && (
                          <span className="badge bg-secondary rounded-pill" style={{ fontSize: '10px' }}>
                            {dayTasks.length} việc
                          </span>
                        )}
                      </div>

                      <div className="d-flex flex-column gap-1 overflow-auto" style={{ maxHeight: '100px' }}>
                        {dayTasks.map((t) => (
                          <div
                            key={t.id}
                            onClick={() => void handleOpenTask(t)}
                            className={`p-1 rounded small text-truncate shadow-xs cursor-pointer border ${
                              t.isOverdue
                                ? 'bg-danger bg-opacity-10 border-danger text-danger fw-semibold'
                                : 'bg-light border-light text-dark'
                            }`}
                            style={{ cursor: 'pointer', fontSize: '11px' }}
                            title={`${t.title} (${t.projectName})`}
                          >
                            <div className="d-flex align-items-center gap-1">
                              {t.isOverdue && <CIcon icon={cilWarning} size="sm" className="text-danger" />}
                              <span className="text-truncate">{t.title}</span>
                            </div>
                            <div className="d-flex justify-content-between align-items-center mt-1" style={{ fontSize: '9px' }}>
                              <span className="text-muted text-truncate" style={{ maxWidth: '70px' }}>
                                {t.projectName}
                              </span>
                              {renderPriorityBadge(t.priority)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </CCardBody>
      </CCard>

      {/* TaskDetailModal when clicked */}
      {activeTaskId && (
        <TaskDetailModal
          visible={Boolean(activeTaskId)}
          taskId={activeTaskId}
          projectId={activeProjectId}
          columns={activeColumns}
          members={activeMembers}
          onClose={() => {
            setActiveTaskId(null)
            setActiveColumns([])
            setActiveMembers([])
          }}
          onChanged={() => void loadCalendarTasks()}
        />
      )}
    </div>
  )
}

export default CalendarPage
