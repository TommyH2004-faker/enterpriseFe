import React, { useMemo, useRef, useState } from 'react'
import { CAlert, CButton, CCard, CCardBody, CSpinner } from '@coreui/react'
import { AlertTriangle, Info, RotateCw } from 'lucide-react'
import { CalendarScopeMode, CalendarTaskDto } from 'src/types/calendar'
import { TaskDetailModal } from 'src/views/TaskDetail/components/TaskDetailModal'
import { DayTaskEntry, QuickSummaryBucket } from './calendarHelpers'
import { CalendarAgendaView } from './components/CalendarAgendaView'
import { CalendarAiSummaryModal } from './components/CalendarAiSummaryModal'
import { CalendarGridView } from './components/CalendarGridView'
import { CalendarLegend } from './components/CalendarLegend'
import { CalendarRemindTaskModal } from './components/CalendarRemindTaskModal'
import { CalendarSidePanel } from './components/CalendarSidePanel'
import { CalendarSummaryBar } from './components/CalendarSummaryBar'
import { CalendarToolbar } from './components/CalendarToolbar'
import { CalendarWorkloadView } from './components/CalendarWorkloadView'
import { DayTasksModal } from './components/DayTasksModal'
import { QuickCreateCalendarTaskModal } from './components/QuickCreateCalendarTaskModal'
import { TaskPeekModal } from './components/TaskPeekModal'
import { useCalendarController } from './hooks/useCalendarController'

