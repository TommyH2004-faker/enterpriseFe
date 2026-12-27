import React from 'react'
import { CCard, CCardBody, CNav, CNavItem, CNavLink } from '@coreui/react'
import { ReportTabKey } from 'src/types/reports'

interface ReportsTabsProps {
  activeTab: ReportTabKey
  canViewDepartmentSummary?: boolean
  onTabChange: (tab: ReportTabKey) => void
}

const REPORT_TABS: Array<{ key: ReportTabKey; label: string }> = [
  { key: 'overview', label: 'Tổng quan & Xu hướng' },
  { key: 'projects', label: 'Tiến độ dự án' },
  { key: 'employees', label: 'Hiệu suất nhân viên' },
  { key: 'departments', label: 'Tổng hợp phòng ban' },
]

const ReportsTabs: React.FC<ReportsTabsProps> = ({
  activeTab,
  canViewDepartmentSummary = true,
  onTabChange,
}) => {
  const visibleTabs = canViewDepartmentSummary
    ? REPORT_TABS
    : REPORT_TABS.filter((tab) => tab.key !== 'departments')

  return (
    <CCard className="mb-3 shadow-sm border-0">
      <CCardBody className="pb-0">
        <CNav variant="tabs" className="border-bottom-0">
          {visibleTabs.map((tab) => (
            <CNavItem key={tab.key}>
              <CNavLink
                role="button"
                active={activeTab === tab.key}
                onClick={() => onTabChange(tab.key)}
                style={{ cursor: 'pointer' }}
              >
                {tab.label}
              </CNavLink>
            </CNavItem>
          ))}
        </CNav>
      </CCardBody>
    </CCard>
  )
}

export default ReportsTabs
