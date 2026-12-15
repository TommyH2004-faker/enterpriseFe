import React from 'react'
import { CCard, CCardBody } from '@coreui/react'
import CIcon from '@coreui/icons-react'

export type DashboardColor = 'primary' | 'info' | 'success' | 'warning' | 'danger'

export interface DashboardStatCardProps {
  title: string
  value: number
  subtitle?: string
  icon: string | string[]
  color: DashboardColor
  onClick?: () => void
}

const DashboardStatCard: React.FC<DashboardStatCardProps> = ({ title, value, subtitle, icon, color, onClick }) => (
  <CCard
    className={`h-100 shadow-sm border-0 ${onClick ? 'cursor-pointer' : ''}`}
    style={onClick ? { cursor: 'pointer' } : undefined}
    onClick={onClick}
    role={onClick ? 'button' : undefined}
    tabIndex={onClick ? 0 : undefined}
    onKeyDown={
      onClick
        ? (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onClick()
            }
          }
        : undefined
    }
  >
    <CCardBody className="p-4">
      <div className="mb-3">
        <div
          className={`bg-${color} bg-opacity-10 text-${color} rounded d-inline-flex align-items-center justify-content-center`}
          style={{ width: '48px', height: '48px' }}
        >
          <CIcon icon={icon} size="xl" />
        </div>
      </div>
      <div className="fw-bold" style={{ fontSize: '28px' }}>
        {Number.isFinite(value) ? value.toLocaleString('vi-VN') : 0}
      </div>
      <div
        className="text-uppercase text-muted small fw-semibold"
        style={{ letterSpacing: '0.03em' }}
      >
        {title}
      </div>
      {subtitle && (
        <div className="text-body-secondary small mt-1">
          {subtitle}
        </div>
      )}
    </CCardBody>
  </CCard>
)

export default DashboardStatCard