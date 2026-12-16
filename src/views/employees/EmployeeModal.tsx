import React from 'react'
import {
  CButton,
  CCol,
  CForm,
  CFormInput,
  CFormLabel,
  CFormSelect,
  CFormSwitch,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CRow,
  CSpinner,
} from '@coreui/react'
import { DepartmentResponse } from '../../types/Department'
import {
  UpdateEmployeeRequest,
  PendingAccountResponse,
  PositionResponse,
} from '../../types/Employee'

interface Props {
  visible: boolean
  isEditing: boolean
  loading: boolean
  departments: DepartmentResponse[]
  departmentsLoading: boolean
  positions: PositionResponse[]
  positionsLoading: boolean
  positionsError: string
  pendingAccounts?: PendingAccountResponse[]
  formData: UpdateEmployeeRequest
  onClose: () => void
  onSave: () => void
  onChange: (field: keyof UpdateEmployeeRequest, value: string | boolean) => void
  onSelectPendingAccount?: (account: PendingAccountResponse) => void
  onClearPendingAccount?: () => void
}

const EmployeeModal: React.FC<Props> = ({
  visible,
  isEditing,
  loading,
  departments,
  departmentsLoading,
  positions,
  positionsLoading,
  positionsError,
  pendingAccounts = [],
  formData,
  onClose,
  onSave,
  onChange,
  onSelectPendingAccount,
  onClearPendingAccount,
}) => {
  const isOnboardingPending = !isEditing && Boolean(formData.pendingUserId)
  const selectedPendingUserId =
    formData.pendingUserId ||
    pendingAccounts.find(
      (acc) => acc.email.toLowerCase() === formData.email.trim().toLowerCase(),
    )?.userId ||
    ''

  return (
  <CModal
    visible={visible}
    onClose={onClose}
    alignment="center"
    size="lg"
  >
    <CModalHeader>
      <CModalTitle>
        {isEditing
          ? 'Sửa thông tin nhân viên'
          : isOnboardingPending
            ? 'Duyệt tài khoản & Gán vào phòng ban'
            : 'Tạo nhân viên mới'}
      </CModalTitle>
    </CModalHeader>
    <CModalBody>
      <CForm>
        {!isEditing && pendingAccounts.length > 0 && onSelectPendingAccount && (
          <div className="mb-3 p-3 rounded border bg-light">
            <CFormLabel className="fw-semibold text-primary mb-1">
              Chọn nhanh từ tài khoản đã tự đăng ký ({pendingAccounts.length} tài khoản chờ duyệt)
            </CFormLabel>
            <CFormSelect
              value={selectedPendingUserId}
              disabled={loading}
              onChange={(event) => {
                if (!event.target.value) {
                  onClearPendingAccount?.()
                  return
                }
                const selected = pendingAccounts.find(
                  (acc) => acc.userId === event.target.value,
                )
                if (selected) {
                  onSelectPendingAccount(selected)
                }
              }}
            >
              <option value="">-- Hoặc tự nhập thông tin nhân viên mới bên dưới --</option>
              {pendingAccounts.map((acc) => (
                <option key={acc.userId} value={acc.userId}>
                  {acc.fullName || acc.username} ({acc.email}) —{' '}
                  {acc.isEmailVerified ? 'Đã xác thực email' : 'Chưa xác thực email'}
                </option>
              ))}
            </CFormSelect>
            <div className="small text-muted mt-1">
              Khi chọn tài khoản có sẵn, hệ thống sẽ giữ nguyên tài khoản đăng nhập của người dùng và gắn trực tiếp vào phòng ban &amp; chức vụ (không tạo trùng tài khoản mới).
            </div>
          </div>
        )}
        <CRow>
          <CCol md={6} className="mb-3">
            <CFormLabel>
              Mã nhân viên {!isOnboardingPending && <span className="text-danger">*</span>}
            </CFormLabel>
            <CFormInput
              value={formData.employeeCode}
              placeholder={
                isOnboardingPending
                  ? 'Tự động cấp nếu để trống (VD: EMP026)'
                  : 'VD: EMP001'
              }
              onChange={(event) => onChange('employeeCode', event.target.value)}
            />
            {isOnboardingPending && (
              <div className="form-text">
                Hệ thống tự gợi ý mã nhân viên chưa trùng; có thể giữ nguyên hoặc để trống để tự cấp.
              </div>
            )}
          </CCol>
          <CCol md={6} className="mb-3">
            <CFormLabel>
              Họ và tên <span className="text-danger">*</span>
            </CFormLabel>
            <CFormInput
              value={formData.fullName}
              placeholder="VD: Nguyễn Văn A"
              readOnly={isEditing}
              disabled={isEditing}
              onChange={(event) => onChange('fullName', event.target.value)}
            />
            {isEditing && (
              <div className="form-text">
                Họ và tên được đồng bộ theo tài khoản đăng nhập; quản trị viên có thể chỉnh tại mục
                Quản lý người dùng.
              </div>
            )}
          </CCol>
        </CRow>
        <CRow>
          <CCol md={6} className="mb-3">
            <CFormLabel>
              Email <span className="text-danger">*</span>
            </CFormLabel>
            <CFormInput
              type="email"
              value={formData.email}
              placeholder="VD: email@company.com"
              readOnly={isOnboardingPending}
              disabled={isOnboardingPending || loading}
              onChange={(event) => onChange('email', event.target.value)}
            />
            {isOnboardingPending && (
              <div className="form-text">
                Email cố định theo tài khoản đã tự đăng ký đang chờ duyệt.
              </div>
            )}
          </CCol>
          <CCol md={6} className="mb-3">
            <CFormLabel>Ngày tham gia</CFormLabel>
            <CFormInput
              type="date"
              value={formData.joinedDate ?? ''}
              onChange={(event) => onChange('joinedDate', event.target.value)}
            />
          </CCol>
        </CRow>
        <CRow>
          <CCol md={6} className="mb-3">
            <CFormLabel>
              Phòng ban <span className="text-danger">*</span>
            </CFormLabel>
            <CFormSelect
              value={formData.departmentId}
              disabled={departmentsLoading}
              onChange={(event) => onChange('departmentId', event.target.value)}
            >
              <option value="">
                {departmentsLoading ? 'Đang tải phòng ban...' : 'Chọn phòng ban'}
              </option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name} ({department.code})
                </option>
              ))}
            </CFormSelect>
            {!departmentsLoading && !departments.length && (
              <div className="small text-danger mt-1">
                Chưa có phòng ban đang hoạt động.
              </div>
            )}
          </CCol>
          <CCol md={6} className="mb-3">
            <CFormLabel>
              Chức vụ <span className="text-danger">*</span>
            </CFormLabel>
            <CFormSelect
              value={formData.positionId}
              disabled={positionsLoading}
              onChange={(event) => onChange('positionId', event.target.value)}
            >
              <option value="">
                {positionsLoading ? 'Đang tải chức vụ...' : 'Chọn chức vụ'}
              </option>
              {positions.map((position) => (
                <option key={position.id} value={position.id}>
                  {position.name} ({position.code})
                </option>
              ))}
            </CFormSelect>
            {!positionsLoading && !positions.length && (
              <div className="small text-danger mt-1">
                {positionsError || 'Chưa có chức vụ đang hoạt động.'}
              </div>
            )}
          </CCol>
        </CRow>
        {isEditing && (
          <CFormSwitch
            className="mb-3"
            label={formData.isActive ? 'Tài khoản đang hoạt động' : 'Tài khoản đã khóa'}
            checked={formData.isActive}
            onChange={(event) => onChange('isActive', event.target.checked)}
          />
        )}
      </CForm>
    </CModalBody>
    <CModalFooter>
      <CButton color="secondary" onClick={onClose} disabled={loading}>
        Hủy
      </CButton>
      <CButton color="primary" onClick={onSave} disabled={loading}>
        {loading && <CSpinner size="sm" className="me-2" variant="border" />}
        {isEditing
          ? 'Lưu thay đổi'
          : isOnboardingPending
            ? 'Xác nhận duyệt & Gán'
            : 'Tạo nhân viên'}
      </CButton>
    </CModalFooter>
  </CModal>
  )
}

export default EmployeeModal