export const CalendarPage: React.FC = () => {
  const ctrl = useCalendarController()

  const [peekTask, setPeekTask] = useState<CalendarTaskDto | null>(null)
  const [remindTask, setRemindTask] = useState<CalendarTaskDto | null>(null)
  const [overflowDay, setOverflowDay] = useState<{ day: Date; entries: DayTaskEntry[] } | null>(
    null,
  )
  const [quickCreateDate, setQuickCreateDate] = useState<Date | null>(null)
  const [sideDrawerOpen, setSideDrawerOpen] = useState(false)
  const [sideDrawerFocusTab, setSideDrawerFocusTab] = useState<'overdue' | 'unscheduled'>('overdue')
  // Ghi nhớ để tự quay lại bảng phân tích AI sau khi người dùng xem xong chi tiết công việc bấm từ AI
  const returnToAiSummaryRef = useRef(false)
  const transitioningToFullDetailRef = useRef(false)

  const handleSelectSummaryBucket = (bucket: QuickSummaryBucket) => {
    if (bucket === 'overdue') {
      setSideDrawerFocusTab('overdue')
      setSideDrawerOpen(true)
      ctrl.handleSelectBucket(null)
      return
    }
    if (bucket === 'unscheduled') {
      setSideDrawerFocusTab('unscheduled')
      setSideDrawerOpen(true)
      ctrl.handleSelectBucket(null)
      return
    }
    ctrl.handleSelectBucket(bucket)
  }

  const attentionCount = ctrl.overdueTasksForPanel.length + ctrl.unscheduledTasks.length
  const projectBoundsById = useMemo(() => {
    const map: Record<string, { startDate?: string | null; endDate?: string | null }> = {}
    for (const p of ctrl.projects) {
      map[p.id] = { startDate: p.startDate, endDate: p.endDate }
    }
    return map
  }, [ctrl.projects])
  const isMineScope = ctrl.scopeMode === 'mine'
  const showMixedRelation =
    !isMineScope || ctrl.includeCreatedByMe || ctrl.relationFilter !== null
  const widerScopeMode: CalendarScopeMode = ctrl.meta.canFilterByMember ? 'all' : 'project'
  const widerScopeLabel = ctrl.meta.canFilterByMember ? 'Xem toàn hệ thống' : 'Xem cả dự án'
  const hasActiveFilters = Boolean(
    ctrl.selectedProjectId ||
      ctrl.selectedAssigneeId ||
      ctrl.unassignedOnly ||
      ctrl.selectedStatus ||
      ctrl.selectedPriority ||
      ctrl.relationFilter ||
      ctrl.overdueGridFilter ||
      ctrl.activeBucket ||
      ctrl.searchQuery.trim() ||
      (isMineScope && ctrl.viewMode !== 'workload' && ctrl.includeCreatedByMe),
  )
  const showEmptyGridBanner =
    !ctrl.loading &&
    (ctrl.viewMode === 'week' || ctrl.viewMode === 'month') &&
    ctrl.displayedTasks.length === 0 &&
    (hasActiveFilters || isMineScope)

  return (
    <div className="calendar-page pb-2">
      {ctrl.error && (
        <CAlert
          color="danger"
          className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3"
        >
          <div className="d-flex align-items-center gap-2">
            <AlertTriangle size={18} />
            <span className="fw-medium">{ctrl.error}</span>
          </div>
          <CButton
            color="danger"
            variant="outline"
            className="d-inline-flex align-items-center gap-1"
            style={{ minHeight: '38px' }}
            onClick={() => void ctrl.loadAllCalendarData(false)}
          >
            <RotateCw size={15} />
            <span>Thử lại</span>
          </CButton>
        </CAlert>
      )}

      <CalendarSummaryBar
        summary={ctrl.summary}
        loading={ctrl.summaryLoading}
        activeBucket={ctrl.activeBucket}
        onSelectBucket={handleSelectSummaryBucket}
      />

      {/* Lưới lịch chiếm trọn 12/12 cột — thoáng đãng, không bị ép hẹp bởi thanh bên cố định */}
      <CCard className="border-0 shadow-sm rounded-3">
        <CalendarToolbar
          meta={ctrl.meta}
          periodLabel={ctrl.periodLabel}
          viewMode={ctrl.viewMode}
          onChangeViewMode={ctrl.handleChangeViewMode}
          searchQuery={ctrl.searchQuery}
          onChangeSearchQuery={ctrl.setSearchQuery}
          attentionCount={attentionCount}
          onOpenSideDrawer={() => {
            if (sideDrawerOpen) {
              setSideDrawerOpen(false)
              return
            }
            setSideDrawerFocusTab(
              ctrl.overdueTasksForPanel.length > 0 ? 'overdue' : 'unscheduled',
            )
            setSideDrawerOpen(true)
          }}
          onPrev={ctrl.handlePrevPeriod}
          onNext={ctrl.handleNextPeriod}
          onToday={() => ctrl.setCurrentDate(new Date())}
          onOpenAiSummary={() => void ctrl.loadAiSummary(false)}
          onQuickCreateToday={
            ctrl.meta.canCreate ? () => setQuickCreateDate(new Date()) : undefined
          }
        />

        <CalendarLegend
          meta={ctrl.meta}
          viewMode={ctrl.viewMode}
          scopeMode={ctrl.scopeMode}
          onSelectAllScope={ctrl.handleSelectAllScope}
          relationFilter={ctrl.relationFilter}
          onToggleRelation={ctrl.handleToggleRelationFilter}
          overdueGridFilter={ctrl.overdueGridFilter}
          onToggleOverdueGrid={ctrl.handleToggleOverdueGridFilter}
          selectedStatus={ctrl.selectedStatus}
          onToggleStatus={ctrl.handleToggleStatusFilter}
          selectedPriority={ctrl.selectedPriority}
          onChangePriority={ctrl.setSelectedPriority}
          projects={ctrl.projects}
          selectedProjectId={ctrl.selectedProjectId}
          onChangeProjectId={ctrl.setSelectedProjectId}
          employees={ctrl.employees}
          selectedAssigneeId={ctrl.selectedAssigneeId}
          unassignedOnly={ctrl.unassignedOnly}
          onChangeMemberFilter={(assigneeId, unassigned) => {
            ctrl.setSelectedAssigneeId(assigneeId)
            ctrl.setUnassignedOnly(unassigned)
            if (unassigned) {
              ctrl.handleSelectAllScope()
            }
            if (ctrl.activeBucket === 'unassigned' && !unassigned) {
              ctrl.setActiveBucket(null)
            }
          }}
          activeBucket={ctrl.activeBucket}
          onClearBucket={() => {
            if (ctrl.activeBucket === 'unassigned') {
              ctrl.handleSelectBucket(null)
            } else {
              ctrl.setActiveBucket(null)
            }
          }}
          hasActiveFilters={hasActiveFilters}
          onClearAllFilters={ctrl.handleClearAllFilters}
        />

        <CCardBody className="p-0 overflow-hidden rounded-bottom-3">
          {ctrl.viewMode === 'workload' && ctrl.meta.canFilterByMember ? (
            <CalendarWorkloadView
              days={ctrl.days}
              rows={ctrl.workloadRows}
              loading={ctrl.loadingWorkload}
              onSelectTask={(t) => setPeekTask(t)}
              onOpenCellTasks={(day, entries) => setOverflowDay({ day, entries })}
            />
          ) : ctrl.loading ? (
            <div className="text-center py-5">
              <CSpinner color="primary" />
              <div className="text-secondary mt-2 small">Đang tải lịch công việc...</div>
            </div>
          ) : ctrl.viewMode === 'agenda' ? (
            <CalendarAgendaView
              days={ctrl.days}
              tasks={ctrl.displayedTasks}
              canCreate={ctrl.meta.canCreate}
              hasActiveFilters={hasActiveFilters}
              showRelationBadge={showMixedRelation}
              onSelectTask={(t) => setPeekTask(t)}
              onRemindTask={(t) => setRemindTask(t)}
              onQuickCreateOnDay={
                ctrl.meta.canCreate ? (day) => setQuickCreateDate(day) : undefined
              }
              onClearFilters={ctrl.handleClearAllFilters}
              onShowWiderScope={
                isMineScope ? () => ctrl.handleChangeScopeMode(widerScopeMode) : undefined
              }
              widerScopeLabel={isMineScope ? widerScopeLabel : undefined}
            />
          ) : (
            <>
              {showEmptyGridBanner && (
                <div className="px-3 py-2 bg-light border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div className="d-flex align-items-center gap-2 small text-dark">
                    <Info size={16} className="text-primary flex-shrink-0" />
                    <span>
                      {ctrl.overdueGridFilter && ctrl.overdueTasksForPanel.length > 0
                        ? `Không có việc quá hạn nào nằm trong khoảng ngày đang mở, nhưng đang có ${ctrl.overdueTasksForPanel.length} việc quá hạn ở các kỳ trước.`
                        : hasActiveFilters
                          ? 'Không có việc nào khớp bộ lọc trong khoảng thời gian này.'
                          : 'Không có việc nào trong khoảng thời gian này.'}
                      {isMineScope && !ctrl.overdueGridFilter
                        ? ' Bạn đang xem phạm vi cá nhân nên chưa thấy việc của đồng nghiệp.'
                        : ''}
                    </span>
                  </div>
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    {ctrl.overdueGridFilter && ctrl.overdueTasksForPanel.length > 0 && (
                      <CButton
                        size="sm"
                        color="danger"
                        variant="outline"
                        onClick={() => {
                          setSideDrawerFocusTab('overdue')
                          setSideDrawerOpen(true)
                        }}
                        style={{ minHeight: '32px' }}
                      >
                        Xem tất cả {ctrl.overdueTasksForPanel.length} việc quá hạn
                      </CButton>
                    )}
                    {isMineScope && (
                      <CButton
                        size="sm"
                        color="dark"
                        variant="outline"
                        onClick={() => ctrl.handleChangeScopeMode(widerScopeMode)}
                        style={{ minHeight: '32px' }}
                      >
                        {widerScopeLabel}
                      </CButton>
                    )}
                    {hasActiveFilters && (
                      <CButton
                        size="sm"
                        color="secondary"
                        variant="outline"
                        onClick={ctrl.handleClearAllFilters}
                        style={{ minHeight: '32px' }}
                      >
                        Xóa bộ lọc
                      </CButton>
                    )}
                  </div>
                </div>
              )}
              <CalendarGridView
                days={ctrl.days}
                currentDate={ctrl.currentDate}
                viewMode={ctrl.viewMode === 'week' ? 'week' : 'month'}
                tasks={ctrl.displayedTasks}
                unscheduledTasks={ctrl.unscheduledTasks}
                canCreate={ctrl.meta.canCreate}
                canDragReschedule={ctrl.meta.canDragReschedule}
                showRelationMarker={showMixedRelation}
                onSelectTask={(t) => setPeekTask(t)}
                onRemindTask={(t) => setRemindTask(t)}
                onOpenDayOverflow={(day, entries) => setOverflowDay({ day, entries })}
                onQuickCreateOnDay={
                  ctrl.meta.canCreate ? (day) => setQuickCreateDate(day) : undefined
                }
                onDropReschedule={(task, src, dst) =>
                  void ctrl.handleDropReschedule(task, src, dst)
                }
              />
            </>
          )}
        </CCardBody>
      </CCard>

      {/* Slide-over Drawer cho danh sách Việc quá hạn & Việc chưa xếp lịch */}
      <CalendarSidePanel
        visible={sideDrawerOpen}
        onClose={() => setSideDrawerOpen(false)}
        overdueTasks={ctrl.overdueTasksForPanel}
        unscheduledTasks={ctrl.unscheduledTasks}
        projectBoundsById={projectBoundsById}
        loadingUnscheduled={ctrl.loadingUnscheduled}
        canDragReschedule={ctrl.meta.canDragReschedule}
        showRelationBadge={showMixedRelation}
        focusTab={sideDrawerFocusTab}
        onSelectTask={(t) => setPeekTask(t)}
        onRemindTask={(t) => setRemindTask(t)}
        onQuickScheduleTask={ctrl.handleQuickScheduleTask}
      />

      <TaskPeekModal
        task={peekTask}
        projectStartDate={peekTask ? projectBoundsById[peekTask.projectId]?.startDate : undefined}
        projectEndDate={peekTask ? projectBoundsById[peekTask.projectId]?.endDate : undefined}
        onClose={() => {
          setPeekTask(null)
          if (returnToAiSummaryRef.current && !transitioningToFullDetailRef.current) {
            returnToAiSummaryRef.current = false
            ctrl.setAiModalVisible(true)
          }
          transitioningToFullDetailRef.current = false
        }}
        onOpenFullDetail={(t) => {
          transitioningToFullDetailRef.current = true
          setPeekTask(null)
          void ctrl.handleOpenFullDetail(t)
        }}
        onRemindTask={(t) => setRemindTask(t)}
        onQuickStatusChange={async (t, nextStatus) => {
          const ok = await ctrl.handleQuickStatusChange(t, nextStatus)
          if (ok) {
            setPeekTask((prev) =>
              prev && prev.id === t.id
                ? {
                    ...prev,
                    status: nextStatus,
                    version: prev.version ? prev.version + 1 : undefined,
                  }
                : prev,
            )
          }
          return ok
        }}
        onQuickDueDateChange={async (t, nextDueYmd) => {
          const ok = await ctrl.handleQuickScheduleTask(t, nextDueYmd)
          if (ok) {
            const nextDueIso = `${nextDueYmd}T00:00:00Z`
            setPeekTask((prev) =>
              prev && prev.id === t.id
                ? {
                    ...prev,
                    dueDate: nextDueIso,
                    startDate:
                      prev.startDate && prev.startDate.slice(0, 10) <= nextDueYmd
                        ? prev.startDate
                        : nextDueIso,
                    version: prev.version ? prev.version + 1 : undefined,
                  }
                : prev,
            )
          }
          return ok
        }}
      />

      <CalendarRemindTaskModal
        task={remindTask}
        onClose={() => setRemindTask(null)}
      />

      <CalendarAiSummaryModal
        visible={ctrl.aiModalVisible}
        loading={ctrl.aiLoading}
        error={ctrl.aiError}
        data={ctrl.aiSummaryData}
        cachedAt={ctrl.aiCachedAt}
        onClose={() => {
          returnToAiSummaryRef.current = false
          ctrl.setAiModalVisible(false)
        }}
        onRefresh={() => void ctrl.loadAiSummary(true)}
        onSelectTask={(t) => {
          returnToAiSummaryRef.current = true
          ctrl.setAiModalVisible(false)
          setPeekTask(t)
        }}
        onRemindTask={(t) => setRemindTask(t)}
      />

      <DayTasksModal
        day={overflowDay?.day ?? null}
        entries={overflowDay?.entries ?? []}
        canCreate={ctrl.meta.canCreate}
        onClose={() => setOverflowDay(null)}
        onSelectTask={(t) => setPeekTask(t)}
        onCreateOnDay={ctrl.meta.canCreate ? (day) => setQuickCreateDate(day) : undefined}
      />

      <QuickCreateCalendarTaskModal
        visible={Boolean(quickCreateDate)}
        initialDate={quickCreateDate}
        projects={ctrl.projects}
        defaultProjectId={ctrl.selectedProjectId || undefined}
        onClose={() => setQuickCreateDate(null)}
        onCreated={() => ctrl.loadAllCalendarData(true)}
      />

      {ctrl.activeTaskId && (
        <TaskDetailModal
          visible={Boolean(ctrl.activeTaskId)}
          taskId={ctrl.activeTaskId}
          projectId={ctrl.activeProjectId}
          columns={ctrl.activeColumns}
          members={ctrl.activeMembers}
          onClose={() => {
            ctrl.setActiveTaskId(null)
            ctrl.setActiveColumns([])
            ctrl.setActiveMembers([])
            if (returnToAiSummaryRef.current) {
              returnToAiSummaryRef.current = false
              ctrl.setAiModalVisible(true)
            }
          }}
          onChanged={() => void ctrl.loadAllCalendarData(true)}
        />
      )}
    </div>
  )
}

export default CalendarPage
