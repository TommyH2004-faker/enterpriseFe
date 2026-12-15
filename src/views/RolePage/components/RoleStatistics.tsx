import React from 'react'
import { CCard, CCardBody, CCol, CRow } from '@coreui/react'
import { cilLayers, cilLockLocked, cilSettings } from '@coreui/icons'
import CIcon from '@coreui/icons-react'
import { ROLE_MESSAGES } from '../contants/RoleConstants'

interface RoleStatisticsProps {
  totalRoles: number
  systemRolesCount: number
  customRolesCount: number
}

const RoleStatistics: React.FC<RoleStatisticsProps> = ({
  totalRoles,
  systemRolesCount,
  customRolesCount,
}) => {
  return (
    <CRow className="g-3 mb-4">
      <CCol xs={12} sm={4}>
        <CCard className="border-0 shadow-sm h-100">
          <CCardBody className="d-flex align-items-center">
            <div className="bg-primary bg-opacity-10 rounded p-3 me-3">
              <CIcon icon={cilLayers} size="xl" className="text-primary" />
            </div>
            <div>
              <div className="text-body-secondary small">
                {ROLE_MESSAGES.STAT_TOTAL_ROLES}
              </div>
              <div className="fs-4 fw-semibold">{totalRoles}</div>
            </div>
          </CCardBody>
        </CCard>
      </CCol>

      <CCol xs={12} sm={4}>
        <CCard className="border-0 shadow-sm h-100">
          <CCardBody className="d-flex align-items-center">
            <div className="bg-info bg-opacity-10 rounded p-3 me-3">
              <CIcon icon={cilLockLocked} size="xl" className="text-info" />
            </div>
            <div>
              <div className="text-body-secondary small">
                {ROLE_MESSAGES.STAT_SYSTEM_ROLES}
              </div>
              <div className="fs-4 fw-semibold">{systemRolesCount}</div>
            </div>
          </CCardBody>
        </CCard>
      </CCol>

      <CCol xs={12} sm={4}>
        <CCard className="border-0 shadow-sm h-100">
          <CCardBody className="d-flex align-items-center">
            <div className="bg-success bg-opacity-10 rounded p-3 me-3">
              <CIcon icon={cilSettings} size="xl" className="text-success" />
            </div>
            <div>
              <div className="text-body-secondary small">
                {ROLE_MESSAGES.STAT_CUSTOM_ROLES}
              </div>
              <div className="fs-4 fw-semibold">{customRolesCount}</div>
            </div>
          </CCardBody>
        </CCard>
      </CCol>
    </CRow>
  )
}

export default RoleStatistics
