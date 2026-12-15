import React, { useEffect, useRef, useState } from 'react'
import { CBadge, CButton, CButtonGroup, CFormCheck, CFormLabel, CFormSelect } from '@coreui/react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Inbox,
  ListTodo,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  User,
  Users,
} from 'lucide-react'
import {
  CalendarMetaDto,
  CalendarScopeMode,
  CalendarTaskPriority,
  CalendarTaskStatus,
  CalendarViewMode,
} from 'src/types/calendar'
import { EmployeeResponse } from 'src/types/Employee'
import { ProjectSummary } from 'src/types/ProjectType/project'
import { QuickSummaryBucket } from '../calendarHelpers'
import {
  CalendarMemberDropdown,
  CalendarProjectDropdown,
} from './CalendarFilterDropdowns'

interface CalendarToolbarProps {
  meta: CalendarMetaDto
  periodLabel: string
  viewMode: CalendarViewMode
  onChangeViewMode: (view: CalendarViewMode) => void
  scopeMode: CalendarScopeMode
  onChangeScopeMode: (scope: CalendarScopeMode) => void
  includeCreatedByMe: boolean
  onChangeIncludeCreatedByMe: (checked: boolean) => void
  projects: ProjectSummary[]
  selectedProjectId: string
  onChangeProjectId: (projectId: string) => void
  employees: EmployeeResponse[]
  selectedAssigneeId: string
  unassignedOnly: boolean
  onChangeMemberFilter: (assigneeId: string, unassignedOnly: boolean) => void
  selectedStatus: CalendarTaskStatus | ''
  onChangeStatus: (status: CalendarTaskStatus | '') => void
  selectedPriority: CalendarTaskPriority | ''
  onChangePriority: (priority: CalendarTaskPriority | '') => void
  activeBucket: QuickSummaryBucket
  attentionCount?: number
  onOpenSideDrawer?: () => void
  onClearAllFilters: () => void
  onPrev: () => void
  onNext: () => void
  onToday: () => void
  onOpenAiSummary: () => void
  onQuickCreateToday?: () => void
}

