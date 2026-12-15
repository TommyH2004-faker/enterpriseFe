import { createElement, useCallback, useEffect, useMemo, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import {
  addDays,
  addMonths,
  addWeeks,
  differenceInCalendarDays,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from 'date-fns'
import { vi } from 'date-fns/locale'
import toast from 'react-hot-toast'
import { PROJECT_REALTIME_CHANGED_EVENT } from 'src/hooks/useNotificationConnection'
import { authStorage } from 'src/services/authStorage'
import { aiResultCache } from 'src/utils/aiResultCache'
import { calendarService } from 'src/services/calendarService'
import { employeeService } from 'src/services/employeeService'
import { projectService, type ProjectMemberResponse } from 'src/services/projectService'
import taskService from 'src/services/taskService'
import { EmployeeResponse } from 'src/types/Employee'
import {
  CalendarAiSummaryResponseDto,
  CalendarMemberWorkloadDto,
  CalendarMetaDto,
  CalendarScopeMode,
  CalendarSummaryDto,
  CalendarTaskDto,
  CalendarTaskPriority,
  CalendarTaskStatus,
  CalendarViewMode,
} from 'src/types/calendar'
import { ProjectSummary } from 'src/types/ProjectType/project'
import type { TaskAssigneeOption } from 'src/views/TaskDetail/components/TaskAssigneesSection'
import {
  formatDisplayDate,
  priorityToNumber,
  QuickSummaryBucket,
  toDateKey,
} from '../calendarHelpers'

const INITIAL_META: CalendarMetaDto = {
  role: 'Employee',
  defaultView: 'week',
  defaultScope: 'mine',
  canCreate: false,
  canDragReschedule: false,
  canFilterByMember: false,
}

interface StoredCalendarPrefs {
  viewMode?: CalendarViewMode
  scopeMode?: CalendarScopeMode
}

const getCalendarPrefsKey = (): string => {
  const uid = authStorage.getCurrentUserId() || 'anonymous'
  return `etm_calendar_prefs_${uid}`
}

const readStoredCalendarPrefs = (): StoredCalendarPrefs | null => {
  try {
    const raw = localStorage.getItem(getCalendarPrefsKey())
    if (!raw) return null
    return JSON.parse(raw) as StoredCalendarPrefs
  } catch {
    return null
  }
}

const saveStoredCalendarPrefs = (prefs: StoredCalendarPrefs) => {
  try {
    localStorage.setItem(getCalendarPrefsKey(), JSON.stringify(prefs))
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }
}

export const useCalendarController = () => {
  const [meta, setMeta] = useState<CalendarMetaDto>(INITIAL_META)
  const [metaInitialized, setMetaInitialized] = useState(false)

  const [currentDate, setCurrentDate] = useState<Date>(() => new Date())
  const [viewMode, setViewMode] = useState<CalendarViewMode>('week')
  const [scopeMode, setScopeMode] = useState<CalendarScopeMode>('mine')
  const [includeCreatedByMe, setIncludeCreatedByMe] = useState(false)

  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [employees, setEmployees] = useState<EmployeeResponse[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState<string>('')
  const [selectedAssigneeId, setSelectedAssigneeId] = useState<string>('')
  const [unassignedOnly, setUnassignedOnly] = useState<boolean>(false)
  const [selectedStatus, setSelectedStatus] = useState<CalendarTaskStatus | ''>('')
  const [selectedPriority, setSelectedPriority] = useState<CalendarTaskPriority | ''>('')
  const [activeBucket, setActiveBucket] = useState<QuickSummaryBucket>(null)

  const [summary, setSummary] = useState<CalendarSummaryDto | null>(null)
  const [summaryLoading, setSummaryLoading] = useState<boolean>(true)
  const [tasks, setTasks] = useState<CalendarTaskDto[]>([])
  const [unscheduledTasks, setUnscheduledTasks] = useState<CalendarTaskDto[]>([])
  const [workloadRows, setWorkloadRows] = useState<CalendarMemberWorkloadDto[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [loadingUnscheduled, setLoadingUnscheduled] = useState<boolean>(false)
  const [loadingWorkload, setLoadingWorkload] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  // AI Summary Modal state
  const [aiModalVisible, setAiModalVisible] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const [aiSummaryData, setAiSummaryData] = useState<CalendarAiSummaryResponseDto | null>(null)
  const [aiCachedAt, setAiCachedAt] = useState<number | null>(null)

  // Full TaskDetailModal state
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)
  const [activeProjectId, setActiveProjectId] = useState<string>('')
  const [activeColumns, setActiveColumns] = useState<Array<{ id: string; name: string }>>([])
  const [activeMembers, setActiveMembers] = useState<TaskAssigneeOption[]>([])

  const bootstrapMetaAndSummary = useCallback(async () => {
    try {
      setSummaryLoading(true)
      const initialSummary = await calendarService.getCalendarSummary()
      const serverMeta = initialSummary.meta
      const stored = readStoredCalendarPrefs()

      let resolvedView: CalendarViewMode = serverMeta.defaultView
      if (stored?.viewMode) {
        if (stored.viewMode === 'workload' && !serverMeta.canFilterByMember) {
          resolvedView = serverMeta.defaultView
        } else if (['week', 'month', 'agenda', 'workload'].includes(stored.viewMode)) {
          resolvedView = stored.viewMode
        }
      }

      let resolvedScope: CalendarScopeMode = serverMeta.defaultScope
      if (stored?.scopeMode) {
        if (!serverMeta.canFilterByMember && stored.scopeMode === 'all') {
          resolvedScope = serverMeta.defaultScope
        } else if (serverMeta.canFilterByMember && stored.scopeMode === 'project') {
          resolvedScope = serverMeta.defaultScope
        } else if (['mine', 'project', 'all'].includes(stored.scopeMode)) {
          resolvedScope = stored.scopeMode
        }
      }

      setSummary(initialSummary)
      setMeta(serverMeta)
      setViewMode(resolvedView)
      setScopeMode(resolvedScope)
      setMetaInitialized(true)
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          'Không thể khởi tạo cấu hình lịch công việc. Vui lòng thử lại.',
      )
      setMetaInitialized(true)
    } finally {
      setSummaryLoading(false)
    }
  }, [])

  useEffect(() => {
    void bootstrapMetaAndSummary()
  }, [bootstrapMetaAndSummary])

  const handleChangeViewMode = useCallback(
    (nextView: CalendarViewMode) => {
      setViewMode(nextView)
      saveStoredCalendarPrefs({ viewMode: nextView, scopeMode })
    },
    [scopeMode],
  )

  const handleChangeScopeMode = useCallback(
    (nextScope: CalendarScopeMode) => {
      setScopeMode(nextScope)
      saveStoredCalendarPrefs({ viewMode, scopeMode: nextScope })
    },
    [viewMode],
  )

  useEffect(() => {
    void projectService
      .getProjects({ page: 1, pageSize: 200 })
      .then((res) =>
        setProjects(
          (res?.items || []).filter((p) => String(p.status).toLowerCase() !== 'cancelled'),
        ),
      )
      .catch(() => setProjects([]))
  }, [])

  useEffect(() => {
    if (!meta.canFilterByMember) return
    void employeeService
      .getEmployees({ includeInactive: false }, { skipAuthRedirect403: true })
      .then((list) => setEmployees(list ?? []))
      .catch(() => setEmployees([]))
  }, [meta.canFilterByMember])

  const dateWindow = useMemo(() => {
    if (viewMode === 'week' || viewMode === 'workload') {
      return {
        start: startOfWeek(currentDate, { weekStartsOn: 1 }),
        end: endOfWeek(currentDate, { weekStartsOn: 1 }),
      }
    }
    const mStart = startOfMonth(currentDate)
    const mEnd = endOfMonth(currentDate)
    return {
      start: startOfWeek(mStart, { weekStartsOn: 1 }),
      end: endOfWeek(mEnd, { weekStartsOn: 1 }),
    }
  }, [currentDate, viewMode])

  const days = useMemo(
    () => eachDayOfInterval({ start: dateWindow.start, end: dateWindow.end }),
    [dateWindow],
  )

  const loadAllCalendarData = useCallback(
    async (silent = false) => {
      if (!metaInitialized) return

      try {
        if (!silent) {
          setLoading(true)
          setLoadingUnscheduled(true)
        }
        setError(null)

        const startStr = format(dateWindow.start, 'yyyy-MM-dd')
        const endStr = format(dateWindow.end, 'yyyy-MM-dd')
        const effectiveUnassigned = unassignedOnly || activeBucket === 'unassigned'

        const summaryPromise = calendarService.getCalendarSummary({
          scope: scopeMode,
          projectId: selectedProjectId || undefined,
          assigneeId: meta.canFilterByMember ? selectedAssigneeId || undefined : undefined,
          includeCreatedByMe: scopeMode === 'mine' ? includeCreatedByMe : false,
        })

        if (viewMode === 'workload' && meta.canFilterByMember) {
          if (!silent) setLoadingWorkload(true)
          const [workloadRes, summaryRes] = await Promise.all([
            calendarService.getCalendarWorkload({
              startDate: startStr,
              endDate: endStr,
              projectId: selectedProjectId || undefined,
              status: selectedStatus || undefined,
              priority: selectedPriority || undefined,
            }),
            summaryPromise,
          ])
          setMeta(workloadRes.meta)
          setWorkloadRows(workloadRes.rows)
          setSummary(summaryRes)
          setLoadingWorkload(false)
          return
        }

        const [tasksRes, summaryRes, unscheduledRes] = await Promise.all([
          calendarService.getCalendarTasks({
            startDate: startStr,
            endDate: endStr,
            scope: scopeMode,
            projectId: selectedProjectId || undefined,
            assigneeId: meta.canFilterByMember ? selectedAssigneeId || undefined : undefined,
            status: selectedStatus || undefined,
            priority: selectedPriority || undefined,
            includeCreatedByMe: scopeMode === 'mine' ? includeCreatedByMe : false,
            unassignedOnly: effectiveUnassigned || undefined,
          }),
          summaryPromise,
          calendarService.getUnscheduledTasks({
            scope: scopeMode,
            projectId: selectedProjectId || undefined,
            assigneeId: meta.canFilterByMember ? selectedAssigneeId || undefined : undefined,
            status: selectedStatus || undefined,
            priority: selectedPriority || undefined,
            includeCreatedByMe: scopeMode === 'mine' ? includeCreatedByMe : false,
            unassignedOnly: effectiveUnassigned || undefined,
          }),
        ])

        setMeta(tasksRes.meta)
        setTasks(tasksRes.items)
        setSummary(summaryRes)
        setUnscheduledTasks(unscheduledRes.items)
      } catch (err: any) {
        if (!silent) {
          setError(
            err?.response?.data?.message ||
              err?.message ||
              'Không thể tải dữ liệu lịch công việc. Vui lòng thử lại.',
          )
        }
      } finally {
        setLoading(false)
        setLoadingUnscheduled(false)
        setLoadingWorkload(false)
      }
    },
    [
      metaInitialized,
      dateWindow.start,
      dateWindow.end,
      viewMode,
      scopeMode,
      selectedProjectId,
      selectedAssigneeId,
      selectedStatus,
      selectedPriority,
      includeCreatedByMe,
      unassignedOnly,
      activeBucket,
      meta.canFilterByMember,
    ],
  )

  useEffect(() => {
    void loadAllCalendarData(false)
  }, [loadAllCalendarData])

  // Tự động làm mới ngầm khi có thay đổi Realtime trong dự án
  useEffect(() => {
    let debounceTimer: number | null = null
    const handleRealtime = () => {
      if (debounceTimer) window.clearTimeout(debounceTimer)
      debounceTimer = window.setTimeout(() => {
        void loadAllCalendarData(true)
      }, 350)
    }
    window.addEventListener(PROJECT_REALTIME_CHANGED_EVENT, handleRealtime)
    return () => {
      if (debounceTimer) window.clearTimeout(debounceTimer)
      window.removeEventListener(PROJECT_REALTIME_CHANGED_EVENT, handleRealtime)
    }
  }, [loadAllCalendarData])

  const loadAiSummary = useCallback(async (forceRefresh = false) => {
    const startStr = format(dateWindow.start, 'yyyy-MM-dd')
    const endStr = format(dateWindow.end, 'yyyy-MM-dd')
    const effectiveAssignee = meta.canFilterByMember ? selectedAssigneeId || '' : ''
    const effectiveCreatedByMe = scopeMode === 'mine' ? includeCreatedByMe : false
    const cacheKey = `calendar-summary:${startStr}:${endStr}:${scopeMode}:${selectedProjectId || 'all'}:${effectiveAssignee || 'all'}:${effectiveCreatedByMe ? '1' : '0'}`

    setAiModalVisible(true)
    setAiError(null)

    if (!forceRefresh) {
      const cached = aiResultCache.get<CalendarAiSummaryResponseDto>(cacheKey)
      if (cached) {
        setAiSummaryData(cached.data)
        setAiCachedAt(cached.savedAt)
        setAiLoading(false)
        return
      }
    }

    try {
      setAiLoading(true)
      const data = await calendarService.getCalendarAiSummary({
        startDate: startStr,
        endDate: endStr,
        scope: scopeMode,
        projectId: selectedProjectId || undefined,
        assigneeId: effectiveAssignee || undefined,
        includeCreatedByMe: effectiveCreatedByMe,
      })
      const saved = aiResultCache.set(cacheKey, data)
      setAiSummaryData(data)
      setAiCachedAt(saved.savedAt)
    } catch (err: any) {
      setAiError(
        err?.response?.data?.message ||
          err?.message ||
          'Không thể tổng hợp dữ liệu AI lúc này. Vui lòng thử lại.',
      )
    } finally {
      setAiLoading(false)
    }
  }, [
    dateWindow.start,
    dateWindow.end,
    scopeMode,
    selectedProjectId,
    selectedAssigneeId,
    includeCreatedByMe,
    meta.canFilterByMember,
  ])

  const displayedTasks = useMemo(() => {
    if (!activeBucket) return tasks
    if (activeBucket === 'overdue') {
      return tasks.filter((t) => t.isOverdue && t.status !== 'Done')
    }
    if (activeBucket === 'today') {
      const todayKey = format(new Date(), 'yyyy-MM-dd')
      return tasks.filter((t) => {
        if (t.status === 'Done') return false
        const s = toDateKey(t.startDate) ?? toDateKey(t.dueDate)
        const e = toDateKey(t.dueDate) ?? toDateKey(t.startDate)
        if (!s || !e) return false
        return s <= todayKey && e >= todayKey
      })
    }
    if (activeBucket === 'thisWeek') {
      const wStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd')
      const wEnd = format(endOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd')
      return tasks.filter((t) => {
        if (t.status === 'Done') return false
        const s = toDateKey(t.startDate) ?? toDateKey(t.dueDate)
        const e = toDateKey(t.dueDate) ?? toDateKey(t.startDate)
        if (!s || !e) return false
        return s <= wEnd && e >= wStart
      })
    }
    return tasks
  }, [tasks, activeBucket])

  const overdueTasksForPanel = useMemo(
    () => tasks.filter((t) => t.isOverdue && t.status !== 'Done'),
    [tasks],
  )

  const handleSelectBucket = (bucket: QuickSummaryBucket) => {
    setActiveBucket(bucket)
    if (bucket && viewMode === 'workload') {
      handleChangeViewMode(meta.defaultView)
    }
    if (bucket === 'today' || bucket === 'thisWeek') {
      setCurrentDate(new Date())
    }
    if (bucket === 'unassigned') {
      setUnassignedOnly(true)
      setSelectedAssigneeId('')
    } else {
      setUnassignedOnly(false)
    }
  }

  const handleClearAllFilters = () => {
    setSelectedProjectId('')
    setSelectedAssigneeId('')
    setUnassignedOnly(false)
    setSelectedStatus('')
    setSelectedPriority('')
    setActiveBucket(null)
    setIncludeCreatedByMe(false)
  }

  const handleDropReschedule = async (
    task: CalendarTaskDto,
    sourceDateKey: string,
    targetDateKey: string,
  ) => {
    if (!meta.canDragReschedule || !task.canEdit) return

    const deltaDays = differenceInCalendarDays(parseISO(targetDateKey), parseISO(sourceDateKey))
    if (deltaDays === 0) return

    const origStartKey = toDateKey(task.startDate)
    const origDueKey = toDateKey(task.dueDate)

    let nextStartKey: string | null = origStartKey
    let nextDueKey: string | null = origDueKey

    if (origStartKey && origDueKey) {
      nextStartKey = format(addDays(parseISO(origStartKey), deltaDays), 'yyyy-MM-dd')
      nextDueKey = format(addDays(parseISO(origDueKey), deltaDays), 'yyyy-MM-dd')
    } else if (origDueKey) {
      nextDueKey = targetDateKey
    } else if (origStartKey) {
      nextStartKey = targetDateKey
    } else {
      nextStartKey = targetDateKey
      nextDueKey = targetDateKey
    }

    const nextStartIso = nextStartKey ? `${nextStartKey}T00:00:00Z` : null
    const nextDueIso = nextDueKey ? `${nextDueKey}T00:00:00Z` : null

    const previousTasks = tasks
    setTasks((prev) =>
      prev.map((item) =>
        item.id === task.id
          ? { ...item, startDate: nextStartIso, dueDate: nextDueIso }
          : item,
      ),
    )

    try {
      const res = await taskService.updateTask(task.id, {
        title: task.title,
        description: task.description ?? '',
        priority: priorityToNumber(task.priority),
        startDate: nextStartIso,
        dueDate: nextDueIso,
      })

      toast.success(
        `Đã dời lịch "${task.title}" sang ${formatDisplayDate(nextDueIso ?? nextStartIso)}`,
      )
      if (res?.warnings && res.warnings.length > 0) {
        res.warnings.forEach((w) =>
          toast(w, {
            icon: createElement(AlertTriangle, {
              size: 16,
              className: 'text-warning flex-shrink-0',
            }),
          }),
        )
      }

      await loadAllCalendarData(true)
    } catch (err: any) {
      setTasks(previousTasks)
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          'Không thể dời ngày công việc này. Đã khôi phục lại lịch cũ.',
      )
    }
  }

  const handleOpenFullDetail = async (task: CalendarTaskDto) => {
    setActiveTaskId(task.id)
    setActiveProjectId(task.projectId)
    setActiveColumns([])
    setActiveMembers([])

    try {
      const [membersRaw, boards] = await Promise.all([
        projectService.getProjectMembers(task.projectId).catch(() => [] as ProjectMemberResponse[]),
        task.boardId ? Promise.resolve([]) : projectService.getBoards(task.projectId).catch(() => []),
      ])

      const mappedMembers: TaskAssigneeOption[] = (membersRaw ?? [])
        .map((m: ProjectMemberResponse) => ({
          id: m.id || m.employeeId || '',
          name: m.name || 'Thành viên',
          email: m.email || '',
        }))
        .filter((m) => Boolean(m.id))
      setActiveMembers(mappedMembers)

      const boardId = task.boardId || boards?.[0]?.id
      if (boardId) {
        const boardDetail = await projectService.getBoard(task.projectId, boardId).catch(() => null)
        setActiveColumns(
          (boardDetail?.columns ?? []).map((c: any) => ({ id: c.id, name: c.name })),
        )
      } else {
        const detail = await taskService.getTaskDetail(task.id).catch(() => null)
        if (detail?.boardId) {
          const boardDetail = await projectService
            .getBoard(task.projectId, detail.boardId)
            .catch(() => null)
          setActiveColumns(
            (boardDetail?.columns ?? []).map((c: any) => ({ id: c.id, name: c.name })),
          )
        }
      }
    } catch {
      // TaskDetailModal tự xử lý trạng thái bên trong
    }
  }

  const handlePrevPeriod = () => {
    if (viewMode === 'week' || viewMode === 'workload') setCurrentDate((d) => subWeeks(d, 1))
    else setCurrentDate((d) => subMonths(d, 1))
  }

  const handleNextPeriod = () => {
    if (viewMode === 'week' || viewMode === 'workload') setCurrentDate((d) => addWeeks(d, 1))
    else setCurrentDate((d) => addMonths(d, 1))
  }

  const periodLabel = useMemo(() => {
    if (viewMode === 'week' || viewMode === 'workload') {
      return `${format(dateWindow.start, 'dd/MM')} – ${format(dateWindow.end, 'dd/MM/yyyy')}`
    }
    return format(currentDate, 'MMMM yyyy', { locale: vi })
  }, [currentDate, dateWindow, viewMode])

  return {
    meta,
    currentDate,
    setCurrentDate,
    viewMode,
    handleChangeViewMode,
    scopeMode,
    handleChangeScopeMode,
    includeCreatedByMe,
    setIncludeCreatedByMe,
    projects,
    employees,
    selectedProjectId,
    setSelectedProjectId,
    selectedAssigneeId,
    setSelectedAssigneeId,
    unassignedOnly,
    setUnassignedOnly,
    selectedStatus,
    setSelectedStatus,
    selectedPriority,
    setSelectedPriority,
    activeBucket,
    setActiveBucket,
    handleSelectBucket,
    handleClearAllFilters,
    summary,
    summaryLoading,
    displayedTasks,
    overdueTasksForPanel,
    unscheduledTasks,
    workloadRows,
    loading,
    loadingUnscheduled,
    loadingWorkload,
    error,
    days,
    periodLabel,
    loadAllCalendarData,
    handlePrevPeriod,
    handleNextPeriod,
    handleDropReschedule,
    // AI Summary
    aiModalVisible,
    setAiModalVisible,
    aiLoading,
    aiError,
    aiSummaryData,
    aiCachedAt,
    loadAiSummary,
    // TaskDetailModal
    activeTaskId,
    setActiveTaskId,
    activeProjectId,
    activeColumns,
    setActiveColumns,
    activeMembers,
    setActiveMembers,
    handleOpenFullDetail,
  }
}
