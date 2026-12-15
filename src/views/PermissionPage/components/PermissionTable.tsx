import React from 'react'
import {
  CBadge,
  CCard,
  CCardBody,
  CCardHeader,
  CCol,
  CRow,
  CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import {
  cilCheckCircle,
  cilChevronBottom,
  cilChevronRight,
  cilFolder,
} from '@coreui/icons'
import type { PermissionModuleGroup } from '../hooks/usePermission'

interface PermissionTableProps {
  groups: PermissionModuleGroup[]
  loading: boolean
  collapsedModules: Set<string>
  onToggleModule: (moduleKey: string) => void
}

const PermissionTable: React.FC<PermissionTableProps> = ({
  groups,
  loading,
  collapsedModules,
  onToggleModule,
}) => {
  if (loading) {
    return (
      <CCard className="border-0 shadow-sm">
        <CCardBody className="text-center py-5">
          <CSpinner color="primary" />
          <div className="mt-2 small text-body-secondary">
            Đang tải danh mục quyền hệ thống...
          </div>
        </CCardBody>
      </CCard>
    )
  }

  if (groups.length === 0) {
    return (
      <CCard className="border-0 shadow-sm">
        <CCardBody className="text-center py-5 text-body-secondary">
          Không tìm thấy quyền chức năng phù hợp với điều kiện lọc hiện tại.
        </CCardBody>
      </CCard>
    )
  }

  return (
    <div className="d-flex flex-column gap-3">
      {groups.map((group, groupIndex) => {
        const isCollapsed = collapsedModules.has(group.key)

        return (
          <CCard key={group.key} className="border-0 shadow-sm overflow-hidden">
            <CCardHeader
              role="button"
              tabIndex={0}
              onClick={() => onToggleModule(group.key)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onToggleModule(group.key)
                }
              }}
              className="bg-body-tertiary py-3 px-3 px-md-4 d-flex flex-wrap align-items-center justify-content-between gap-2"
              style={{ cursor: 'pointer' }}
            >
              <div className="d-flex align-items-start gap-3 min-w-0">
                <div
                  className="rounded-3 bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center flex-shrink-0 fw-bold"
                  style={{ width: 38, height: 38, fontSize: '0.85rem' }}
                >
                  {String(groupIndex + 1).padStart(2, '0')}
                </div>

                <div className="min-w-0">
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <span className="fw-semibold fs-6 text-body-emphasis">
                      {group.label}
                    </span>
                    <CBadge
                      color="primary"
                      shape="rounded-pill"
                      className="bg-opacity-10 text-primary border border-primary border-opacity-25 fw-medium"
                    >
                      {group.permissions.length} quyền
                    </CBadge>
                  </div>
                  <div className="small text-body-secondary mt-1">
                    {group.description}
                  </div>
                </div>
              </div>

              <div className="d-flex align-items-center gap-2 text-body-secondary small flex-shrink-0">
                <span className="d-none d-sm-inline">
                  {isCollapsed ? 'Mở rộng' : 'Thu gọn'}
                </span>
                <CIcon
                  icon={isCollapsed ? cilChevronRight : cilChevronBottom}
                  size="sm"
                />
              </div>
            </CCardHeader>

            {!isCollapsed && (
              <CCardBody className="p-3 p-md-4">
                <CRow className="g-3">
                  {group.permissions.map((permission, permIndex) => (
                    <CCol key={permission.id} xs={12} md={6}>
                      <div className="h-100 p-3 rounded-3 border bg-body d-flex align-items-start gap-2">
                        <CIcon
                          icon={cilCheckCircle}
                          className="text-primary mt-1 flex-shrink-0"
                          size="sm"
                        />
                        <div className="min-w-0 flex-grow-1">
                          <div className="fw-semibold text-body-emphasis">
                            <span className="text-body-secondary me-1 small fw-normal">
                              {permIndex + 1}.
                            </span>
                            {permission.vnLabel}
                          </div>
                          <div className="small text-body-secondary mt-1">
                            {permission.vnDescription}
                          </div>
                        </div>
                      </div>
                    </CCol>
                  ))}
                </CRow>
              </CCardBody>
            )}
          </CCard>
        )
      })}
    </div>
  )
}

export default PermissionTable
