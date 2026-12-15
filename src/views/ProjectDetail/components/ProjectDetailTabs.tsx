import React from 'react'
import { CBadge, CButton, CNav, CNavItem, CSpinner } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilBell, cilCheckCircle, cilMediaPlay } from '@coreui/icons'
import { NavLink } from 'react-router-dom'

interface Props {
  projectId: string
  isPlanning?: boolean
  canActivate?: boolean
  activating?: boolean
  hasActivationRequest?: boolean
  requestingActivation?: boolean
  showSettings?: boolean
  onQuickActivate?: () => void
  onRequestActivation?: () => void
}

const ProjectDetailTabs: React.FC<Props> = ({
  projectId,
  isPlanning = false,
  canActivate = false,
  activating = false,
  hasActivationRequest = false,
  requestingActivation = false,
  showSettings = false,
  onQuickActivate,
  onRequestActivation,
}) => {
  const base = `/projects/${projectId}`

  const tabs = [
    { label: 'Tổng quan', path: base, end: true },
    { label: 'Bảng Kanban', path: `${base}/kanban` },
    { label: 'Công việc', path: `${base}/tasks` },
    { label: 'Thành viên', path: `${base}/members` },
    { label: 'Tài liệu', path: `${base}/files` },
    ...(showSettings ? [{ label: 'Cài đặt', path: `${base}/settings` }] : []),
  ]

  return (
    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4 border-bottom pb-2">
      <CNav variant="tabs" className="border-bottom-0 flex-nowrap overflow-x-auto">
        {tabs.map((tab) => (
          <CNavItem key={tab.path}>
            <NavLink
              to={tab.path}
              end={tab.end}
              className={({ isActive }) =>
                `nav-link fw-semibold px-3 py-2 ${isActive ? 'active text-primary border-primary border-bottom-0' : 'text-body-secondary'}`
              }
            >
              {tab.label}
            </NavLink>
          </CNavItem>
        ))}
      </CNav>

      {isPlanning && canActivate && (
        <div className="d-flex align-items-center gap-2 ms-auto">
          <CButton
            color="success"
            size="sm"
            className="text-white fw-semibold d-inline-flex align-items-center gap-1 shadow-sm px-3 py-1"
            disabled={activating}
            onClick={onQuickActivate}
            title="Bắt đầu thực hiện dự án ngay"
          >
            {activating ? (
              <>
                <CSpinner size="sm" />
                <span>Đang bắt đầu...</span>
              </>
            ) : (
              <>
                <CIcon icon={cilMediaPlay} size="sm" />
                <span>Bắt đầu dự án</span>
              </>
            )}
          </CButton>
        </div>
      )}
    </div>
  )
}

export default ProjectDetailTabs
