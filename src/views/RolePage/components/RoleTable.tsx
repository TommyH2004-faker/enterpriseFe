import React from 'react'
import {
  CBadge,
  CButton,
  CCardBody,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react'
import {
  cilChevronBottom,
  cilChevronTop,
  cilInfo,
  cilLockLocked,
  cilPencil,
  cilPlus,
  cilShieldAlt,
  cilTrash,
} from '@coreui/icons'
import CIcon from '@coreui/icons-react'
import {
  getRoleDescription,
  getRoleDisplayName,
  isSystemRole,
} from 'src/constants/rbacMetadata'
import type { Role } from 'src/types/role'
import { ROLE_MESSAGES, ROLE_TABLE_CONFIG } from '../contants/RoleConstants'

interface RoleTableProps {
  roles: Role[]
  loading: boolean
  sortBy: string
  sortDescending: boolean
  onSort: (field: string) => void
  onViewDetail: (role: Role) => void
  onEdit: (role: Role) => void
  onDelete: (role: Role) => void
  onPermissions: (role: Role) => void
  onAddClick: () => void
}

const RoleTable: React.FC<RoleTableProps> = ({
  roles,
  loading,
  sortBy,
  sortDescending,
  onSort,
  onViewDetail,
  onEdit,
  onDelete,
  onPermissions,
  onAddClick,
}) => {
  const renderSortableHeader = (field: string, label: string) => (
    <CTableHeaderCell role="button" onClick={() => onSort(field)}>
      <div className="d-flex align-items-center gap-1">
        {label}
        {sortBy === field && (
          <CIcon
            icon={sortDescending ? cilChevronBottom : cilChevronTop}
            size="sm"
          />
        )}
      </div>
    </CTableHeaderCell>
  )

  if (loading) {
    return (
      <CCardBody
        className="d-flex justify-content-center align-items-center"
        style={{ minHeight: 260 }}
      >
        <CSpinner color="primary" />
      </CCardBody>
    )
  }

  if (roles.length === 0) {
    return (
      <CCardBody className="text-center py-5">
        <CIcon
          icon={cilInfo}
          size="3xl"
          className="text-body-secondary mb-3"
        />
        <h5>{ROLE_MESSAGES.EMPTY_NO_ROLES}</h5>
        <p className="text-body-secondary mb-3">
          {ROLE_MESSAGES.EMPTY_NO_RESULTS}
        </p>
        <CButton color="primary" onClick={onAddClick}>
          <CIcon icon={cilPlus} className="me-2" />
          {ROLE_MESSAGES.BTN_ADD_ROLE}
        </CButton>
      </CCardBody>
    )
  }

  return (
    <CCardBody className="p-0">
      <CTable hover responsive align="middle" className="mb-0">
        <CTableHead>
          <CTableRow>
            {renderSortableHeader('DisplayName', ROLE_MESSAGES.TABLE_HEADER_NAME)}
            <CTableHeaderCell style={{ minWidth: '240px' }}>
              {ROLE_MESSAGES.TABLE_HEADER_DESC}
            </CTableHeaderCell>
            <CTableHeaderCell style={{ minWidth: '150px' }}>
              {ROLE_MESSAGES.TABLE_HEADER_TYPE}
            </CTableHeaderCell>
            <CTableHeaderCell className="text-center" style={{ minWidth: '105px' }}>
              {ROLE_MESSAGES.TABLE_HEADER_PERMISSIONS}
            </CTableHeaderCell>
            <CTableHeaderCell className="text-center" style={{ minWidth: '125px' }}>
              {ROLE_MESSAGES.TABLE_HEADER_USERS}
            </CTableHeaderCell>
            <CTableHeaderCell
              className="text-end"
              style={{ minWidth: ROLE_TABLE_CONFIG.ACTIONS_WIDTH }}
            >
              {ROLE_MESSAGES.TABLE_HEADER_ACTIONS}
            </CTableHeaderCell>
          </CTableRow>
        </CTableHead>

        <CTableBody>
          {roles.map((role) => {
            const systemRole = isSystemRole(role)
            const displayName = getRoleDisplayName(role)
            const description = getRoleDescription(role)
            const permCount = role.permissionCount ?? 0
            const userCount = role.userCount ?? 0

            return (
              <CTableRow key={role.id}>
                <CTableDataCell>
                  <div className="fw-semibold text-body-emphasis">
                    {displayName}
                  </div>
                </CTableDataCell>

                <CTableDataCell>
                  <span className="text-body-secondary small">{description}</span>
                </CTableDataCell>

                <CTableDataCell>
                  {systemRole ? (
                    <CBadge
                      color="primary"
                      shape="rounded-pill"
                      className="d-inline-flex align-items-center gap-1 bg-opacity-10 text-primary border border-primary border-opacity-25 fw-medium"
                    >
                      <CIcon icon={cilLockLocked} size="sm" />
                      <span>{ROLE_MESSAGES.TYPE_SYSTEM}</span>
                    </CBadge>
                  ) : (
                    <CBadge
                      color="success"
                      shape="rounded-pill"
                      className="bg-opacity-10 text-success border border-success border-opacity-25 fw-medium"
                    >
                      {ROLE_MESSAGES.TYPE_CUSTOM}
                    </CBadge>
                  )}
                </CTableDataCell>

                <CTableDataCell className="text-center">
                  <CBadge color="secondary" shape="rounded-pill">
                    {permCount} quyền
                  </CBadge>
                </CTableDataCell>

                <CTableDataCell className="text-center">
                  <span className="fw-medium">{userCount}</span>
                  <span className="text-body-secondary small"> tài khoản</span>
                </CTableDataCell>

                <CTableDataCell className="text-end">
                  <div className="d-inline-flex justify-content-end gap-1">
                    <CButton
                      color="info"
                      variant="outline"
                      size="sm"
                      title={ROLE_MESSAGES.TOOLTIP_DETAIL}
                      onClick={() => onViewDetail(role)}
                    >
                      <CIcon icon={cilInfo} />
                    </CButton>

                    {!systemRole && (
                      <>
                        <CButton
                          color="primary"
                          variant="outline"
                          size="sm"
                          title={ROLE_MESSAGES.TOOLTIP_PERMISSIONS}
                          onClick={() => onPermissions(role)}
                        >
                          <CIcon icon={cilShieldAlt} />
                        </CButton>

                        <CButton
                          color="warning"
                          variant="outline"
                          size="sm"
                          title={ROLE_MESSAGES.TOOLTIP_EDIT}
                          onClick={() => onEdit(role)}
                        >
                          <CIcon icon={cilPencil} />
                        </CButton>

                        <CButton
                          color="danger"
                          variant="outline"
                          size="sm"
                          title={
                            userCount > 0
                              ? 'Không thể xóa vì đang có người dùng sử dụng'
                              : ROLE_MESSAGES.TOOLTIP_DELETE
                          }
                          disabled={userCount > 0}
                          onClick={() => onDelete(role)}
                        >
                          <CIcon icon={cilTrash} />
                        </CButton>
                      </>
                    )}
                  </div>
                </CTableDataCell>
              </CTableRow>
            )
          })}
        </CTableBody>
      </CTable>
    </CCardBody>
  )
}

export default RoleTable
