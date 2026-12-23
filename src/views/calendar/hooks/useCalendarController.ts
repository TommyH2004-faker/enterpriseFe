import { createElement, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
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
  CalendarRelationFilter,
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
  isTaskUnassigned,
  matchesCalendarRoleScope,
  normalizePriority,
  normalizeStatus,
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

const normalizeVietnamese = (value: string): string =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')

export const useCalendarController = () => {
  const [searchParams] = useSearchParams()
  const urlProjectId = searchParams.get('projectId')?.trim() || ''
  const urlScope = searchParams.get('scope')?.trim().toLowerCase() || ''

  const [meta, setMeta] = useState<CalendarMetaDto>(INITIAL_META)
  const [metaInitialized, setMetaInitialized] = useState(false)

  const [currentDate, setCurrentDate] = useState<Date>(() => new Date())
  const [viewMode, setViewMode] = useState<CalendarViewMode>('week')
  const [scopeMode, setScopeMode] = useState<CalendarScopeMode>('mine')
  const [includeCreatedByMe, setIncludeCreatedByMe] = useState(false)
  const [searchQuery, setSearchQuery] = useState<string>('')

  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [employees, setEmployees] = useState<EmployeeResponse[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState<string>(() => urlProjectId)
  const [selectedAssigneeId, setSelectedAssigneeId] = useState<string>('')
  const [unassignedOnly, setUnassignedOnly] = useState<boolean>(false)
  const [selectedStatus, setSelectedStatus] = useState<CalendarTaskStatus | ''>('')
  const [selectedPriority, setSelectedPriority] = useState<CalendarTaskPriority | ''>('')
  const [relationFilter, setRelationFilter] = useState<CalendarRelationFilter>(null)
  const [overdueGridFilter, setOverdueGridFilter] = useState<boolean>(false)
  const [activeBucket, setActiveBucket] = useState<QuickSummaryBucket>(null)

  const [rawSummary, setRawSummary] = useState<CalendarSummaryDto | null>(null)
  const [summaryLoading, setSummaryLoading] = useState<boolean>(true)
  const [tasks, setTasks] = useState<CalendarTaskDto[]>([])
  const [allOverdueTasks, setAllOverdueTasks] = useState<CalendarTaskDto[]>([])
  const [allUnscheduledTasks, setAllUnscheduledTasks] = useState<CalendarTaskDto[]>([])
  const [thisWeekSnapshotTasks, setThisWeekSnapshotTasks] = useState<CalendarTaskDto[] | null>(
    null,
  )
  const [workloadRows, setWorkloadRows] = useState<CalendarMemberWorkloadDto[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [loadingUnscheduled, setLoadingUnscheduled] = useState<boolean>(false)
  const [loadingWorkload, setLoadingWorkload] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  const hasLoadedGridOnceRef = useRef(false)
  const hasLoadedWorkloadOnceRef = useRef(false)
  const hasLoadedAttentionOnceRef = useRef(false)
  const periodReqSeqRef = useRef(0)
  const summaryReqSeqRef = useRef(0)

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
      if (urlProjectId) {
        if (urlScope === 'mine') {
          resolvedScope = 'mine'
        } else {
          resolvedScope = serverMeta.canFilterByMember ? 'all' : 'project'
        }
        setSelectedProjectId(urlProjectId)
      } else if (stored?.scopeMode) {
        if (!serverMeta.canFilterByMember && stored.scopeMode === 'all') {
          resolvedScope = serverMeta.defaultScope
        } else if (serverMeta.canFilterByMember && stored.scopeMode === 'project') {
          resolvedScope = serverMeta.defaultScope
        } else if (['mine', 'project', 'all'].includes(stored.scopeMode)) {
          resolvedScope = stored.scopeMode
        }
      }

      setRawSummary(initialSummary)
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
  }, [urlProjectId, urlScope])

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
      setRelationFilter(null)
      saveStoredCalendarPrefs({ viewMode, scopeMode: nextScope })
    },
    [viewMode],
  )

  const handleSelectAllScope = useCallback(() => {
    const widerScope: CalendarScopeMode = meta.canFilterByMember ? 'all' : 'project'
    setScopeMode(widerScope)
    setRelationFilter(null)
    saveStoredCalendarPrefs({ viewMode, scopeMode: widerScope })
  }, [meta.canFilterByMember, viewMode])

  const handleToggleRelationFilter = useCallback(
    (target: Exclude<CalendarRelationFilter, null>) => {
      const widerScope: CalendarScopeMode = meta.canFilterByMember ? 'all' : 'project'

      if (target === 'assignedToMe') {
        const isCurrentlyMineOnly =
          relationFilter === 'assignedToMe' ||
          (scopeMode === 'mine' && relationFilter === null)
        if (isCurrentlyMineOnly) {
          setScopeMode(widerScope)
          setRelationFilter(null)
          saveStoredCalendarPrefs({ viewMode, scopeMode: widerScope })
          return
        }
        setScopeMode('mine')
        setRelationFilter(null)
        saveStoredCalendarPrefs({ viewMode, scopeMode: 'mine' })
        return
      }

      if (target === 'delegatedByMe') {
        setRelationFilter((prev) => (prev === 'delegatedByMe' ? null : 'delegatedByMe'))
        return
      }

      // target === 'colleague'
      if (relationFilter === 'colleague') {
        setRelationFilter(null)
        return
      }
      if (scopeMode === 'mine') {
        setScopeMode(widerScope)
        saveStoredCalendarPrefs({ viewMode, scopeMode: widerScope })
      }
      setRelationFilter('colleague')
    },
    [meta.canFilterByMember, relationFilter, scopeMode, viewMode],
  )

  const handleToggleStatusFilter = useCallback((status: CalendarTaskStatus) => {
    setSelectedStatus((prev) => {
      const next = prev === status ? '' : status
      if (next === 'Done') {
        setOverdueGridFilter(false)
      }
      return next
    })
  }, [])

  const handleTogglePriorityFilter = useCallback((priority: CalendarTaskPriority) => {
    setSelectedPriority((prev) => (prev === priority ? '' : priority))
  }, [])

  const handleToggleOverdueGridFilter = useCallback(() => {
    setOverdueGridFilter((prev) => {
      const next = !prev
      if (next) {
        setSelectedStatus((curStatus) => (curStatus === 'Done' ? '' : curStatus))
      }
      return next
    })
  }, [])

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

  const isWorkloadMode = viewMode === 'workload' && meta.canFilterByMember
  const startStr = useMemo(() => format(dateWindow.start, 'yyyy-MM-dd'), [dateWindow.start])
  const endStr = useMemo(() => format(dateWindow.end, 'yyyy-MM-dd'), [dateWindow.end])

  const loadPeriodTasks = useCallback(
    async (silent = false) => {
      if (!metaInitialized) return
      const reqId = ++periodReqSeqRef.current

      try {
        setError(null)
        const effectiveAssigneeId = meta.canFilterByMember
          ? selectedAssigneeId || undefined
          : undefined

        if (isWorkloadMode) {
          if (!silent && !hasLoadedWorkloadOnceRef.current) {
            setLoadingWorkload(true)
          }
          const workloadRes = await calendarService.getCalendarWorkload({
            startDate: startStr,
            endDate: endStr,
            projectId: selectedProjectId || undefined,
            status: selectedStatus || undefined,
            priority: selectedPriority || undefined,
          })
          if (reqId !== periodReqSeqRef.current) return
          hasLoadedWorkloadOnceRef.current = true
          setMeta(workloadRes.meta)
          setWorkloadRows(workloadRes.rows)
          return
        }

        if (!silent && !hasLoadedGridOnceRef.current) {
          setLoading(true)
        }

        // Luôn nạp trọn tập công việc trong phạm vi dự án được phép của kỳ hiện tại
        // để chuyển đổi Tôi làm / Tôi giao / Đồng nghiệp / Cả dự án / Trạng thái / Ưu tiên mượt tức thì 0ms, không nháy bảng
        const fetchScope: CalendarScopeMode = meta.canFilterByMember ? 'all' : 'project'
        const tasksRes = await calendarService.getCalendarTasks({
          startDate: startStr,
          endDate: endStr,
          scope: fetchScope,
          projectId: selectedProjectId || undefined,
          assigneeId: effectiveAssigneeId,
        })

        if (reqId !== periodReqSeqRef.current) return
        hasLoadedGridOnceRef.current = true
        setMeta(tasksRes.meta)
        setTasks(tasksRes.items)
      } catch (err: any) {
        if (!silent && reqId === periodReqSeqRef.current) {
          setError(
            err?.response?.data?.message ||
              err?.message ||
              'Không thể tải dữ liệu lịch công việc. Vui lòng thử lại.',
          )
        }
      } finally {
        if (reqId === periodReqSeqRef.current) {
          setLoading(false)
          setLoadingWorkload(false)
        }
      }
    },
    [
      metaInitialized,
      isWorkloadMode,
      startStr,
      endStr,
      selectedProjectId,
      selectedAssigneeId,
      selectedStatus,
      selectedPriority,
      meta.canFilterByMember,
    ],
  )

  // Chỉ tải lại dữ liệu kỳ khi đổi khoảng ngày, dự án, thành viên (hoặc đổi status/priority ở chế độ Theo người)
  const gridFetchTriggerKey = isWorkloadMode
    ? `workload:${startStr}:${endStr}:${selectedProjectId}:${selectedStatus}:${selectedPriority}`
    : `grid:${startStr}:${endStr}:${selectedProjectId}:${selectedAssigneeId}:${meta.canFilterByMember ? '1' : '0'}`

  const loadPeriodTasksRef = useRef(loadPeriodTasks)
  loadPeriodTasksRef.current = loadPeriodTasks

  useEffect(() => {
    if (!metaInitialized) return
    void loadPeriodTasksRef.current(false)
  }, [metaInitialized, gridFetchTriggerKey])

  const loadSummaryAndAttention = useCallback(
    async (silent = false) => {
      if (!metaInitialized) return
      const reqId = ++summaryReqSeqRef.current

      try {
        if (!silent && !hasLoadedAttentionOnceRef.current) {
          setLoadingUnscheduled(true)
        }

        const effectiveAssigneeId = meta.canFilterByMember
          ? selectedAssigneeId || undefined
          : undefined
        const widerScope: CalendarScopeMode = meta.canFilterByMember ? 'all' : 'project'
        const now = new Date()
        const realWeekStartStr = format(startOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd')
        const realWeekEndStr = format(endOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd')
        const periodCoversRealWeek =
          startStr <= realWeekStartStr && endStr >= realWeekEndStr

        const [summaryRes, overdueRes, unscheduledRes, weekRes] = await Promise.all([
          calendarService
            .getCalendarSummary({
              scope: widerScope,
              projectId: selectedProjectId || undefined,
              assigneeId: effectiveAssigneeId,
            })
            .catch(() => null),
          calendarService
            .getCalendarTasks({
              startDate: realWeekStartStr,
              endDate: realWeekEndStr,
              scope: widerScope,
              projectId: selectedProjectId || undefined,
              assigneeId: effectiveAssigneeId,
              overdueOnly: true,
            })
            .catch(() => null),
          calendarService
            .getUnscheduledTasks({
              scope: widerScope,
              projectId: selectedProjectId || undefined,
              assigneeId: effectiveAssigneeId,
            })
            .catch(() => null),
          periodCoversRealWeek
            ? Promise.resolve(null)
            : calendarService
                .getCalendarTasks({
                  startDate: realWeekStartStr,
                  endDate: realWeekEndStr,
                  scope: widerScope,
                  projectId: selectedProjectId || undefined,
                  assigneeId: effectiveAssigneeId,
                })
                .catch(() => null),
        ])

        if (reqId !== summaryReqSeqRef.current) return
        hasLoadedAttentionOnceRef.current = true
        if (summaryRes) setRawSummary(summaryRes)
        if (overdueRes) setAllOverdueTasks(overdueRes.items)
        if (unscheduledRes) setAllUnscheduledTasks(unscheduledRes.items)
        if (periodCoversRealWeek) {
          setThisWeekSnapshotTasks(null)
        } else if (weekRes) {
          setThisWeekSnapshotTasks(weekRes.items)
        }
      } finally {
        if (reqId === summaryReqSeqRef.current) {
          setLoadingUnscheduled(false)
        }
      }
    },
    [
      metaInitialized,
      selectedProjectId,
      selectedAssigneeId,
      meta.canFilterByMember,
      startStr,
      endStr,
    ],
  )

  const realWeekWindowKey = useMemo(() => {
    const now = new Date()
    const rwStart = format(startOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd')
    const rwEnd = format(endOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd')
    return startStr <= rwStart && endStr >= rwEnd ? 'covered' : 'external'
  }, [startStr, endStr])

  const summaryFetchTriggerKey = `${selectedProjectId}:${selectedAssigneeId}:${meta.canFilterByMember ? '1' : '0'}:${realWeekWindowKey}`
  const loadSummaryRef = useRef(loadSummaryAndAttention)
  loadSummaryRef.current = loadSummaryAndAttention

  useEffect(() => {
    if (!metaInitialized) return
    void loadSummaryRef.current(true)
  }, [metaInitialized, summaryFetchTriggerKey])

  const loadAllCalendarData = useCallback(
    async (silent = true) => {
      await Promise.all([loadPeriodTasks(silent), loadSummaryAndAttention(silent)])
    },
    [loadPeriodTasks, loadSummaryAndAttention],
  )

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

  const overdueTasksForPanel = useMemo(
    () =>
      allOverdueTasks.filter((t) =>
        matchesCalendarRoleScope(t, scopeMode, relationFilter, includeCreatedByMe),
      ),
    [allOverdueTasks, scopeMode, relationFilter, includeCreatedByMe],
  )

  const unscheduledTasks = useMemo(
    () =>
      allUnscheduledTasks.filter((t) =>
        matchesCalendarRoleScope(t, scopeMode, relationFilter, includeCreatedByMe),
      ),
    [allUnscheduledTasks, scopeMode, relationFilter, includeCreatedByMe],
  )

  const summary = useMemo<CalendarSummaryDto | null>(() => {
    if (!metaInitialized && !rawSummary) return null

    const now = new Date()
    const todayKey = format(now, 'yyyy-MM-dd')
    const wStart = format(startOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd')
    const wEnd = format(endOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd')
    const periodCoversRealWeek = startStr <= wStart && endStr >= wEnd
    const weekSource = periodCoversRealWeek ? tasks : (thisWeekSnapshotTasks ?? [])

    let todayCount = 0
    let thisWeekCount = 0

    for (const t of weekSource) {
      if (normalizeStatus(t.status) === 'Done') continue
      if (!matchesCalendarRoleScope(t, scopeMode, relationFilter, includeCreatedByMe)) {
        continue
      }
      const s = toDateKey(t.startDate) ?? toDateKey(t.dueDate)
      const e = toDateKey(t.dueDate) ?? toDateKey(t.startDate)
      if (!s || !e) continue
      const effStart = s <= e ? s : e
      const effEnd = s <= e ? e : s

      if (effStart <= todayKey && effEnd >= todayKey) {
        todayCount += 1
      }
      if (effStart <= wEnd && effEnd >= wStart) {
        thisWeekCount += 1
      }
    }

    return {
      meta,
      overdue: overdueTasksForPanel.length,
      today: todayCount,
      thisWeek: thisWeekCount,
      unscheduled: unscheduledTasks.length,
      unassigned: meta.canFilterByMember ? (rawSummary?.unassigned ?? 0) : null,
    }
  }, [
    metaInitialized,
    rawSummary,
    meta,
    startStr,
    endStr,
    tasks,
    thisWeekSnapshotTasks,
    scopeMode,
    relationFilter,
    includeCreatedByMe,
    overdueTasksForPanel.length,
    unscheduledTasks.length,
  ])

  const bucketFilteredTasks = useMemo(() => {
    let list = tasks.filter((t) =>
      matchesCalendarRoleScope(t, scopeMode, relationFilter, includeCreatedByMe),
    )

    if (unassignedOnly || activeBucket === 'unassigned') {
      list = list.filter((t) => isTaskUnassigned(t))
    }

    if (activeBucket === 'today') {
      const todayKey = format(new Date(), 'yyyy-MM-dd')
      list = list.filter((t) => {
        if (normalizeStatus(t.status) === 'Done') return false
        const s = toDateKey(t.startDate) ?? toDateKey(t.dueDate)
        const e = toDateKey(t.dueDate) ?? toDateKey(t.startDate)
        if (!s || !e) return false
        const effStart = s <= e ? s : e
        const effEnd = s <= e ? e : s
        return effStart <= todayKey && effEnd >= todayKey
      })
    } else if (activeBucket === 'thisWeek') {
      const wStart = format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd')
      const wEnd = format(endOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd')
      list = list.filter((t) => {
        if (normalizeStatus(t.status) === 'Done') return false
        const s = toDateKey(t.startDate) ?? toDateKey(t.dueDate)
        const e = toDateKey(t.dueDate) ?? toDateKey(t.startDate)
        if (!s || !e) return false
        const effStart = s <= e ? s : e
        const effEnd = s <= e ? e : s
        return effStart <= wEnd && effEnd >= wStart
      })
    }

    if (selectedStatus) {
      list = list.filter((t) => normalizeStatus(t.status) === selectedStatus)
    }

    if (selectedPriority) {
      list = list.filter((t) => normalizePriority(t.priority) === selectedPriority)
    }

    if (overdueGridFilter) {
      list = list.filter(
        (t) => Boolean(t.isOverdue) && normalizeStatus(t.status) !== 'Done',
      )
    }

    return list
  }, [
    tasks,
    scopeMode,
    includeCreatedByMe,
    unassignedOnly,
    activeBucket,
    selectedStatus,
    selectedPriority,
    overdueGridFilter,
    relationFilter,
  ])

  const displayedTasks = useMemo(() => {
    const normalizedQuery = normalizeVietnamese(searchQuery.trim())
    if (!normalizedQuery) return bucketFilteredTasks
    return bucketFilteredTasks.filter((t) =>
      normalizeVietnamese(t.title).includes(normalizedQuery),
    )
  }, [bucketFilteredTasks, searchQuery])

  const handleSelectBucket = (bucket: QuickSummaryBucket) => {
    setActiveBucket(bucket)
    if (bucket && viewMode === 'workload') {
      handleChangeViewMode(meta.defaultView)
    }
    if (bucket === 'today' || bucket === 'thisWeek') {
      setCurrentDate(new Date())
    }
    if (bucket === 'unassigned') {
      const widerScope: CalendarScopeMode = meta.canFilterByMember ? 'all' : 'project'
      setScopeMode(widerScope)
      setRelationFilter(null)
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
    setRelationFilter(null)
    setOverdueGridFilter(false)
    setActiveBucket(null)
    setIncludeCreatedByMe(false)
    setSearchQuery('')
  }

  const resolveTaskVersion = async (task: CalendarTaskDto): Promise<number> => {
    if (typeof task.version === 'number' && task.version > 0) {
      return task.version
    }
    const detail = await taskService.getTaskDetail(task.id).catch(() => null)
    return detail?.version && detail.version > 0 ? detail.version : 1
  }

  const handleDropReschedule = async (
    task: CalendarTaskDto,
    sourceDateKey: string,
    targetDateKey: string,
  ) => {
    if (!meta.canDragReschedule || !task.canEdit) return

    const isFromUnscheduled = sourceDateKey === 'unscheduled'
    const origStartKey = toDateKey(task.startDate)
    const origDueKey = toDateKey(task.dueDate)

    let nextStartKey: string | null = origStartKey
    let nextDueKey: string | null = origDueKey

    if (isFromUnscheduled) {
      nextStartKey = origStartKey && origStartKey <= targetDateKey ? origStartKey : targetDateKey
      nextDueKey = targetDateKey
    } else {
      const deltaDays = differenceInCalendarDays(parseISO(targetDateKey), parseISO(sourceDateKey))
      if (deltaDays === 0) return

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
    }

    const nextStartIso = nextStartKey ? `${nextStartKey}T00:00:00Z` : null
    const nextDueIso = nextDueKey ? `${nextDueKey}T00:00:00Z` : null

    const previousTasks = tasks
    if (!isFromUnscheduled) {
      setTasks((prev) =>
        prev.map((item) =>
          item.id === task.id
            ? { ...item, startDate: nextStartIso, dueDate: nextDueIso }
            : item,
        ),
      )
    }

    try {
      const version = await resolveTaskVersion(task)
      const res = await taskService.updateTask(task.id, {
        title: task.title,
        description: task.description ?? '',
        priority: priorityToNumber(task.priority),
        startDate: nextStartIso,
        dueDate: nextDueIso,
        version,
      })

      toast.success(
        isFromUnscheduled
          ? `Đã xếp lịch "${task.title}" vào ngày ${formatDisplayDate(nextDueIso)}`
          : `Đã dời lịch "${task.title}" sang ${formatDisplayDate(nextDueIso ?? nextStartIso)}`,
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
          'Không thể cập nhật ngày công việc này. Vui lòng kiểm tra khung thời gian dự án.',
      )
    }
  }

  const handleQuickScheduleTask = async (
    task: CalendarTaskDto,
    targetDateKey: string,
  ): Promise<boolean> => {
    if (!task.canEdit || !targetDateKey) return false

    const origStartKey = toDateKey(task.startDate)
    const nextStartKey =
      origStartKey && origStartKey <= targetDateKey ? origStartKey : targetDateKey
    const nextStartIso = `${nextStartKey}T00:00:00Z`
    const nextDueIso = `${targetDateKey}T00:00:00Z`

    try {
      const version = await resolveTaskVersion(task)
      const res = await taskService.updateTask(task.id, {
        title: task.title,
        description: task.description ?? '',
        priority: priorityToNumber(task.priority),
        startDate: nextStartIso,
        dueDate: nextDueIso,
        version,
      })

      toast.success(`Đã đặt hạn "${task.title}" vào ngày ${formatDisplayDate(nextDueIso)}`)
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
      return true
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          'Không thể cập nhật hạn hoàn thành cho công việc này.',
      )
      return false
    }
  }

  const handleQuickStatusChange = async (
    task: CalendarTaskDto,
    targetStatus: 'Todo' | 'InProgress' | 'Review',
  ): Promise<boolean> => {
    if (!task.canEdit) return false
    try {
      let boardId = task.boardId
      if (!boardId) {
        const boards = await projectService.getBoards(task.projectId)
        boardId = boards?.find((b) => b.isDefault)?.id ?? boards?.[0]?.id
      }
      if (!boardId) {
        toast.error('Không tìm thấy bảng Kanban của dự án.')
        return false
      }

      const boardDetail = await projectService.getBoard(task.projectId, boardId)
      const cols = boardDetail?.columns ?? []
      const classifyCol = (col: any): 'Todo' | 'InProgress' | 'Review' | 'Done' => {
        const t = String(col?.columnType ?? '').toLowerCase()
        const n = String(col?.name ?? '').toLowerCase()
        if (t === 'done' || t === '4' || n.includes('hoàn thành') || n === 'done') return 'Done'
        if (t === 'review' || t === '3' || n.includes('review') || n.includes('duyệt')) {
          return 'Review'
        }
        if (t === 'inprogress' || t === '2' || n.includes('đang') || n.includes('progress')) {
          return 'InProgress'
        }
        return 'Todo'
      }

      const targetCol = cols.find((c: any) => classifyCol(c) === targetStatus)
      if (!targetCol) {
        toast.error('Không tìm thấy cột tương ứng trên bảng Kanban.')
        return false
      }

      const version = await resolveTaskVersion(task)
      await projectService.moveTask(task.id, {
        taskId: task.id,
        columnId: targetCol.id,
        position: (targetCol.tasks ?? []).length,
        version,
      })

      toast.success(`Đã chuyển "${task.title}" sang cột "${targetCol.name}"`)
      await loadAllCalendarData(true)
      return true
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          'Không thể chuyển trạng thái công việc.',
      )
      return false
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
    handleSelectAllScope,
    includeCreatedByMe,
    setIncludeCreatedByMe,
    searchQuery,
    setSearchQuery,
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
    handleToggleStatusFilter,
    selectedPriority,
    setSelectedPriority,
    handleTogglePriorityFilter,
    relationFilter,
    setRelationFilter,
    handleToggleRelationFilter,
    overdueGridFilter,
    setOverdueGridFilter,
    handleToggleOverdueGridFilter,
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
    handleQuickScheduleTask,
    handleQuickStatusChange,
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
