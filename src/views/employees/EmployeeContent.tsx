import React from 'react'
import {
  CBadge,
  CButton,
  CCard,
  CCardBody,
  CCardHeader,
  CFormCheck,
  CFormInput,
  CFormSelect,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilBuilding, cilPencil, cilTrash } from '@coreui/icons'
import AppPagination from 'src/components/common/AppPagination'
import { isManagerPosition } from 'src/utils/departmentManagerHelper'
import { DepartmentResponse } from '../../types/Department'
import { EmployeeResponse, PositionResponse } from '../../types/Employee'

interface Props {
  employees: EmployeeResponse[]
  departments: DepartmentResponse[]
  positions: PositionResponse[]
  loading: boolean
  canManageEmployees?: boolean
  canUpdate?: boolean
  canDelete?: boolean
  myDepartmentName?: string
  search: string
  departmentId: string
  positionId: string
  includeInactive: boolean
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  onSearchChange: (value: string) => void
  onDepartmentChange: (value: string) => void
  onPositionChange: (value: string) => void
  onIncludeInactiveChange: (value: boolean) => void
  onEdit: (employee: EmployeeResponse) => void
  onDelete: (employee: EmployeeResponse) => void
}

const formatDate = (date: string) =>
  date ? new Date(date).toLocaleDateString('vi-VN') : 'Chưa cập nhật'

