import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowLeftRight,
  ArrowRight,
  BellRing,
  CircleHelp,
  RotateCcw,
  X,
} from 'lucide-react'
import {
  CalendarMetaDto,
  CalendarRelationFilter,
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
  CalendarPriorityDropdown,
  CalendarProjectDropdown,
} from './CalendarFilterDropdowns'

interface CalendarLegendProps {
  meta: CalendarMetaDto
  viewMode: CalendarViewMode
  scopeMode: CalendarScopeMode
  onSelectAllScope: () => void
  relationFilter: CalendarRelationFilter
  onToggleRelation: (target: Exclude<CalendarRelationFilter, null>) => void
  overdueGridFilter: boolean
  onToggleOverdueGrid: () => void
  selectedStatus: CalendarTaskStatus | ''
  onToggleStatus: (status: CalendarTaskStatus) => void
  selectedPriority: CalendarTaskPriority | ''
  onChangePriority: (priority: CalendarTaskPriority | '') => void
  projects: ProjectSummary[]
  selectedProjectId: string
  onChangeProjectId: (projectId: string) => void
  employees: EmployeeResponse[]
  selectedAssigneeId: string
  unassignedOnly: boolean
  onChangeMemberFilter: (assigneeId: string, unassignedOnly: boolean) => void
  activeBucket: QuickSummaryBucket
  onClearBucket: () => void
  hasActiveFilters: boolean
  onClearAllFilters: () => void
}

const BUCKET_BADGE_LABEL: Partial<Record<Exclude<QuickSummaryBucket, null>, string>> = {
  today: 'Việc hôm nay',
  thisWeek: 'Việc tuần này',
  unassigned: 'Chưa có người nhận',
}

interface PillChipOption {
  key: string
  label: string
  title: string
  dotColor?: string
  dotBorder?: string
  activeText: string
  activeBorder: string
  activeBg: string
  isActive: boolean
  onClick: () => void
}

