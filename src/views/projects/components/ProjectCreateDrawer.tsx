import React, { useMemo, useState } from 'react'
import {
  CBadge,
  CButton,
  CFormCheck,
  CFormInput,
  CFormLabel,
  CFormSelect,
  CFormTextarea,
  COffcanvas,
  COffcanvasBody,
  COffcanvasHeader,
  COffcanvasTitle,
} from '@coreui/react'
import {
  ProjectOption,
  ProjectPriorityLabel,
} from 'src/types/ProjectType/project'
import { EmployeeResponse } from 'src/types/Employee'
import { isManagerPosition } from 'src/utils/departmentManagerHelper'
import { confirmToast } from 'src/utils/confirmToast'

interface Props {
  visible: boolean

  code: string
  name: string
  description: string

  departmentId: string
  departmentManagerUserId?: string | null
  managerId: string

  memberIds: string[]
  projectMembers: EmployeeResponse[]

  startDate: string
  endDate: string
  priority: ProjectPriorityLabel

  departments: ProjectOption[]
  managers: ProjectOption[]
  isAdmin?: boolean
  onNavigateDepartments?: () => void

  errors: Record<string, string>
  loading?: boolean

  onClose: () => void
  onSubmit: () => void

  onCodeChange: (value: string) => void
  onNameChange: (value: string) => void
  onDescriptionChange: (value: string) => void
  onDepartmentChange: (value: string) => void
  onManagerChange: (value: string) => void
  onMemberIdsChange: (memberIds: string[]) => void
  onStartDateChange: (value: string) => void
  onEndDateChange: (value: string) => void
  onPriorityChange: (value: ProjectPriorityLabel) => void
}

