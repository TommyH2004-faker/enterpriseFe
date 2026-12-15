import React from 'react'
import {
  CAvatar,
  CButton,
  CForm,
  CFormCheck,
  CFormInput,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilPlus, cilSearch, cilUser } from '@coreui/icons'
import { EmployeeResponse } from 'src/types/Employee'

interface AddProjectMemberModalProps {
  visible: boolean
  adding: boolean
  loadingEmployees: boolean
  hasAnyLoadedEmployees: boolean
  availableEmployees: EmployeeResponse[]
  filteredEmployees: EmployeeResponse[]
  selectedUserIds: string[]
  employeeSearch: string
  onChangeSearch: (value: string) => void
  onToggleEmployee: (userId: string, checked: boolean) => void
  onSelectAll: () => void
  onClearSelection: () => void
  onClose: () => void
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void
}

export const AddProjectMemberModal: React.FC<AddProjectMemberModalProps> = ({
  visible,
  adding,
  loadingEmployees,
  hasAnyLoadedEmployees,
  availableEmployees,
  filteredEmployees,
  selectedUserIds,
  employeeSearch,
  onChangeSearch,
  onToggleEmployee,
  onSelectAll,
  onClearSelection,
  onClose,
  onSubmit,
}) => {
  return (
    <CModal visible={visible} onClose={onClose} alignment="center" size="lg">
      <CForm onSubmit={onSubmit}>
        <CModalHeader>
          <CModalTitle>Thêm thành viên dự án</CModalTitle>
        </CModalHeader>

        <CModalBody>
          <div className="mb-3">
            <div className="small text-body-secondary">
              Có thể thêm nhân viên thuộc bất kỳ phòng ban nào vào dự án.
            </div>
          </div>

          {!loadingEmployees && hasAnyLoadedEmployees && (
            <div className="mb-3">
              <div className="position-relative">
                <CFormInput
                  type="text"
                  value={employeeSearch}
                  onChange={(e) => onChangeSearch(e.target.value)}
                  placeholder="Tìm theo tên, mã nhân viên, chức vụ hoặc phòng ban..."
                  disabled={adding}
                  autoFocus
                  className="ps-5"
                />
                <CIcon
                  icon={cilSearch}
                  size="sm"
                  className="position-absolute top-50 start-0 translate-middle-y ms-3 text-body-secondary"
                />
              </div>
            </div>
          )}

          {!loadingEmployees && availableEmployees.length > 0 && (
            <div className="d-flex justify-content-between align-items-center mb-2">
              <div className="small text-body-secondary">
                Đã chọn <strong>{selectedUserIds.length}</strong> / {availableEmployees.length} nhân
                viên
              </div>

              <div className="d-flex gap-2">
                <CButton
                  type="button"
                  color="primary"
                  variant="ghost"
                  size="sm"
                  onClick={onSelectAll}
                  disabled={adding}
                >
                  Chọn tất cả
                </CButton>

                <CButton
                  type="button"
                  color="secondary"
                  variant="ghost"
                  size="sm"
                  onClick={onClearSelection}
                  disabled={adding || selectedUserIds.length === 0}
                >
                  Bỏ chọn
                </CButton>
              </div>
            </div>
          )}

          {loadingEmployees ? (
            <div className="text-center py-5">
              <CSpinner color="primary" />
              <div className="text-body-secondary small mt-3">Đang tải danh sách nhân viên...</div>
            </div>
          ) : availableEmployees.length === 0 ? (
            <div className="border rounded-3 text-center py-5">
              <CAvatar color="light" textColor="secondary" size="xl" className="mb-3">
                <CIcon icon={cilUser} />
              </CAvatar>
              <div className="fw-semibold">Không có nhân viên để thêm</div>
              <div className="text-body-secondary small mt-1 px-3">
                Tất cả nhân viên đang hoạt động đã là thành viên của dự án.
              </div>
            </div>
          ) : filteredEmployees.length === 0 ? (
            <div className="border rounded-3 text-center py-4">
              <div className="text-body-secondary">Không tìm thấy nhân viên phù hợp.</div>
            </div>
          ) : (
            <div className="border rounded-3 overflow-auto" style={{ maxHeight: '360px' }}>
              {filteredEmployees.map((employee) => {
                const checked = selectedUserIds.includes(employee.userId)
                return (
                  <div
                    key={employee.userId}
                    className={`px-3 py-3 border-bottom ${checked ? 'bg-light' : ''}`}
                  >
                    <CFormCheck
                      id={`project-member-${employee.userId}`}
                      checked={checked}
                      disabled={adding}
                      onChange={(e) => onToggleEmployee(employee.userId, e.target.checked)}
                      label={
                        <div className="ms-2">
                          <div className="fw-semibold">{employee.fullName}</div>
                          <div className="small text-body-secondary mt-1">
                            {employee.employeeCode}
                            {employee.positionName ? ` · ${employee.positionName}` : ''}
                            {employee.departmentName ? ` · ${employee.departmentName}` : ''}
                          </div>
                        </div>
                      }
                    />
                  </div>
                )
              })}
            </div>
          )}
        </CModalBody>

        <CModalFooter>
          <CButton color="secondary" variant="outline" onClick={onClose} disabled={adding}>
            Hủy
          </CButton>

          <CButton
            color="primary"
            type="submit"
            disabled={adding || loadingEmployees || selectedUserIds.length === 0}
          >
            {adding ? (
              <>
                <CSpinner size="sm" className="me-2" />
                Đang thêm...
              </>
            ) : (
              <>
                <CIcon icon={cilPlus} size="sm" className="me-1" />
                Thêm {selectedUserIds.length > 0 ? `(${selectedUserIds.length})` : ''} thành viên
              </>
            )}
          </CButton>
        </CModalFooter>
      </CForm>
    </CModal>
  )
}