export const CalendarLegend: React.FC<CalendarLegendProps> = ({
  meta,
  viewMode,
  scopeMode,
  onSelectAllScope,
  relationFilter,
  onToggleRelation,
  overdueGridFilter,
  onToggleOverdueGrid,
  selectedStatus,
  onToggleStatus,
  selectedPriority,
  onChangePriority,
  projects,
  selectedProjectId,
  onChangeProjectId,
  employees,
  selectedAssigneeId,
  unassignedOnly,
  onChangeMemberFilter,
  activeBucket,
  onClearBucket,
  hasActiveFilters,
  onClearAllFilters,
}) => {
  const [helpOpen, setHelpOpen] = useState(false)
  const helpRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (helpRef.current && !helpRef.current.contains(event.target as Node)) {
        setHelpOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const widerScopeMode: CalendarScopeMode = meta.canFilterByMember ? 'all' : 'project'
  const allScopeLabel = meta.canFilterByMember ? 'Toàn hệ thống' : 'Cả dự án'
  const isAllScopeActive = scopeMode === widerScopeMode && relationFilter === null
  const isMineActive =
    relationFilter === 'assignedToMe' || (scopeMode === 'mine' && relationFilter === null)

  const roleChips: PillChipOption[] = [
    {
      key: 'all-scope',
      label: allScopeLabel,
      title: `Xem toàn bộ công việc (${allScopeLabel})`,
      activeText: '#0f172a',
      activeBorder: '#94a3b8',
      activeBg: '#ffffff',
      isActive: isAllScopeActive,
      onClick: onSelectAllScope,
    },
    {
      key: 'assignedToMe',
      label: 'Tôi làm',
      title: 'Ô nền xanh lam nhạt: việc giao cho bạn trực tiếp thực hiện',
      dotColor: '#2563eb',
      activeText: '#1d4ed8',
      activeBorder: '#60a5fa',
      activeBg: '#ffffff',
      isActive: isMineActive,
      onClick: () => onToggleRelation('assignedToMe'),
    },
    {
      key: 'delegatedByMe',
      label: 'Tôi giao',
      title: 'Ô nền tím nhạt: việc do bạn tạo và giao cho người khác',
      dotColor: '#7c3aed',
      activeText: '#6d28d9',
      activeBorder: '#a78bfa',
      activeBg: '#ffffff',
      isActive: relationFilter === 'delegatedByMe',
      onClick: () => onToggleRelation('delegatedByMe'),
    },
    {
      key: 'colleague',
      label: 'Đồng nghiệp',
      title: 'Ô nền trắng: việc của đồng nghiệp khác trong dự án',
      dotColor: '#ffffff',
      dotBorder: '1.5px solid #64748b',
      activeText: '#334155',
      activeBorder: '#94a3b8',
      activeBg: '#ffffff',
      isActive: relationFilter === 'colleague',
      onClick: () => onToggleRelation('colleague'),
    },
  ]

  const statusChips: PillChipOption[] = [
    {
      key: 'Todo',
      label: 'Cần làm',
      title: 'Lọc trạng thái: Cần làm (vạch trái xám)',
      dotColor: '#6c757d',
      activeText: '#334155',
      activeBorder: '#94a3b8',
      activeBg: '#ffffff',
      isActive: selectedStatus === 'Todo',
      onClick: () => onToggleStatus('Todo'),
    },
    {
      key: 'InProgress',
      label: 'Đang làm',
      title: 'Lọc trạng thái: Đang làm (vạch trái xanh dương)',
      dotColor: '#0d6efd',
      activeText: '#0a58ca',
      activeBorder: '#60a5fa',
      activeBg: '#ffffff',
      isActive: selectedStatus === 'InProgress',
      onClick: () => onToggleStatus('InProgress'),
    },
    {
      key: 'Review',
      label: 'Chờ duyệt',
      title: 'Lọc trạng thái: Chờ duyệt (vạch trái cam)',
      dotColor: '#f59f00',
      activeText: '#b45309',
      activeBorder: '#fbbf24',
      activeBg: '#ffffff',
      isActive: selectedStatus === 'Review',
      onClick: () => onToggleStatus('Review'),
    },
    {
      key: 'Done',
      label: 'Hoàn thành',
      title: 'Lọc trạng thái: Hoàn thành (vạch trái xanh lá)',
      dotColor: '#198754',
      activeText: '#15803d',
      activeBorder: '#4ade80',
      activeBg: '#ffffff',
      isActive: selectedStatus === 'Done',
      onClick: () => onToggleStatus('Done'),
    },
    {
      key: 'Overdue',
      label: 'Quá hạn',
      title: 'Lọc công việc đang quá hạn trong kỳ (ô nền đỏ hồng nhạt)',
      dotColor: '#dc3545',
      activeText: '#b91c1c',
      activeBorder: '#f87171',
      activeBg: '#ffffff',
      isActive: overdueGridFilter,
      onClick: onToggleOverdueGrid,
    },
  ]

  const renderChip = (chip: PillChipOption) => (
    <button
      key={chip.key}
      type="button"
      onClick={chip.onClick}
      title={chip.title}
      aria-pressed={chip.isActive}
      className="d-inline-flex align-items-center text-nowrap"
      style={{
        height: '28px',
        padding: '0 10px',
        borderRadius: '6px',
        fontSize: '12px',
        fontWeight: chip.isActive ? 600 : 500,
        backgroundColor: chip.isActive ? chip.activeBg : 'transparent',
        color: chip.isActive ? chip.activeText : '#475569',
        border: chip.isActive ? `1px solid ${chip.activeBorder}` : '1px solid transparent',
        boxShadow: chip.isActive ? '0 1px 2px rgba(15, 23, 42, 0.06)' : 'none',
        cursor: 'pointer',
        transition: 'background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease',
      }}
    >
      {chip.dotColor && (
        <span
          className="rounded-circle flex-shrink-0 me-1"
          style={{
            width: '7.5px',
            height: '7.5px',
            backgroundColor: chip.dotColor,
            border: chip.dotBorder,
            display: 'inline-block',
          }}
        />
      )}
      <span>{chip.label}</span>
    </button>
  )

  const bucketLabel = activeBucket ? BUCKET_BADGE_LABEL[activeBucket] : undefined

  return (
    <div
      className="px-3 py-2 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2"
      style={{ backgroundColor: '#fafbfc' }}
    >
      {/* Trái: Chọn Dự án, Thành viên (Admin), Ưu tiên & nút Đặt lại gọn trên 1 hàng */}
      <div className="d-flex flex-wrap align-items-center gap-2">
        <CalendarProjectDropdown
          projects={projects}
          selectedProjectId={selectedProjectId}
          onChangeProjectId={onChangeProjectId}
        />

        {meta.canFilterByMember && viewMode !== 'workload' && (
          <CalendarMemberDropdown
            employees={employees}
            selectedAssigneeId={selectedAssigneeId}
            unassignedOnly={unassignedOnly}
            onChangeMemberFilter={onChangeMemberFilter}
          />
        )}

        <CalendarPriorityDropdown
          selectedPriority={selectedPriority}
          onChangePriority={onChangePriority}
        />

        {bucketLabel && (
          <span
            className="d-inline-flex align-items-center gap-1 rounded-3 px-2 fw-semibold"
            style={{
              height: '34px',
              fontSize: '12px',
              backgroundColor: '#eff6ff',
              color: '#1d4ed8',
              border: '1px solid #93c5fd',
            }}
          >
            <span>{bucketLabel}</span>
            <button
              type="button"
              onClick={onClearBucket}
              className="border-0 bg-transparent text-primary p-0 d-inline-flex align-items-center ms-1"
              title="Bỏ lọc thẻ thống kê"
              aria-label="Bỏ lọc thẻ thống kê"
            >
              <X size={13} />
            </button>
          </span>
        )}

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearAllFilters}
            className="border-0 bg-transparent text-danger fw-semibold d-inline-flex align-items-center gap-1 px-1"
            style={{ height: '34px', fontSize: '12.5px' }}
            title="Xóa toàn bộ điều kiện lọc"
          >
            <RotateCcw size={13} />
            <span>Đặt lại</span>
          </button>
        )}
      </div>

      {/* Góc phải trên màn hình Lịch: 2 khay chấm tròn chú thích kiêm lọc 1 chạm */}
      <div className="d-flex flex-wrap align-items-center justify-content-end gap-2 ms-auto">
        {viewMode !== 'workload' && (
          <div
            role="group"
            aria-label="Lọc theo vai trò ô công việc"
            className="d-inline-flex flex-wrap align-items-center rounded-3"
            style={{
              backgroundColor: '#f1f5f9',
              padding: '2px',
              border: '1px solid #e2e8f0',
              gap: '2px',
            }}
          >
            {roleChips.map(renderChip)}
          </div>
        )}

        <div
          role="group"
          aria-label="Lọc theo trạng thái công việc"
          className="d-inline-flex flex-wrap align-items-center rounded-3"
          style={{
            backgroundColor: '#f1f5f9',
            padding: '2px',
            border: '1px solid #e2e8f0',
            gap: '2px',
          }}
        >
          {(viewMode === 'workload'
            ? statusChips.filter((c) => c.key !== 'Overdue')
            : statusChips
          ).map(renderChip)}
        </div>

          <div className="position-relative" ref={helpRef}>
            <button
              type="button"
              onClick={() => setHelpOpen((prev) => !prev)}
              className="rounded-circle d-inline-flex align-items-center justify-content-center"
              style={{
                width: '30px',
                height: '30px',
                backgroundColor: helpOpen ? '#1e293b' : '#ffffff',
                color: helpOpen ? '#ffffff' : '#64748b',
                border: '1px solid #e2e8f0',
              }}
              title="Giải thích màu sắc & ký hiệu trên Lịch"
              aria-label="Giải thích màu sắc & ký hiệu trên Lịch"
            >
              <CircleHelp size={15} />
            </button>

            {helpOpen && (
              <div
                className="position-absolute end-0 bg-white border rounded-3 shadow-lg p-3 mt-1 text-start"
                style={{
                  top: '100%',
                  zIndex: 1065,
                  width: 'min(345px, calc(100vw - 32px))',
                  fontSize: '12.5px',
                }}
              >
                <div className="d-flex justify-content-between align-items-center pb-2 mb-2 border-bottom">
                  <span className="fw-bold text-dark">Chú thích màu ô việc &amp; ký hiệu</span>
                  <button
                    type="button"
                    onClick={() => setHelpOpen(false)}
                    className="border-0 bg-transparent text-secondary p-0 d-inline-flex align-items-center"
                    aria-label="Đóng chú thích"
                  >
                    <X size={15} />
                  </button>
                </div>

                <div className="d-flex flex-column gap-1.5 mb-2 text-dark">
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <span
                      className="rounded-1 flex-shrink-0"
                      style={{
                        width: '18px',
                        height: '13px',
                        backgroundColor: '#e8f2ff',
                        border: '1px solid #9ec5fe',
                        display: 'inline-block',
                      }}
                    />
                    <span>
                      <strong>Ô xanh nhạt (Tôi làm):</strong> việc giao cho bạn
                    </span>
                  </div>
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <span
                      className="rounded-1 flex-shrink-0"
                      style={{
                        width: '18px',
                        height: '13px',
                        backgroundColor: '#f3edff',
                        border: '1px solid #c9b2ff',
                        display: 'inline-block',
                      }}
                    />
                    <span>
                      <strong>Ô tím nhạt (Tôi giao):</strong> việc bạn tạo giao người khác
                    </span>
                  </div>
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <span
                      className="rounded-1 flex-shrink-0"
                      style={{
                        width: '18px',
                        height: '13px',
                        backgroundColor: '#ffffff',
                        border: '1px solid #dee2e6',
                        display: 'inline-block',
                      }}
                    />
                    <span>
                      <strong>Ô trắng (Đồng nghiệp):</strong> việc của thành viên khác
                    </span>
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    <span
                      className="rounded-1 flex-shrink-0"
                      style={{
                        width: '18px',
                        height: '13px',
                        backgroundColor: '#fdecec',
                        border: '1px solid #f5b5b5',
                        display: 'inline-block',
                      }}
                    />
                    <span>
                      <strong>Ô đỏ hồng (Quá hạn):</strong> đã trễ hạn hoàn thành
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-top d-flex flex-column gap-1 text-dark">
                  <div className="d-flex align-items-center gap-2">
                    <ArrowLeftRight size={13} className="text-primary flex-shrink-0" />
                    <span>Ngày giữa của công việc kéo dài nhiều ngày</span>
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    <ArrowRight size={13} className="text-danger flex-shrink-0" />
                    <span>Ngày kết thúc / hạn chót của việc nhiều ngày</span>
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    <BellRing size={13} className="text-warning-emphasis flex-shrink-0" />
                    <span>Gửi nhắc tiến độ (Quản lý dự án / Admin)</span>
                  </div>
                </div>
              </div>
            )}
          </div>
      </div>
    </div>
  )
}