export const CalendarToolbar: React.FC<CalendarToolbarProps> = ({
  meta,
  periodLabel,
  viewMode,
  onChangeViewMode,
  scopeMode,
  onChangeScopeMode,
  includeCreatedByMe,
  onChangeIncludeCreatedByMe,
  projects,
  selectedProjectId,
  onChangeProjectId,
  employees,
  selectedAssigneeId,
  unassignedOnly,
  onChangeMemberFilter,
  selectedStatus,
  onChangeStatus,
  selectedPriority,
  onChangePriority,
  activeBucket,
  attentionCount = 0,
  onOpenSideDrawer,
  onClearAllFilters,
  onPrev,
  onNext,
  onToday,
  onOpenAiSummary,
  onQuickCreateToday,
}) => {
  const [filterPopoverOpen, setFilterPopoverOpen] = useState(false)
  const popoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setFilterPopoverOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const activeFilterCount = [
    Boolean(selectedAssigneeId || unassignedOnly),
    Boolean(selectedStatus),
    Boolean(selectedPriority),
    Boolean(includeCreatedByMe),
    Boolean(activeBucket),
    scopeMode !== meta.defaultScope,
  ].filter(Boolean).length

  const hasAnyActiveFilter = Boolean(selectedProjectId || activeFilterCount > 0)

  return (
    <div className="bg-white border-bottom px-3 py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
      {/* Trái: Điều hướng kỳ + Hôm nay */}
      <div className="d-flex align-items-center flex-wrap gap-2">
        <div className="d-inline-flex align-items-center bg-light p-1 rounded-3 border">
          <button
            type="button"
            onClick={onPrev}
            className="btn btn-sm btn-light border-0 d-inline-flex align-items-center justify-content-center"
            style={{ width: '34px', height: '34px' }}
            title="Kỳ trước"
            aria-label="Kỳ trước"
          >
            <ChevronLeft size={17} />
          </button>
          <span
            className="fw-bold text-dark px-2 px-sm-3 text-center text-capitalize"
            style={{ minWidth: 'min(155px, 42vw)', fontSize: '14px' }}
          >
            {periodLabel}
          </span>
          <button
            type="button"
            onClick={onNext}
            className="btn btn-sm btn-light border-0 d-inline-flex align-items-center justify-content-center"
            style={{ width: '34px', height: '34px' }}
            title="Kỳ sau"
            aria-label="Kỳ sau"
          >
            <ChevronRight size={17} />
          </button>
        </div>

        <CButton
          color="light"
          onClick={onToday}
          className="border fw-semibold text-dark"
          style={{ minHeight: '38px', fontSize: '13.5px' }}
        >
          Hôm nay
        </CButton>

        {onOpenSideDrawer && (
          <CButton
            color="light"
            onClick={onOpenSideDrawer}
            className="border fw-medium text-dark d-inline-flex align-items-center gap-2"
            style={{ minHeight: '38px', fontSize: '13.5px' }}
            title="Xem nhanh việc quá hạn & chưa xếp lịch"
          >
            <Inbox size={15} className="text-secondary" />
            <span className="d-none d-sm-inline">Cần lưu ý</span>
            {attentionCount > 0 && (
              <CBadge color="danger" shape="rounded-pill">
                {attentionCount}
              </CBadge>
            )}
          </CButton>
        )}
      </div>

      {/* Giữa: Chuyển chế độ xem tinh gọn */}
      <div className="mw-100 overflow-x-auto">
        <CButtonGroup role="group" aria-label="Chế độ xem lịch" className="flex-nowrap">
          <CButton
            color={viewMode === 'week' ? 'primary' : 'light'}
            onClick={() => onChangeViewMode('week')}
            className="fw-semibold border d-inline-flex align-items-center gap-1 text-nowrap"
            style={{ minHeight: '38px', fontSize: '13.5px' }}
          >
            <Columns3 size={15} />
            <span>Tuần</span>
          </CButton>
          <CButton
            color={viewMode === 'month' ? 'primary' : 'light'}
            onClick={() => onChangeViewMode('month')}
            className="fw-semibold border d-inline-flex align-items-center gap-1 text-nowrap"
            style={{ minHeight: '38px', fontSize: '13.5px' }}
          >
            <CalendarDays size={15} />
            <span>Tháng</span>
          </CButton>
          <CButton
            color={viewMode === 'agenda' ? 'primary' : 'light'}
            onClick={() => onChangeViewMode('agenda')}
            className="fw-semibold border d-inline-flex align-items-center gap-1 text-nowrap"
            style={{ minHeight: '38px', fontSize: '13.5px' }}
          >
            <ListTodo size={15} />
            <span>Lịch biểu</span>
          </CButton>
          {meta.canFilterByMember && (
            <CButton
              color={viewMode === 'workload' ? 'primary' : 'light'}
              onClick={() => onChangeViewMode('workload')}
              className="fw-semibold border d-inline-flex align-items-center gap-1 text-nowrap"
              style={{ minHeight: '38px', fontSize: '13.5px' }}
            >
              <Users size={15} />
              <span>Theo người</span>
            </CButton>
          )}
        </CButtonGroup>
      </div>

      {/* Phải: Dự án + Popover Bộ lọc + Tổng hợp AI + Tạo việc */}
      <div className="d-flex align-items-center flex-wrap gap-2">
        <CalendarProjectDropdown
          projects={projects}
          selectedProjectId={selectedProjectId}
          onChangeProjectId={onChangeProjectId}
        />

        <div className="position-relative" ref={popoverRef}>
          <CButton
            color={activeFilterCount > 0 ? 'primary' : 'light'}
            variant={activeFilterCount > 0 ? 'outline' : undefined}
            onClick={() => setFilterPopoverOpen((prev) => !prev)}
            className="border fw-semibold d-inline-flex align-items-center gap-2"
            style={{ minHeight: '38px', fontSize: '13.5px' }}
          >
            <SlidersHorizontal size={15} />
            <span>Bộ lọc</span>
            {activeFilterCount > 0 && (
              <CBadge color="primary" shape="rounded-pill">
                {activeFilterCount}
              </CBadge>
            )}
          </CButton>

          {filterPopoverOpen && (
            <div
              className="calendar-filter-popover bg-white border rounded-3 shadow-lg p-3 mt-1"
              style={{
                zIndex: 1065,
                width: 'min(320px, calc(100vw - 24px))',
              }}
            >
              <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
                <span className="fw-bold text-dark small text-uppercase">Bộ lọc nâng cao</span>
                {hasAnyActiveFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllFilters()
                      setFilterPopoverOpen(false)
                    }}
                    className="btn btn-sm btn-link text-danger text-decoration-none p-0 d-inline-flex align-items-center gap-1 fw-semibold"
                  >
                    <RotateCcw size={13} />
                    <span>Đặt lại</span>
                  </button>
                )}
              </div>

              <div className="mb-3">
                <CFormLabel className="small fw-semibold text-secondary mb-1">
                  Phạm vi hiển thị
                </CFormLabel>
                {!meta.canFilterByMember ? (
                  <div className="d-grid grid-cols-2 gap-2" style={{ gridTemplateColumns: '1fr 1fr' }}>
                    <CButton
                      size="sm"
                      color={scopeMode === 'mine' ? 'dark' : 'light'}
                      onClick={() => onChangeScopeMode('mine')}
                      className="border fw-semibold d-inline-flex align-items-center justify-content-center gap-1"
                      style={{ minHeight: '36px' }}
                    >
                      <User size={14} />
                      <span>Việc của tôi</span>
                    </CButton>
                    <CButton
                      size="sm"
                      color={scopeMode === 'project' ? 'dark' : 'light'}
                      onClick={() => onChangeScopeMode('project')}
                      className="border fw-semibold d-inline-flex align-items-center justify-content-center gap-1"
                      style={{ minHeight: '36px' }}
                    >
                      <Users size={14} />
                      <span>Dự án tham gia</span>
                    </CButton>
                  </div>
                ) : (
                  <div className="d-grid gap-2" style={{ gridTemplateColumns: '1fr 1fr' }}>
                    <CButton
                      size="sm"
                      color={scopeMode === 'all' ? 'dark' : 'light'}
                      onClick={() => onChangeScopeMode('all')}
                      className="border fw-semibold"
                      style={{ minHeight: '36px' }}
                    >
                      Toàn hệ thống
                    </CButton>
                    <CButton
                      size="sm"
                      color={scopeMode === 'mine' ? 'dark' : 'light'}
                      onClick={() => onChangeScopeMode('mine')}
                      className="border fw-semibold"
                      style={{ minHeight: '36px' }}
                    >
                      Việc giao cho tôi
                    </CButton>
                  </div>
                )}
              </div>

              {meta.canFilterByMember && viewMode !== 'workload' && (
                <div className="mb-3">
                  <CFormLabel className="small fw-semibold text-secondary mb-1">
                    Thành viên phụ trách
                  </CFormLabel>
                  <div className="w-100">
                    <CalendarMemberDropdown
                      employees={employees}
                      selectedAssigneeId={selectedAssigneeId}
                      unassignedOnly={unassignedOnly}
                      onChangeMemberFilter={onChangeMemberFilter}
                    />
                  </div>
                </div>
              )}

              <div className="mb-3">
                <CFormLabel className="small fw-semibold text-secondary mb-1">
                  Trạng thái công việc
                </CFormLabel>
                <CFormSelect
                  size="sm"
                  value={selectedStatus}
                  onChange={(e) => onChangeStatus(e.target.value as CalendarTaskStatus | '')}
                  style={{ minHeight: '36px' }}
                >
                  <option value="">Tất cả trạng thái</option>
                  <option value="Todo">Cần làm</option>
                  <option value="InProgress">Đang làm</option>
                  <option value="Review">Chờ duyệt</option>
                  <option value="Done">Hoàn thành</option>
                </CFormSelect>
              </div>

              <div className="mb-3">
                <CFormLabel className="small fw-semibold text-secondary mb-1">
                  Mức độ ưu tiên
                </CFormLabel>
                <CFormSelect
                  size="sm"
                  value={selectedPriority}
                  onChange={(e) => onChangePriority(e.target.value as CalendarTaskPriority | '')}
                  style={{ minHeight: '36px' }}
                >
                  <option value="">Tất cả mức độ ưu tiên</option>
                  <option value="High">Ưu tiên Cao</option>
                  <option value="Medium">Ưu tiên Trung bình</option>
                  <option value="Low">Ưu tiên Thấp</option>
                </CFormSelect>
              </div>

              {scopeMode === 'mine' && viewMode !== 'workload' && (
                <div className="p-2 rounded-2 bg-light border">
                  <CFormCheck
                    id="calendarIncludeCreatedByMe"
                    label="Bao gồm công việc do tôi tạo"
                    checked={includeCreatedByMe}
                    onChange={(e) => onChangeIncludeCreatedByMe(e.target.checked)}
                    className="mb-0 fw-medium text-dark small"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        <CButton
          color="info"
          variant="outline"
          onClick={onOpenAiSummary}
          className="fw-semibold text-dark border-info d-inline-flex align-items-center gap-1 px-3"
          style={{ minHeight: '38px', fontSize: '13.5px' }}
          title="Tổng hợp thông minh dựa trên 100% số liệu thực tế trong kỳ"
        >
          <Sparkles size={15} className="text-info" />
          <span>Tổng hợp AI</span>
        </CButton>

        {meta.canCreate && onQuickCreateToday && (
          <CButton
            color="primary"
            onClick={onQuickCreateToday}
            className="fw-semibold d-inline-flex align-items-center gap-1 px-3 shadow-xs"
            style={{ minHeight: '38px', fontSize: '13.5px' }}
          >
            <Plus size={16} />
            <span>Tạo việc</span>
          </CButton>
        )}
      </div>
    </div>
  )
}