const EmployeeContent: React.FC<Props> = ({
  employees,
  departments,
  positions,
  loading,
  canManageEmployees = true,
  canUpdate = true,
  canDelete = true,
  myDepartmentName,
  search,
  departmentId,
  positionId,
  includeInactive,
  page,
  pageSize,
  totalCount,
  totalPages,
  onPageChange,
  onPageSizeChange,
  onSearchChange,
  onDepartmentChange,
  onPositionChange,
  onIncludeInactiveChange,
  onEdit,
  onDelete,
}) => {
  const showActionsColumn = canManageEmployees && (canUpdate || canDelete)

  return (
    <CCard className="border-0 shadow-sm">
      <CCardHeader className="bg-white border-bottom px-4 py-3">
        <div className="d-flex flex-wrap gap-2 align-items-center justify-content-between">
          <div className="d-flex flex-wrap gap-2 align-items-center flex-grow-1">
            <CFormInput
              value={search}
              placeholder="Tìm mã, họ tên hoặc email..."
              onChange={(event) => onSearchChange(event.target.value)}
              style={{ maxWidth: '280px' }}
            />

            {canManageEmployees ? (
              <CFormSelect
                value={departmentId}
                onChange={(event) => onDepartmentChange(event.target.value)}
                style={{ maxWidth: '230px' }}
              >
                <option value="">Tất cả phòng ban</option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </CFormSelect>
            ) : (
              myDepartmentName && (
                <CBadge
                  color="primary"
                  className="bg-opacity-10 text-primary border border-primary-subtle px-3 py-2 d-inline-flex align-items-center gap-2 fw-semibold"
                  style={{ fontSize: '13px' }}
                >
                  <CIcon icon={cilBuilding} size="sm" />
                  <span>Phòng ban của bạn: {myDepartmentName}</span>
                </CBadge>
              )
            )}

            {positions.length > 0 && (
              <CFormSelect
                value={positionId}
                onChange={(event) => onPositionChange(event.target.value)}
                style={{ maxWidth: '220px' }}
              >
                <option value="">Tất cả chức vụ</option>
                {positions.map((position) => (
                  <option key={position.id} value={position.id}>
                    {position.name}
                  </option>
                ))}
              </CFormSelect>
            )}

            {canManageEmployees && (
              <CFormCheck
                type="checkbox"
                label="Hiện nhân viên đã khóa"
                checked={includeInactive}
                onChange={(event) => onIncludeInactiveChange(event.target.checked)}
              />
            )}
          </div>
        </div>
      </CCardHeader>
      <CCardBody className="p-0">
        {loading ? (
          <div className="d-flex justify-content-center py-5">
            <CSpinner color="primary" />
          </div>
        ) : employees.length ? (
          <>
            <div className="table-responsive">
              <CTable
                hover
                className="mb-0 align-middle"
                style={{ minWidth: showActionsColumn ? '1120px' : '980px', tableLayout: 'fixed' }}
              >
                <colgroup>
                  <col style={{ width: '130px' }} />
                  <col style={{ width: '190px' }} />
                  <col style={{ width: '230px' }} />
                  <col style={{ width: '175px' }} />
                  <col style={{ width: '175px' }} />
                  <col style={{ width: '125px' }} />
                  <col style={{ width: '135px' }} />
                  {showActionsColumn && <col style={{ width: '120px' }} />}
                </colgroup>
                <CTableHead>
                  <CTableRow>
                    <CTableHeaderCell className="text-nowrap">Mã nhân viên</CTableHeaderCell>
                    <CTableHeaderCell className="text-nowrap">Họ và tên</CTableHeaderCell>
                    <CTableHeaderCell className="text-nowrap">Email</CTableHeaderCell>
                    <CTableHeaderCell className="text-nowrap">Phòng ban</CTableHeaderCell>
                    <CTableHeaderCell className="text-nowrap">Chức vụ</CTableHeaderCell>
                    <CTableHeaderCell className="text-nowrap">Trạng thái</CTableHeaderCell>
                    <CTableHeaderCell className="text-nowrap">Ngày tham gia</CTableHeaderCell>
                    {showActionsColumn && (
                      <CTableHeaderCell className="pe-4 text-end text-nowrap">
                        Hành động
                      </CTableHeaderCell>
                    )}
                  </CTableRow>
                </CTableHead>
                <CTableBody>
                  {employees.map((employee) => {
                    const isDeptManager = isManagerPosition(
                      employee.positionCode,
                      employee.positionName,
                    )
                    return (
                      <CTableRow key={employee.id} style={{ height: '60px' }}>
                        <CTableDataCell className="fw-semibold">
                          <span className="d-block text-truncate" title={employee.employeeCode}>
                            {employee.employeeCode}
                          </span>
                        </CTableDataCell>
                        <CTableDataCell>
                          <span className="d-block text-truncate fw-medium text-dark" title={employee.fullName}>
                            {employee.fullName}
                          </span>
                        </CTableDataCell>
                        <CTableDataCell>
                          <span className="d-block text-truncate" title={employee.email}>
                            {employee.email}
                          </span>
                        </CTableDataCell>
                        <CTableDataCell>
                          <span className="d-block text-truncate" title={employee.departmentName}>
                            {employee.departmentName}
                          </span>
                        </CTableDataCell>
                        <CTableDataCell>
                          <div className="d-flex align-items-center gap-1 text-truncate">
                            <span
                              className={`badge ${
                                isDeptManager
                                  ? 'bg-danger bg-opacity-10 text-danger border border-danger-subtle'
                                  : 'bg-light text-dark border'
                              }`}
                              title={employee.positionName}
                            >
                              {employee.positionName}
                            </span>
                          </div>
                        </CTableDataCell>
                        <CTableDataCell>
                          <span
                            className={`badge ${employee.isActive ? 'bg-success' : 'bg-secondary'}`}
                          >
                            {employee.isActive ? 'Hoạt động' : 'Đã khóa'}
                          </span>
                        </CTableDataCell>
                        <CTableDataCell className="text-nowrap">
                          {formatDate(employee.joinedDate)}
                        </CTableDataCell>
                        {showActionsColumn && (
                          <CTableDataCell className="pe-4 text-end text-nowrap">
                            {canUpdate && (
                              <CButton
                                color="light"
                                size="sm"
                                className="border-0 text-primary me-1"
                                title="Chỉnh sửa"
                                onClick={() => onEdit(employee)}
                                disabled={loading}
                              >
                                <CIcon icon={cilPencil} />
                              </CButton>
                            )}
                            {canDelete && (
                              <CButton
                                color="light"
                                size="sm"
                                className="border-0 text-danger"
                                title="Xóa"
                                onClick={() => onDelete(employee)}
                                disabled={loading}
                              >
                                <CIcon icon={cilTrash} />
                              </CButton>
                            )}
                          </CTableDataCell>
                        )}
                      </CTableRow>
                    )
                  })}
                </CTableBody>
              </CTable>
            </div>
            <AppPagination
              page={page}
              pageSize={pageSize}
              totalCount={totalCount}
              totalPages={totalPages}
              unitLabel="nhân viên"
              loading={loading}
              onPageChange={onPageChange}
              onPageSizeChange={onPageSizeChange}
            />
          </>
        ) : (
          <div className="text-center text-muted py-5">
            {canManageEmployees
              ? 'Không có nhân viên phù hợp'
              : 'Chưa có dữ liệu nhân viên trong phòng ban của bạn'}
          </div>
        )}
      </CCardBody>
    </CCard>
  )
}

export default EmployeeContent
