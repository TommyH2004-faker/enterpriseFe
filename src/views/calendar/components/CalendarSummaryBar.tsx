import React from 'react'
import { CBadge, CCard, CCardBody, CCol, CRow, CSpinner } from '@coreui/react'
import {
  AlertTriangle,
  CalendarCheck2,
  CalendarClock,
  Inbox,
  UserX,
  type LucideIcon,
} from 'lucide-react'
import { CalendarSummaryDto } from 'src/types/calendar'
import { QuickSummaryBucket } from '../calendarHelpers'

interface CalendarSummaryBarProps {
  summary: CalendarSummaryDto | null
  loading: boolean
  activeBucket: QuickSummaryBucket
  onSelectBucket: (bucket: QuickSummaryBucket) => void
}

interface SummaryCardConfig {
  key: Exclude<QuickSummaryBucket, null>
  label: string
  count: number
  valueClass: string
  iconBoxClass: string
  ringColor: string
  Icon: LucideIcon
}

export const CalendarSummaryBar: React.FC<CalendarSummaryBarProps> = ({
  summary,
  loading,
  activeBucket,
  onSelectBucket,
}) => {
  const isAdminMode = Boolean(summary?.meta?.canFilterByMember)

  const cards: SummaryCardConfig[] = isAdminMode
    ? [
        {
          key: 'overdue',
          label: 'Quá hạn toàn đội',
          count: summary?.overdue ?? 0,
          valueClass: 'text-danger',
          iconBoxClass: 'bg-danger bg-opacity-10 text-danger',
          ringColor: '#dc3545',
          Icon: AlertTriangle,
        },
        {
          key: 'thisWeek',
          label: 'Đến hạn tuần này',
          count: summary?.thisWeek ?? 0,
          valueClass: 'text-primary',
          iconBoxClass: 'bg-primary bg-opacity-10 text-primary',
          ringColor: '#0d6efd',
          Icon: CalendarClock,
        },
        {
          key: 'unassigned',
          label: 'Chưa có người nhận',
          count: summary?.unassigned ?? 0,
          valueClass: 'text-warning-emphasis',
          iconBoxClass: 'bg-warning bg-opacity-10 text-warning-emphasis',
          ringColor: '#f59f00',
          Icon: UserX,
        },
        {
          key: 'unscheduled',
          label: 'Chưa xếp lịch',
          count: summary?.unscheduled ?? 0,
          valueClass: 'text-dark',
          iconBoxClass: 'bg-secondary bg-opacity-10 text-secondary',
          ringColor: '#495057',
          Icon: Inbox,
        },
      ]
    : [
        {
          key: 'overdue',
          label: 'Việc quá hạn',
          count: summary?.overdue ?? 0,
          valueClass: 'text-danger',
          iconBoxClass: 'bg-danger bg-opacity-10 text-danger',
          ringColor: '#dc3545',
          Icon: AlertTriangle,
        },
        {
          key: 'today',
          label: 'Việc hôm nay',
          count: summary?.today ?? 0,
          valueClass: 'text-success',
          iconBoxClass: 'bg-success bg-opacity-10 text-success',
          ringColor: '#198754',
          Icon: CalendarCheck2,
        },
        {
          key: 'thisWeek',
          label: 'Việc tuần này',
          count: summary?.thisWeek ?? 0,
          valueClass: 'text-primary',
          iconBoxClass: 'bg-primary bg-opacity-10 text-primary',
          ringColor: '#0d6efd',
          Icon: CalendarClock,
        },
        {
          key: 'unscheduled',
          label: 'Chưa xếp lịch',
          count: summary?.unscheduled ?? 0,
          valueClass: 'text-dark',
          iconBoxClass: 'bg-secondary bg-opacity-10 text-secondary',
          ringColor: '#495057',
          Icon: Inbox,
        },
      ]

  return (
    <CRow className="g-3 mb-3">
      {cards.map((card) => {
        const isActive = activeBucket === card.key
        const IconComp = card.Icon
        return (
          <CCol xs={12} sm={6} xl={3} key={card.key}>
            <CCard
              role="button"
              tabIndex={0}
              onClick={() => onSelectBucket(isActive ? null : card.key)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelectBucket(isActive ? null : card.key)
                }
              }}
              className="h-100 border-0 shadow-sm rounded-3 bg-white"
              style={{
                cursor: 'pointer',
                boxShadow: isActive
                  ? `0 0 0 2px ${card.ringColor}, 0 2px 8px rgba(0,0,0,0.06)`
                  : undefined,
                transition: 'box-shadow 0.15s ease',
              }}
            >
              <CCardBody className="d-flex justify-content-between align-items-center py-3 px-3 px-md-4 gap-2">
                <div className="min-w-0">
                  <div className="d-flex align-items-center gap-2">
                    <span className="text-secondary fw-medium text-truncate" style={{ fontSize: '13px' }}>
                      {card.label}
                    </span>
                    {isActive && (
                      <CBadge color="dark" className="fw-normal" style={{ fontSize: '10px' }}>
                        Đang lọc
                      </CBadge>
                    )}
                  </div>
                  <div className={`fs-3 fw-bold lh-1 mt-2 ${card.valueClass}`}>
                    {loading && !summary ? <CSpinner size="sm" /> : card.count}
                  </div>
                </div>

                <div
                  className={`rounded-3 d-flex align-items-center justify-content-center flex-shrink-0 ${card.iconBoxClass}`}
                  style={{ width: '44px', height: '44px' }}
                >
                  <IconComp size={20} strokeWidth={2} />
                </div>
              </CCardBody>
            </CCard>
          </CCol>
        )
      })}
    </CRow>
  )
}
