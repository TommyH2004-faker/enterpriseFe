
import {
  CAlert,
  CBadge,
  CCard,
  CCardBody,
  CCardHeader,
  CCol,
  CFormInput,
  CRow,
} from '@coreui/react'
import type { EmployeeProfile } from 'src/types/profile'

interface EmployeeInfoCardProps {
  employee: EmployeeProfile | null
}

function formatDate(value: string | null): string {
  if (!value) return '—'

  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('vi-VN')
}

export default function EmployeeInfoCard({
  employee,
}: EmployeeInfoCardProps) {
  if (!employee) {
    return (
      <CAlert color="info" className="mt-4">
        Tài khoản của bạn chưa có hồ sơ nhân viên.
      </CAlert>
    )
  }

  return (
    <CCard className="profile-section-card mt-4">
      <CCardHeader className="profile-section-header">
        <div>
          <h6>Thông tin phòng ban & chức vụ</h6>
          <p className="text-body-secondary mb-0">
            Thông tin tổ chức do Quản trị viên / Trưởng phòng phân công, không chỉnh sửa tại đây.
          </p>
        </div>

        <CBadge color={employee.isActive ? 'success' : 'secondary'}>
          {employee.isActive ? 'Đang hoạt động' : 'Ngừng hoạt động'}
        </CBadge>
      </CCardHeader>

      <CCardBody>
        <CRow className="g-3">
          <CCol md={6}>
            <CFormInput
              label="Mã nhân viên"
              value={employee.employeeCode ?? ''}
              readOnly
              disabled
            />
          </CCol>

          <CCol md={6}>
            <CFormInput
              label="Ngày vào làm"
              value={formatDate(employee.joinedDate)}
              readOnly
              disabled
            />
          </CCol>

          <CCol md={6}>
            <CFormInput
              label="Phòng ban"
              value={employee.departmentName ?? 'Chưa phân công'}
              readOnly
              disabled
            />
          </CCol>

          <CCol md={6}>
            <CFormInput
              label="Chức vụ"
              value={employee.positionName ?? 'Chưa phân công'}
              readOnly
              disabled
            />
          </CCol>
        </CRow>
      </CCardBody>
    </CCard>
  )
}
