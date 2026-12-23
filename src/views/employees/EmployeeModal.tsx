import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  CAlert,
  CButton,
  CCol,
  CForm,
  CFormCheck,
  CFormFeedback,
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
import {
  groupPositionsForDepartment,
  isPositionCompatibleWithDepartment,
} from 'src/utils/positionDepartmentHelper'
import { DepartmentResponse } from '../../types/Department'
import {
  UpdateEmployeeRequest,
  PendingAccountResponse,
  PositionResponse,
  CreateEmployeeRequest,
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
  fieldErrors?: Record<string, string>,
  generalError?: string,
  onBlurField?: (field: keyof CreateEmployeeRequest) => void,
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
  fieldErrors = {},
  generalError = '',
  onBlurField,
  onClose,
  onSave,
  onChange,
  onSelectPendingAccount,
  onClearPendingAccount,
}) => {
  const [showOtherDeptPositions, setShowOtherDeptPositions] = useState(false)
  const [pendingFocusOnError, setPendingFocusOnError] = useState(false)

  const employeeCodeRef = useRef<HTMLInputElement>(null)
  const fullNameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const departmentRef = useRef<HTMLSelectElement>(null)
  const positionRef = useRef<HTMLSelectElement>(null)

  useEffect(() => {
    if (!visible) {
      setShowOtherDeptPositions(false)
      setPendingFocusOnError(false)
    }
  }, [visible])

  useEffect(() => {
    if (!pendingFocusOnError || loading) return

    const fieldOrder: Array<{
      key: keyof CreateEmployeeRequest
      ref: React.RefObject<HTMLInputElement | HTMLSelectElement | null>
    }> = [
      { key: 'employeeCode', ref: employeeCodeRef },
      { key: 'fullName', ref: fullNameRef },
      { key: 'email', ref: emailRef },
      { key: 'departmentId', ref: departmentRef },
      { key: 'positionId', ref: positionRef },
    ]

    const firstInvalid = fieldOrder.find((item) => Boolean(fieldErrors[item.key]))
    if (firstInvalid?.ref.current) {
      firstInvalid.ref.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
      firstInvalid.ref.current.focus()
      setPendingFocusOnError(false)
    } else if (generalError) {
      setPendingFocusOnError(false)
    }
  }, [pendingFocusOnError, loading, fieldErrors, generalError])

  const selectedDepartment = useMemo(
    () => departments.find((d) => d.id === formData.departmentId),
    [departments, formData.departmentId],
  )

  const positionSections = useMemo(
    () =>
      groupPositionsForDepartment(
        positions,
        selectedDepartment,
        showOtherDeptPositions,
        formData.positionId,
      ),
    [positions, selectedDepartment, showOtherDeptPositions, formData.positionId],
  )

  const handleDepartmentChange = (nextDepartmentId: string) => {
    onChange('departmentId', nextDepartmentId)
    if (!formData.positionId || showOtherDeptPositions) return
    const nextDept = departments.find((d) => d.id === nextDepartmentId)
    const currentPos = positions.find((p) => p.id === formData.positionId)
    if (nextDept && currentPos && !isPositionCompatibleWithDepartment(currentPos, nextDept)) {
      onChange('positionId', '')
    }
  }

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
      {generalError && (
        <CAlert color="danger" className="mb-3 py-2">
          {generalError}
        </CAlert>
      )}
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
              ref={employeeCodeRef}
              value={formData.employeeCode}
              placeholder={
                isOnboardingPending
                  ? 'Tự động cấp nếu để trống (VD: EMP026)'
                  : 'VD: EMP001'
              }
              invalid={Boolean(fieldErrors.employeeCode)}
              onChange={(event) => onChange('employeeCode', event.target.value)}
              onBlur={() => onBlurField?.('employeeCode')}
            />
            {fieldErrors.employeeCode && (
              <CFormFeedback invalid>{fieldErrors.employeeCode}</CFormFeedback>
            )}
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
              ref={fullNameRef}
              value={formData.fullName}
              placeholder="VD: Nguyễn Văn A"
              readOnly={isEditing}
              disabled={isEditing}
              invalid={Boolean(fieldErrors.fullName)}
              onChange={(event) => onChange('fullName', event.target.value)}
              onBlur={() => onBlurField?.('fullName')}
            />
            {fieldErrors.fullName && (
              <CFormFeedback invalid>{fieldErrors.fullName}</CFormFeedback>
            )}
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
              ref={emailRef}
              type="email"
              value={formData.email}
              placeholder="VD: email@company.com"
              readOnly={isOnboardingPending}
              disabled={isOnboardingPending || loading}
              invalid={Boolean(fieldErrors.email)}
              onChange={(event) => onChange('email', event.target.value)}
              onBlur={() => onBlurField?.('email')}
            />
            {fieldErrors.email && (
              <CFormFeedback invalid>{fieldErrors.email}</CFormFeedback>
            )}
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
              ref={departmentRef}
              value={formData.departmentId}
              disabled={departmentsLoading}
              invalid={Boolean(fieldErrors.departmentId)}
              onChange={(event) => handleDepartmentChange(event.target.value)}
              onBlur={() => onBlurField?.('departmentId')}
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
            {fieldErrors.departmentId && (
              <CFormFeedback invalid>{fieldErrors.departmentId}</CFormFeedback>
            )}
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
              ref={positionRef}
              value={formData.positionId}
              disabled={positionsLoading}
              invalid={Boolean(fieldErrors.positionId)}
              onChange={(event) => onChange('positionId', event.target.value)}
              onBlur={() => onBlurField?.('positionId')}
            >
              <option value="">
                {positionsLoading
                  ? 'Đang tải chức vụ...'
                  : selectedDepartment
                    ? `Chọn chức vụ (${selectedDepartment.name})`
                    : 'Chọn chức vụ'}
              </option>
              {positionSections.map((section) => (
                <optgroup key={section.key} label={section.label}>
                  {section.positions.map((position) => (
                    <option key={position.id} value={position.id}>
                      {position.name} ({position.code})
                    </option>
                  ))}
                </optgroup>
              ))}
            </CFormSelect>
            {fieldErrors.positionId && (
              <CFormFeedback invalid>{fieldErrors.positionId}</CFormFeedback>
            )}
            {selectedDepartment && (
              <div className="mt-1">
                <CFormCheck
                  id="toggle-other-dept-positions"
                  label="Hiện thêm chức vụ của phòng ban khác"
                  checked={showOtherDeptPositions}
                  onChange={(event) => setShowOtherDeptPositions(event.target.checked)}
                />
              </div>
            )}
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
      <CButton
        color="primary"
        onClick={() => {
          setPendingFocusOnError(true)
          onSave()
        }}
        disabled={loading}
      >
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
