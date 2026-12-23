import React from 'react'
import {
  CCardBody,
  CCol,
  CFormInput,
  CFormSelect,
  CRow,
} from '@coreui/react'
import { getRoleDisplayName } from 'src/constants/rbacMetadata'

export interface RoleFilterOption {
  id: string
  code: string
  displayName: string
}

interface Props {
  search: string
  statusFilter: string
  roleFilter: string
  roleOptions?: RoleFilterOption[]
  onSearchChange: (value: string) => void
  onStatusFilterChange: (value: string) => void
  onRoleFilterChange: (value: string) => void
}

const DEFAULT_ROLE_OPTIONS: RoleFilterOption[] = [
  { id: 'SUPER_ADMIN', code: 'SUPER_ADMIN', displayName: 'Quản trị viên cấp cao' },
  { id: 'ORG_ADMIN', code: 'ORG_ADMIN', displayName: 'Quản trị viên doanh nghiệp' },
  { id: 'HR', code: 'HR', displayName: 'Nhân sự (HR)' },
  { id: 'EMPLOYEE', code: 'EMPLOYEE', displayName: 'Nhân viên' },
]

const UserTableHeader = ({
  search,
  statusFilter,
  roleFilter,
  roleOptions,
  onSearchChange,
  onStatusFilterChange,
  onRoleFilterChange,
}: Props) => {
  const options =
    roleOptions && roleOptions.length > 0 ? roleOptions : DEFAULT_ROLE_OPTIONS

  return (
    <CCardBody className="border-bottom">
      <CRow className="g-3">
        <CCol md={6}>
          <CFormInput
            placeholder="Tìm theo tên đăng nhập, email hoặc họ tên..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </CCol>

        <CCol md={3}>
          <CFormSelect
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            aria-label="Lọc theo trạng thái"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="1">Chờ kích hoạt</option>
            <option value="2">Hoạt động</option>
            <option value="3">Không hoạt động</option>
            <option value="4">Đã khóa</option>
            <option value="5">Đã xóa</option>
          </CFormSelect>
        </CCol>

        <CCol md={3}>
          <CFormSelect
            value={roleFilter}
            onChange={(e) => onRoleFilterChange(e.target.value)}
            aria-label="Lọc theo vai trò"
          >
            <option value="all">Tất cả vai trò</option>
            {options.map((role) => (
              <option key={role.id} value={role.code}>
                {getRoleDisplayName(role)}
              </option>
            ))}
          </CFormSelect>
        </CCol>
      </CRow>
    </CCardBody>
  )
}

export default UserTableHeader
