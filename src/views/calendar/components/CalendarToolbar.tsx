import React, { useEffect, useRef, useState } from 'react'
import { CBadge, CButton, CFormInput } from '@coreui/react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Inbox,
  ListTodo,
  Plus,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import { CalendarMetaDto, CalendarViewMode } from 'src/types/calendar'

interface CalendarToolbarProps {
  meta: CalendarMetaDto
  periodLabel: string
  viewMode: CalendarViewMode
  onChangeViewMode: (view: CalendarViewMode) => void
  searchQuery: string
  onChangeSearchQuery: (value: string) => void
  attentionCount?: number
  onOpenSideDrawer?: () => void
  onPrev: () => void
  onNext: () => void
  onToday: () => void
  onOpenAiSummary: () => void
  onQuickCreateToday?: () => void
}

const VIEW_TABS: Array<{
  key: CalendarViewMode
  label: string
  Icon: React.ComponentType<{ size?: number }>
  adminOnly?: boolean
}> = [
  { key: 'week', label: 'Tuần', Icon: Columns3 },
  { key: 'month', label: 'Tháng', Icon: CalendarDays },
  { key: 'agenda', label: 'Danh sách', Icon: ListTodo },
  { key: 'workload', label: 'Theo người', Icon: Users, adminOnly: true },
]