const ProjectCreateDrawer: React.FC<Props> = ({
  visible,
  code,
  name,
  description,
  departmentId,
  departmentManagerUserId,
  managerId,
  memberIds,
  projectMembers,
  startDate,
  endDate,
  priority,
  departments,
  managers,
  isAdmin = false,
  onNavigateDepartments,
  errors,
  loading,
  onClose,
  onSubmit,
  onCodeChange,
  onNameChange,
  onDescriptionChange,
  onDepartmentChange,
  onManagerChange,
  onMemberIdsChange,
  onStartDateChange,
  onEndDateChange,
  onPriorityChange,
}) => {
  const [memberSearch, setMemberSearch] = useState('')

  const validMembers = useMemo(
    () => projectMembers.filter((emp) => emp.isActive && Boolean(emp.userId)),
    [projectMembers],
  )

  const mandatoryUserIds = useMemo(() => {
    const ids = new Set<string>()
    if (managerId) ids.add(managerId)
    if (departmentManagerUserId) ids.add(departmentManagerUserId)
    return ids
  }, [departmentManagerUserId, managerId])

  const effectiveSelectedCount = useMemo(() => {
    const validIds = new Set(validMembers.map((m) => m.userId))
    const merged = new Set<string>(memberIds.filter((id) => validIds.has(id)))
    mandatoryUserIds.forEach((id) => {
      if (validIds.has(id)) merged.add(id)
    })
    return merged.size
  }, [mandatoryUserIds, memberIds, validMembers])

  const sortedFilteredMembers = useMemo(() => {
    const kw = memberSearch.trim().toLowerCase()
    const filtered = !kw
      ? validMembers
      : validMembers.filter(
          (emp) =>
            mandatoryUserIds.has(emp.userId) ||
            emp.fullName.toLowerCase().includes(kw) ||
            emp.employeeCode.toLowerCase().includes(kw) ||
            (emp.departmentName && emp.departmentName.toLowerCase().includes(kw)) ||
            (emp.positionName && emp.positionName.toLowerCase().includes(kw)),
        )

    return [...filtered].sort((a, b) => {
      const aMandatory = mandatoryUserIds.has(a.userId) ? 0 : 1
      const bMandatory = mandatoryUserIds.has(b.userId) ? 0 : 1
      if (aMandatory !== bMandatory) return aMandatory - bMandatory
      const aSameDept = departmentId && a.departmentId === departmentId ? 0 : 1
      const bSameDept = departmentId && b.departmentId === departmentId ? 0 : 1
      if (aSameDept !== bSameDept) return aSameDept - bSameDept
      return a.fullName.localeCompare(b.fullName, 'vi')
    })
  }, [departmentId, mandatoryUserIds, memberSearch, validMembers])

  const handleMemberChange = (memberId: string, checked: boolean) => {
    if (!memberId || mandatoryUserIds.has(memberId)) {
      return
    }

    const baseSet = new Set<string>(memberIds)
    mandatoryUserIds.forEach((id) => baseSet.add(id))

    if (checked) {
      baseSet.add(memberId)
    } else {
      baseSet.delete(memberId)
    }

    onMemberIdsChange(Array.from(baseSet))
  }

  const handleSelectAllFiltered = async () => {
    const selectable = sortedFilteredMembers.filter((emp) => !mandatoryUserIds.has(emp.userId))
    if (selectable.length === 0) return
    if (
      selectable.length > 20 &&
      !(await confirmToast({
        title: `Chọn thêm ${selectable.length} nhân viên trong danh sách đang lọc?`,
        description: 'Xác nhận để thêm hàng loạt toàn bộ nhân viên đang hiển thị vào dự án.',
        confirmText: 'Chọn tất cả',
        cancelText: 'Hủy',
        variant: 'primary',
      }))
    ) {
      return
    }
    const baseSet = new Set<string>(memberIds)
    mandatoryUserIds.forEach((id) => baseSet.add(id))
    selectable.forEach((emp) => baseSet.add(emp.userId))
    onMemberIdsChange(Array.from(baseSet))
  }

  const handleClearOptionalMembers = () => {
    onMemberIdsChange(Array.from(mandatoryUserIds))
  }

  const getMandatoryBadgeLabel = (userId: string): string | null => {
    const isPm = Boolean(managerId && userId === managerId)
    const isDeptHead = Boolean(departmentManagerUserId && userId === departmentManagerUserId)
    if (isPm && isDeptHead) return 'Bắt buộc • Trưởng phòng & Quản lý dự án'
    if (isPm) return 'Bắt buộc • Quản lý dự án'
    if (isDeptHead) return 'Bắt buộc • Trưởng phòng chủ quản'
    return null
  }

  return (
    <COffcanvas
      placement="end"
      visible={visible}
      onHide={onClose}
      style={{ width: 'min(500px, 100vw)' }}
    >
      <COffcanvasHeader>
        <COffcanvasTitle className="fw-bold">Tạo dự án</COffcanvasTitle>
      </COffcanvasHeader>

      <COffcanvasBody>
        <div className="mb-3">
          <CFormLabel className="fw-semibold">
            Mã dự án <span className="text-danger">*</span>
          </CFormLabel>
          <CFormInput
            value={code}
            onChange={(e) => onCodeChange(e.target.value)}
            placeholder="VD: KD-2612-01"
            invalid={!!errors.code}
          />
          <div className="form-text small text-body-secondary">
            Hệ thống tự gợi ý mã theo phòng ban và tên dự án; bạn có thể chỉnh lại tùy ý.
          </div>
          {errors.code && <div className="text-danger small mt-1">{errors.code}</div>}
        </div>

        <div className="mb-3">
          <CFormLabel className="fw-semibold">
            Tên dự án <span className="text-danger">*</span>
          </CFormLabel>
          <CFormInput
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="Nhập tên dự án..."
            invalid={!!errors.name}
          />
          {errors.name && <div className="text-danger small mt-1">{errors.name}</div>}
        </div>

        <div className="mb-3">
          <CFormLabel className="fw-semibold">Mô tả</CFormLabel>
          <CFormTextarea
            rows={3}
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
          />
        </div>

        <div className="mb-3">
          <CFormLabel className="fw-semibold">
            Phòng ban chủ quản <span className="text-danger">*</span>
          </CFormLabel>
          <CFormSelect
            value={departmentId}
            onChange={(e) => onDepartmentChange(e.target.value)}
            invalid={!!errors.departmentId}
          >
            <option value="">Chọn phòng ban</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </CFormSelect>
          {errors.departmentId && (
            <div className="text-danger small mt-1">{errors.departmentId}</div>
          )}
        </div>

        <div className="mb-3">
          <CFormLabel className="fw-semibold">
            Quản lý dự án <span className="text-danger">*</span>
          </CFormLabel>
          <CFormSelect
            value={managerId}
            onChange={(e) => onManagerChange(e.target.value)}
            invalid={!!errors.managerId}
            disabled={!departmentId}
          >
            <option value="">
              {departmentId ? 'Chọn quản lý dự án' : 'Vui lòng chọn phòng ban trước'}
            </option>
            {managers.map((manager) => (
              <option key={manager.id} value={manager.id}>
                {manager.name}
              </option>
            ))}
          </CFormSelect>
          {departmentId && departmentManagerUserId && managerId === departmentManagerUserId && (
            <div className="form-text small text-primary">
              Đã tự động chọn Trưởng phòng chủ quản làm Quản lý dự án. Bạn có thể đổi sang nhân sự chính thức khác trong phòng ban nếu muốn giao quyền phụ trách dự án này.
            </div>
          )}
          {departmentId && managers.length === 0 && (
            <div className="form-text small text-danger d-flex flex-column gap-1">
              <span>
                Phòng ban này chưa có nhân sự chính thức đang hoạt động để gán làm Quản lý dự án.{' '}
                {isAdmin
                  ? 'Vui lòng thêm nhân viên vào phòng ban trước khi tạo dự án.'
                  : 'Vui lòng nhờ Quản trị viên thêm nhân sự cho phòng ban này.'}
              </span>
              {isAdmin && onNavigateDepartments && (
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 text-start fw-semibold"
                  onClick={onNavigateDepartments}
                >
                  Mở trang Phòng ban →
                </button>
              )}
            </div>
          )}
          {departmentId && !departmentManagerUserId && managers.length > 0 && (
            <div className="form-text small text-body-secondary">
              Chọn một nhân sự chính thức trong phòng ban làm Quản lý dự án (PM).
            </div>
          )}
          {errors.managerId && <div className="text-danger small mt-1">{errors.managerId}</div>}
        </div>

        <div className="mb-3">
          <div className="d-flex justify-content-between align-items-center mb-1">
            <CFormLabel className="fw-semibold mb-0">Thành viên dự án</CFormLabel>
            {validMembers.length > 0 && (
              <div className="d-flex gap-2">
                <CButton
                  type="button"
                  color="link"
                  size="sm"
                  className="p-0 text-decoration-none small"
                  onClick={handleSelectAllFiltered}
                >
                  Chọn tất cả đang lọc
                </CButton>
                <span className="text-body-secondary small">·</span>
                <CButton
                  type="button"
                  color="link"
                  size="sm"
                  className="p-0 text-decoration-none text-secondary small"
                  onClick={handleClearOptionalMembers}
                >
                  Bỏ chọn tùy chọn
                </CButton>
              </div>
            )}
          </div>

          {validMembers.length > 0 && (
            <CFormInput
              size="sm"
              className="mb-2"
              placeholder="Tìm nhân viên theo tên, mã NV, phòng ban..."
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
            />
          )}

          {validMembers.length === 0 ? (
            <div className="border rounded p-3 text-body-secondary small">
              Không có nhân viên đang hoạt động có tài khoản hợp lệ.
            </div>
          ) : (
            <div
              className="border rounded p-2"
              style={{
                maxHeight: '240px',
                overflowY: 'auto',
              }}
            >
              {sortedFilteredMembers.map((employee) => {
                const employeeId = employee.userId
                const mandatoryLabel = getMandatoryBadgeLabel(employeeId)
                const isMandatory = Boolean(mandatoryLabel)
                const checked = isMandatory || memberIds.includes(employeeId)
                const isOtherDept = Boolean(departmentId && employee.departmentId !== departmentId)
                const isOtherDeptManager =
                  isOtherDept &&
                  !isMandatory &&
                  isManagerPosition(employee.positionCode, employee.positionName)

                return (
                  <div
                    key={employeeId}
                    className={`border-bottom py-2 px-2 rounded-2 ${
                      isMandatory ? 'bg-primary bg-opacity-10 mb-1' : ''
                    }`}
                  >
                    <CFormCheck
                      id={`project-member-${employeeId}`}
                      checked={checked}
                      disabled={isMandatory}
                      onChange={(e) => handleMemberChange(employeeId, e.target.checked)}
                      label={
                        <div>
                          <div className="d-flex flex-wrap align-items-center gap-2">
                            <span className="fw-semibold text-dark">{employee.fullName}</span>
                            {mandatoryLabel && (
                              <CBadge color="primary" className="fw-semibold">
                                {mandatoryLabel}
                              </CBadge>
                            )}
                            {isOtherDept && !isMandatory && (
                              <CBadge color="light" textColor="dark" className="border">
                                {employee.departmentName || 'Phòng ban khác'}
                              </CBadge>
                            )}
                          </div>
                          <div className="text-body-secondary small">
                            {employee.positionName}
                            {' · '}
                            {employee.departmentName}
                          </div>
                          {isOtherDeptManager && (
                            <div className="text-warning-emphasis small mt-1">
                              Sẽ tham gia với vai trò Thành viên, không có quyền quản lý dự án này.
                            </div>
                          )}
                        </div>
                      }
                    />
                  </div>
                )
              })}
            </div>
          )}

          {validMembers.length > 0 && (
            <div className="text-body-secondary small mt-1">
              Đã tham gia <strong>{effectiveSelectedCount}</strong>/{validMembers.length} thành viên
              {mandatoryUserIds.size > 0 && ` (gồm ${mandatoryUserIds.size} quản lý bắt buộc)`}
            </div>
          )}
        </div>

        <div className="row g-3 mb-3">
          <div className="col-md-6">
            <CFormLabel className="fw-semibold">
              Ngày bắt đầu <span className="text-danger">*</span>
            </CFormLabel>
            <CFormInput
              type="date"
              value={startDate}
              onChange={(e) => onStartDateChange(e.target.value)}
              invalid={!!errors.startDate}
            />
            {errors.startDate && <div className="text-danger small mt-1">{errors.startDate}</div>}
          </div>

          <div className="col-md-6">
            <CFormLabel className="fw-semibold">Ngày kết thúc</CFormLabel>
            <CFormInput
              type="date"
              value={endDate}
              onChange={(e) => onEndDateChange(e.target.value)}
              invalid={!!errors.endDate}
            />
            {errors.endDate && <div className="text-danger small mt-1">{errors.endDate}</div>}
          </div>
        </div>

        <div className="mb-4">
          <CFormLabel className="fw-semibold">Độ ưu tiên</CFormLabel>
          <CFormSelect
            value={priority}
            onChange={(e) => onPriorityChange(e.target.value as ProjectPriorityLabel)}
          >
            <option value="Low">Thấp</option>
            <option value="Medium">Trung bình</option>
            <option value="High">Cao</option>
            <option value="Critical">Khẩn cấp</option>
          </CFormSelect>
        </div>

        <div className="d-flex justify-content-end gap-2">
          <CButton color="light" onClick={onClose} disabled={loading}>
            Hủy
          </CButton>
          <CButton color="primary" disabled={loading} onClick={onSubmit}>
            {loading ? 'Đang tạo...' : 'Tạo dự án'}
          </CButton>
        </div>
      </COffcanvasBody>
    </COffcanvas>
  )
}

export default ProjectCreateDrawer
