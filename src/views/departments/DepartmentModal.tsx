import React, { useEffect, useMemo, useState } from 'react'
import {
  CButton,
  CForm,
  CFormCheck,
  CFormInput,
  CFormLabel,
  CFormSelect,
  CFormTextarea,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CSpinner,
} from '@coreui/react'
import { isManagerPosition } from 'src/utils/departmentManagerHelper'
import { employeeService } from '../../services/employeeService'
import {
  CreateDepartmentRequest,
  DepartmentResponse,
} from '../../types/Department'
import { EmployeeResponse } from '../../types/Employee'

interface Props {
  visible: boolean
  loading: boolean
  editDept: DepartmentResponse | null
  allDepartments?: DepartmentResponse[]
  preloadedEmployees?: EmployeeResponse[]
  formData: CreateDepartmentRequest
  onClose: () => void
  onSave: () => void
  onChange: (
    field: keyof CreateDepartmentRequest,
    value: string | boolean,
  ) => void
}

const DepartmentModal: React.FC<Props> = ({
  visible,
  loading,
  editDept,
  allDepartments = [],
  preloadedEmployees,
  formData,
  onClose,
  onSave,
  onChange,
}) => {
  const [employees, setEmployees] = useState<EmployeeResponse[]>(preloadedEmployees ?? [])
  const [loadingEmployees, setLoadingEmployees] = useState(false)
  const [managerSearch, setManagerSearch] = useState('')

  useEffect(() => {
    if (preloadedEmployees && preloadedEmployees.length > 0) {
      setEmployees(preloadedEmployees.filter((e) => e.isActive))
    }
  }, [preloadedEmployees])

  useEffect(() => {
    if (!visible) {
      setManagerSearch('')
      return
    }

    let cancelled = false
    const loadEmployees = async () => {
      try {
        setLoadingEmployees(true)
        const list = await employeeService.getEmployees(
          { includeInactive: false },
          { skipAuthRedirect403: true },
        )
        if (!cancelled) {
          setEmployees((list ?? []).filter((e) => e.isActive))
        }
      } catch {
        if (!cancelled) {
          setEmployees(preloadedEmployees?.filter((e) => e.isActive) ?? [])
        }
      } finally {
        if (!cancelled) {
          setLoadingEmployees(false)
        }
      }
    }

    void loadEmployees()
    return () => {
      cancelled = true
    }
  }, [visible, preloadedEmployees])

  // Ràng buộc 1-1: Tìm toàn bộ nhân sự đang làm Quản lý của PHÒNG BAN KHÁC để khóa không cho chọn kiêm nhiệm
  const busyOtherDepartmentManagers = useMemo(() => {
    const map = new Map<string, string>()

    for (const dept of allDepartments) {
      if (dept.isActive === false) continue
      if (editDept && dept.id === editDept.id) continue
      if (dept.managerUserId) {
        map.set(dept.managerUserId, dept.name)
      }
    }

    for (const emp of employees) {
      if (!emp.isActive || !emp.userId) continue
      if (editDept && emp.departmentId === editDept.id) continue
      if (isManagerPosition(emp.positionCode, emp.positionName) && !map.has(emp.userId)) {
        map.set(emp.userId, emp.departmentName || 'phòng ban khác')
      }
    }

    return map
  }, [allDepartments, editDept, employees])

  const { selectableCandidates, busyCandidates } = useMemo(() => {
    const kw = managerSearch.trim().toLowerCase()
    const matchesKeyword = (emp: EmployeeResponse) =>
      !kw ||
      emp.fullName.toLowerCase().includes(kw) ||
      emp.employeeCode.toLowerCase().includes(kw) ||
      emp.email.toLowerCase().includes(kw) ||
      (emp.departmentName && emp.departmentName.toLowerCase().includes(kw))

    const selectable: EmployeeResponse[] = []
    const busy: Array<{ emp: EmployeeResponse; deptName: string }> = []

    for (const emp of employees) {
      const isCurrentSelected = Boolean(
        formData.managerUserId && emp.userId === formData.managerUserId,
      )
      if (!isCurrentSelected && !matchesKeyword(emp)) continue

      const otherDeptName = busyOtherDepartmentManagers.get(emp.userId)
      if (otherDeptName && !isCurrentSelected) {
        busy.push({ emp, deptName: otherDeptName })
      } else {
        selectable.push(emp)
      }
    }

    selectable.sort((a, b) => {
      if (editDept) {
        const aInDept = a.departmentId === editDept.id ? 0 : 1
        const bInDept = b.departmentId === editDept.id ? 0 : 1
        if (aInDept !== bInDept) return aInDept - bInDept
      }
      return a.fullName.localeCompare(b.fullName, 'vi')
    })

    return { selectableCandidates: selectable, busyCandidates: busy }
  }, [busyOtherDepartmentManagers, editDept, employees, formData.managerUserId, managerSearch])

  return (
    <CModal visible={visible} onClose={onClose} alignment="center">
      <CModalHeader className="border-bottom-0 pb-0">
        <CModalTitle className="fw-bold">
          {editDept ? 'Chỉnh sửa phòng ban' : 'Thêm phòng ban mới'}
        </CModalTitle>
      </CModalHeader>
      <CModalBody className="px-4 pb-2">
        <CForm>
          <div className="mb-3">
            <CFormLabel className="fw-semibold text-dark">
              Mã phòng ban <span className="text-danger">*</span>
            </CFormLabel>
            <CFormInput
              placeholder="VD: DEP001"
              value={formData.code}
              onChange={(e) => onChange('code', e.target.value)}
            />
          </div>

          <div className="mb-3">
            <CFormLabel className="fw-semibold text-dark">
              Tên phòng ban <span className="text-danger">*</span>
            </CFormLabel>
            <CFormInput
              placeholder="VD: Phòng Kỹ thuật"
              value={formData.name}
              onChange={(e) => onChange('name', e.target.value)}
            />
          </div>

          <div className="mb-3">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <CFormLabel className="fw-semibold text-dark mb-0">
                Trưởng phòng / Quản lý (1 người duy nhất)
              </CFormLabel>
              {loadingEmployees && <CSpinner size="sm" color="primary" />}
            </div>

            {employees.length > 8 && (
              <CFormInput
                size="sm"
                className="mb-2"
                placeholder="Lọc nhanh nhân sự theo tên, mã NV, email..."
                value={managerSearch}
                onChange={(e) => setManagerSearch(e.target.value)}
              />
            )}

            <CFormSelect
              value={formData.managerUserId ?? ''}
              disabled={loadingEmployees}
              onChange={(e) => onChange('managerUserId', e.target.value)}
            >
              <option value="">-- Chưa bổ nhiệm Trưởng phòng (có thể gán sau) --</option>
              {selectableCandidates.map((emp) => (
                <option key={emp.userId} value={emp.userId}>
                  {emp.fullName} ({emp.employeeCode}
                  {emp.positionName ? ` · ${emp.positionName}` : ''}
                  {emp.departmentName ? ` · ${emp.departmentName}` : ''})
                </option>
              ))}
              {busyCandidates.length > 0 && (
                <optgroup label="Đang quản lý phòng ban khác (Không thể kiêm nhiệm)">
                  {busyCandidates.map(({ emp, deptName }) => (
                    <option key={emp.userId} value={emp.userId} disabled>
                      {emp.fullName} ({emp.employeeCode}) — Đang quản lý: {deptName}
                    </option>
                  ))}
                </optgroup>
              )}
            </CFormSelect>
            <div className="form-text small text-muted">
              Mỗi phòng ban chỉ có tối đa 1 Quản lý (không kiêm nhiệm phòng khác). Khi lưu, chức vụ &amp; phòng ban của nhân sự ở bảng Nhân viên sẽ được đồng bộ ngay trong cùng một giao dịch.
            </div>
          </div>

          <div className="mb-3">
            <CFormLabel className="fw-semibold text-dark">Mô tả</CFormLabel>
            <CFormTextarea
              rows={3}
              placeholder="Mô tả chức năng và trách nhiệm của phòng ban..."
              value={formData.description}
              onChange={(e) => onChange('description', e.target.value)}
            />
          </div>

          <div className="mb-3">
            <CFormCheck
              type="checkbox"
              id="department-is-active"
              className="form-switch m-0"
              checked={formData.isActive === true}
              onChange={(e) => onChange('isActive', e.target.checked)}
              label={
                formData.isActive === null
                  ? 'Vui lòng chọn trạng thái'
                  : formData.isActive
                    ? 'Đang hoạt động'
                    : 'Ngưng hoạt động'
              }
            />
          </div>
        </CForm>
      </CModalBody>
      <CModalFooter className="border-top-0">
        <CButton color="light" onClick={onClose} disabled={loading}>
          Hủy
        </CButton>
        <CButton color="primary" onClick={onSave} disabled={loading}>
          {loading && <CSpinner size="sm" className="me-2" variant="border" />}
          Lưu
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

export default DepartmentModal