export const CalendarToolbar: React.FC<CalendarToolbarProps> = ({
  meta,
  periodLabel,
  viewMode,
  onChangeViewMode,
  searchQuery,
  onChangeSearchQuery,
  attentionCount = 0,
  onOpenSideDrawer,
  onPrev,
  onNext,
  onToday,
  onOpenAiSummary,
  onQuickCreateToday,
}) => {
  const [searchOpen, setSearchOpen] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus()
    }
  }, [searchOpen])

  const searchPlaceholder =
    viewMode === 'week' ? 'Tìm trong tuần này...' : 'Tìm trong tháng này...'
  const isSearchExpanded = searchOpen || searchQuery.length > 0

  return (
    <div className="bg-white border-bottom px-3 py-2.5 d-flex flex-wrap justify-content-between align-items-center gap-2" style={{ paddingTop: '10px', paddingBottom: '10px' }}>
      {/* Trái: Điều hướng kỳ + Hôm nay + Cần lưu ý */}
      <div className="d-flex align-items-center flex-wrap gap-2">
        <div
          className="d-inline-flex align-items-center rounded-3"
          style={{
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            padding: '2px',
          }}
        >
          <button
            type="button"
            onClick={onPrev}
            className="border-0 bg-transparent rounded-2 d-inline-flex align-items-center justify-content-center text-dark"
            style={{ width: '32px', height: '32px' }}
            title="Kỳ trước"
            aria-label="Kỳ trước"
          >
            <ChevronLeft size={16} />
          </button>
          <span
            className="fw-bold text-dark px-2 px-sm-3 text-center text-capitalize"
            style={{ minWidth: 'min(150px, 40vw)', fontSize: '13.5px' }}
          >
            {periodLabel}
          </span>
          <button
            type="button"
            onClick={onNext}
            className="border-0 bg-transparent rounded-2 d-inline-flex align-items-center justify-content-center text-dark"
            style={{ width: '32px', height: '32px' }}
            title="Kỳ sau"
            aria-label="Kỳ sau"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <button
          type="button"
          onClick={onToday}
          className="fw-semibold text-dark bg-white rounded-3 px-2.5"
          style={{
            height: '36px',
            padding: '0 12px',
            fontSize: '13px',
            border: '1px solid #e2e8f0',
          }}
        >
          Hôm nay
        </button>

        {onOpenSideDrawer && (
          <button
            type="button"
            onClick={onOpenSideDrawer}
            className="fw-medium text-dark bg-white rounded-3 d-inline-flex align-items-center gap-1.5"
            style={{
              height: '36px',
              padding: '0 12px',
              fontSize: '13px',
              border: '1px solid #e2e8f0',
            }}
            title="Xem nhanh việc quá hạn & chưa xếp lịch"
          >
            <Inbox size={15} className="text-secondary me-1" />
            <span className="d-none d-sm-inline">Cần lưu ý</span>
            {attentionCount > 0 && (
              <CBadge color="danger" shape="rounded-pill" className="ms-1">
                {attentionCount}
              </CBadge>
            )}
          </button>
        )}
      </div>

      {/* Giữa: Segmented Control chuyển chế độ xem tinh gọn */}
      <div className="mw-100 overflow-x-auto">
        <div
          role="group"
          aria-label="Chế độ xem lịch"
          className="d-inline-flex align-items-center flex-nowrap rounded-3"
          style={{
            backgroundColor: '#f1f5f9',
            padding: '3px',
            border: '1px solid #e2e8f0',
          }}
        >
          {VIEW_TABS.filter((tab) => !tab.adminOnly || meta.canFilterByMember).map((tab) => {
            const active = viewMode === tab.key
            const IconComp = tab.Icon
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onChangeViewMode(tab.key)}
                className="border-0 rounded-2 d-inline-flex align-items-center gap-1.5 text-nowrap"
                style={{
                  height: '30px',
                  padding: '0 12px',
                  fontSize: '13px',
                  fontWeight: active ? 600 : 500,
                  backgroundColor: active ? '#ffffff' : 'transparent',
                  color: active ? '#1e293b' : '#64748b',
                  boxShadow: active ? '0 1px 2px rgba(15, 23, 42, 0.08)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                <IconComp size={14} />
                <span className="ms-1">{tab.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Phải: Tìm kiếm + Tổng hợp AI + Tạo việc */}
      <div className="d-flex align-items-center flex-wrap gap-2">
        {viewMode !== 'workload' &&
          (isSearchExpanded ? (
            <div
              className="position-relative d-inline-flex align-items-center"
              style={{ width: 'min(220px, 100%)' }}
            >
              <Search
                size={14}
                className="text-secondary position-absolute"
                style={{ left: '10px', pointerEvents: 'none' }}
              />
              <CFormInput
                ref={searchInputRef}
                value={searchQuery}
                onChange={(e) => onChangeSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    onChangeSearchQuery('')
                    setSearchOpen(false)
                  }
                }}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                style={{
                  height: '36px',
                  fontSize: '13px',
                  paddingLeft: '30px',
                  paddingRight: '28px',
                  borderRadius: '8px',
                }}
              />
              <button
                type="button"
                onClick={() => {
                  onChangeSearchQuery('')
                  setSearchOpen(false)
                }}
                className="border-0 bg-transparent text-secondary p-0 position-absolute d-inline-flex align-items-center justify-content-center"
                style={{ right: '6px', width: '22px', height: '22px' }}
                title="Đóng và xóa tìm kiếm"
                aria-label="Đóng và xóa tìm kiếm"
              >
                <X size={14} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="bg-white text-dark rounded-3 d-inline-flex align-items-center justify-content-center"
              style={{
                width: '36px',
                height: '36px',
                border: '1px solid #e2e8f0',
              }}
              title={searchPlaceholder}
              aria-label={searchPlaceholder}
            >
              <Search size={15} />
            </button>
          ))}

        <button
          type="button"
          onClick={onOpenAiSummary}
          className="bg-white fw-semibold text-dark rounded-3 d-inline-flex align-items-center gap-1.5"
          style={{
            height: '36px',
            padding: '0 12px',
            fontSize: '13px',
            border: '1px solid #bae6fd',
            backgroundColor: '#f0f9ff',
          }}
          title="Tổng hợp thông minh dựa trên 100% số liệu thực tế trong kỳ"
        >
          <Sparkles size={14} className="text-info me-1" />
          <span>Tổng hợp AI</span>
        </button>

        {meta.canCreate && onQuickCreateToday && (
          <CButton
            color="primary"
            onClick={onQuickCreateToday}
            className="fw-semibold d-inline-flex align-items-center gap-1 px-3 rounded-3"
            style={{ height: '36px', fontSize: '13px' }}
          >
            <Plus size={15} />
            <span>Tạo việc</span>
          </CButton>
        )}
      </div>
    </div>
  )
}
