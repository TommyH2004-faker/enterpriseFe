import React, { useState, useEffect } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router-dom'
import {
  CBadge,
  CButton,
  CCard,
  CCardBody,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CNav,
  CNavItem,
  CNavLink,
  CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import {
  cilBriefcase,
  cilCheckCircle,
  cilCloudUpload,
  cilPeople,
  cilPlus,
  cilUserFollow,
} from '@coreui/icons'
import AppPagination from 'src/components/common/AppPagination'
import { useClientPagination } from 'src/hooks/usePagination'
import { authStorage } from '../../services/authStorage'
import { employeeService } from '../../services/employeeService'
import { saveLastErrorContext, type ErrorContextPayload } from '../../utils/errorContext'
import {
  EmployeeResponse,
  PendingAccountResponse,
  UpdateEmployeeRequest,
} from '../../types/Employee'
import EmployeeContent from './EmployeeContent'
import EmployeeModal from './EmployeeModal'
import ImportEmployeeModal from './ImportEmployeeModal'
import PositionRoleUser from '../PositionPage/PositonRoleUser'
import {
  emptyEmployeeUpdateForm,
  useEmployees,
} from './useEmployees.ts'

const suggestNextEmployeeCode = (employees: EmployeeResponse[], totalCount: number = 0): string => {
  const maxNum = employees.reduce((max, emp) => {
    const match = emp.employeeCode.match(/(\d+)$/)
    if (!match) return max
    const num = parseInt(match[1], 10)
    return Number.isNaN(num) ? max : Math.max(max, num)
  }, totalCount)
  return `EMP${String(maxNum + 1).padStart(3, '0')}`
}

const EmployeeManagementContent: React.FC = () => {
  const api = useEmployees()
  const pendingPagination = useClientPagination(api.pendingAccounts, 5)
  const [visible, setVisible] = useState(false)
  const [importVisible, setImportVisible] = useState(false)
  const [formData, setFormData] = useState<UpdateEmployeeRequest>(emptyEmployeeUpdateForm)
  const [editingEmployeeId, setEditingEmployeeId] = useState<string | null>(null)
  const [deletingEmployee, setDeletingEmployee] = useState<EmployeeResponse | null>(null)

  const loadSuggestedEmployeeCode = async () => {
    try {
      const nextCode = await employeeService.getNextEmployeeCode()
      if (nextCode) {
        setFormData((previous) => ({ ...previous, employeeCode: nextCode }))
      }
    } catch {
      // Giữ mã gợi ý cục bộ nếu gọi API phụ trợ không thành công
    }
  }

  const openModal = () => {
    api.resetFormErrors()
    setEditingEmployeeId(null)
    setFormData({
      ...emptyEmployeeUpdateForm,
      employeeCode: suggestNextEmployeeCode(api.employees, api.totalCount),
      departmentId: api.departments.length === 1 ? api.departments[0].id : '',
      joinedDate: new Date().toISOString().slice(0, 10),
      pendingUserId: null,
    })
    setVisible(true)
    void loadSuggestedEmployeeCode()
  }

  const openOnboardModal = (account: PendingAccountResponse) => {
    api.resetFormErrors()
    setEditingEmployeeId(null)
    const defaultDeptId =
      account.requestedDepartmentId &&
      api.departments.some((d) => d.id === account.requestedDepartmentId)
        ? account.requestedDepartmentId
        : api.departments.length === 1
          ? api.departments[0].id
          : ''

    setFormData({
      ...emptyEmployeeUpdateForm,
      employeeCode: suggestNextEmployeeCode(api.employees, api.totalCount),
      fullName: account.fullName || account.username,
      email: account.email,
      departmentId: defaultDeptId,
      joinedDate: new Date().toISOString().slice(0, 10),
      pendingUserId: account.userId,
    })
    setVisible(true)
    void loadSuggestedEmployeeCode()
  }

  const handleSelectPendingAccount = (account: PendingAccountResponse) => {
    api.resetFormErrors()
    setFormData((previous) => ({
      ...previous,
      employeeCode:
        previous.employeeCode.trim() || suggestNextEmployeeCode(api.employees, api.totalCount),
      fullName: account.fullName || account.username,
      email: account.email,
      departmentId:
        account.requestedDepartmentId &&
        api.departments.some((d) => d.id === account.requestedDepartmentId)
          ? account.requestedDepartmentId
          : previous.departmentId || (api.departments.length === 1 ? api.departments[0].id : ''),
      joinedDate: previous.joinedDate || new Date().toISOString().slice(0, 10),
      pendingUserId: account.userId,
    }))
  }

  const handleClearPendingAccount = () => {
    api.resetFormErrors()
    setFormData((previous) => ({
      ...previous,
      pendingUserId: null,
    }))
  }

  const editEmployee = (employee: EmployeeResponse) => {
    api.resetFormErrors()
    setEditingEmployeeId(employee.id)
    setFormData({
      employeeCode: employee.employeeCode,
      fullName: employee.fullName,
      email: employee.email,
      departmentId: employee.departmentId,
      positionId: employee.positionId,
      joinedDate: employee.joinedDate ? employee.joinedDate.slice(0, 10) : null,
      isActive: employee.isActive,
      pendingUserId: null,
    })
    setVisible(true)
  }

  const handleChange = (
    field: keyof UpdateEmployeeRequest,
    value: string | boolean,
  ) => {
    if (field !== 'isActive') api.clearFieldError(field)
    setFormData((previous) => ({
      ...previous,
      [field]: field === 'joinedDate' && !value ? null : value,
    }))
  }

  const handleSave = async () => {
    if (api.loading) return
    const saved = editingEmployeeId
      ? await api.updateEmployee(editingEmployeeId, formData)
      : await api.createEmployee(formData)
    if (saved) {
      setVisible(false)
      setEditingEmployeeId(null)
      setFormData({ ...emptyEmployeeUpdateForm })
      api.resetFormErrors()
    }
  }

  const handleDelete = async () => {
    if (!deletingEmployee) return
    const deleted = await api.deleteEmployee(deletingEmployee.id)
    if (deleted) setDeletingEmployee(null)
  }

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h2 className="mb-1 fw-bold text-dark">
            {api.canManageEmployees
              ? 'Quản lý Nhân viên'
              : `Nhân viên Phòng ban${api.myDepartmentName ? ` — ${api.myDepartmentName}` : ''}`}
          </h2>
          <div className="text-muted small">
            {api.departmentsLoading && (
              <CSpinner size="sm" className="me-2" variant="border" />
            )}
            {api.employeesLoading
              ? 'Đang tải dữ liệu nhân viên...'
              : api.canManageEmployees
                ? `Tổng cộng ${api.totalCount} nhân viên trong hệ thống`
                : `${api.totalCount} thành viên đang hoạt động trong phòng ban của bạn`}
          </div>
        </div>

        {api.canCreate && (
          <div className="d-flex align-items-center gap-2">
            <CButton
              color="success"
              variant="outline"
              onClick={() => setImportVisible(true)}
              className="d-flex align-items-center"
            >
              <CIcon icon={cilCloudUpload} className="me-2" />
              Nhập Excel / CSV
            </CButton>
            <CButton color="primary" onClick={openModal} className="d-flex align-items-center">
              <CIcon icon={cilPlus} className="me-2" />
              Tạo nhân viên mới
            </CButton>
          </div>
        )}
      </div>

      {api.canCreate && api.pendingAccounts.length > 0 && (
        <CCard className="mb-4 border-primary shadow-sm">
          <CCardBody className="pb-0">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <div className="fw-bold text-primary d-flex align-items-center">
                <CIcon icon={cilUserFollow} className="me-2" />
                Tài khoản đã tự đăng ký đang chờ duyệt vào Phòng ban ({api.pendingAccounts.length})
              </div>
              <span className="small text-muted">
                Bấm &ldquo;Duyệt &amp; Gán phòng ban&rdquo; để cấp hồ sơ nhân sự và đưa vào tổ chức
              </span>
            </div>
            <div className="table-responsive">
              <table className="table table-sm table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Họ và tên</th>
                    <th>Username</th>
                    <th>Email</th>
                    <th>Phòng ban đăng ký</th>
                    <th>Xác thực Email</th>
                    <th className="text-end">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingPagination.pagedItems.map((acc) => (
                    <tr key={acc.userId}>
                      <td className="fw-semibold">{acc.fullName || acc.username}</td>
                      <td>
                        <code>{acc.username}</code>
                      </td>
                      <td>{acc.email}</td>
                      <td>
                        {acc.requestedDepartmentName ? (
                          <CBadge color="info" className="text-dark bg-info bg-opacity-25 border border-info-subtle">
                            {acc.requestedDepartmentName}
                          </CBadge>
                        ) : (
                          <span className="text-muted small">Chưa chọn</span>
                        )}
                      </td>
                      <td>
                        <CBadge color={acc.isEmailVerified ? 'success' : 'warning'}>
                          {acc.isEmailVerified ? 'Đã xác thực OTP' : 'Chưa xác thực'}
                        </CBadge>
                      </td>
                      <td className="text-end">
                        <CButton
                          size="sm"
                          color="primary"
                          variant="outline"
                          onClick={() => openOnboardModal(acc)}
                        >
                          <CIcon icon={cilCheckCircle} className="me-1" />
                          Duyệt &amp; Gán phòng ban
                        </CButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <AppPagination
              page={pendingPagination.page}
              pageSize={pendingPagination.pageSize}
              totalCount={pendingPagination.totalCount}
              totalPages={pendingPagination.totalPages}
              pageSizeOptions={[5, 10, 20]}
              unitLabel="tài khoản chờ duyệt"
              compact
              className="px-0"
              onPageChange={pendingPagination.setPage}
              onPageSizeChange={pendingPagination.setPageSize}
            />
          </CCardBody>
        </CCard>
      )}

      <EmployeeContent
        employees={api.employees}
        departments={api.departments}
        positions={api.positions}
        loading={api.employeesLoading}
        canManageEmployees={api.canManageEmployees}
        canUpdate={api.canUpdate}
        canDelete={api.canDelete}
        myDepartmentName={api.myDepartmentName}
        search={api.search}
        departmentId={api.departmentId}
        positionId={api.positionId}
        includeInactive={api.includeInactive}
        page={api.pageNumber}
        pageSize={api.pageSize}
        totalCount={api.totalCount}
        totalPages={api.totalPages}
        onPageChange={api.setPageNumber}
        onPageSizeChange={api.setPageSize}
        onSearchChange={api.setSearch}
        onDepartmentChange={api.setDepartmentId}
        onPositionChange={api.setPositionId}
        onIncludeInactiveChange={api.setIncludeInactive}
        onEdit={editEmployee}
        onDelete={setDeletingEmployee}
      />

      {api.canManageEmployees && (
        <>
          <EmployeeModal
            visible={visible}
            isEditing={Boolean(editingEmployeeId)}
            loading={api.loading}
            departments={api.departments}
            departmentsLoading={api.departmentsLoading}
            positions={api.positions}
            positionsLoading={api.positionsLoading}
            positionsError={api.positionsError}
            pendingAccounts={api.pendingAccounts}
            formData={formData}
            fieldErrors={api.fieldErrors}
            generalError={api.generalError}
            onBlurField={(field) =>
              api.validateField(formData, field, {
                isEditing: Boolean(editingEmployeeId),
                isOnboardingPending: !editingEmployeeId && Boolean(formData.pendingUserId),
              })
            }
            onClose={() => {
              if (api.loading) return
              setVisible(false)
              api.resetFormErrors()
            }}
            onSave={() => void handleSave()}
            onChange={handleChange}
            onSelectPendingAccount={handleSelectPendingAccount}
            onClearPendingAccount={handleClearPendingAccount}
          />

          <ImportEmployeeModal
            visible={importVisible}
            onClose={() => setImportVisible(false)}
            onSuccess={() => {
              void api.loadEmployees()
            }}
          />

          <CModal
            visible={Boolean(deletingEmployee)}
            onClose={() => !api.loading && setDeletingEmployee(null)}
            alignment="center"
          >
            <CModalHeader>
              <CModalTitle>Xóa nhân viên</CModalTitle>
            </CModalHeader>
            <CModalBody>
              Bạn có chắc muốn xóa nhân viên <strong>{deletingEmployee?.fullName}</strong> không?
              <div className="small text-danger mt-2">
                Lưu ý: Khi xóa nhân viên, tài khoản đăng nhập liên kết của người dùng này cũng sẽ bị xóa khỏi hệ thống.
              </div>
            </CModalBody>
            <CModalFooter>
              <CButton
                color="secondary"
                onClick={() => setDeletingEmployee(null)}
                disabled={api.loading}
              >
                Hủy
              </CButton>
              <CButton color="danger" onClick={() => void handleDelete()} disabled={api.loading}>
                {api.loading && <CSpinner size="sm" className="me-2" variant="border" />}
                Xóa nhân viên
              </CButton>
            </CModalFooter>
          </CModal>
        </>
      )}
    </>
  )
}

type EmployeePageTab = 'employees' | 'positions'

const Employees: React.FC = () => {
  const location = useLocation()
  const canViewPositionTab =
    authStorage.isAdmin() ||
    authStorage.hasAnyPermission(['POSITION.CREATE', 'POSITION.UPDATE', 'POSITION.DELETE'])

  const [searchParams, setSearchParams] = useSearchParams()
  const rawTabParam = searchParams.get('tab')?.trim().toLowerCase() ?? null
  const isForbiddenHiddenTab =
    !canViewPositionTab && Boolean(rawTabParam && rawTabParam !== 'employees')

  const initialTab: EmployeePageTab =
    canViewPositionTab && rawTabParam === 'positions' ? 'positions' : 'employees'
  const [activeTab, setActiveTab] = useState<EmployeePageTab>(initialTab)

  const handleTabChange = (tab: EmployeePageTab) => {
    if (!canViewPositionTab && tab === 'positions') return
    setActiveTab(tab)
    setSearchParams({ tab })
  }

  useEffect(() => {
    const tabParam = searchParams.get('tab')?.trim().toLowerCase() ?? null
    if (!canViewPositionTab) {
      setActiveTab('employees')
      return
    }
    if (tabParam === 'employees' || tabParam === 'positions') {
      setActiveTab(tabParam)
    }
  }, [canViewPositionTab, searchParams])

  if (isForbiddenHiddenTab) {
    const forbiddenPayload: ErrorContextPayload = {
      status: 403,
      code: 'Auth.Forbidden',
      title: 'Bạn không có quyền truy cập trang này',
      message: 'Tài khoản của bạn không có quyền truy cập mục này.',
      detail: 'Vui lòng liên hệ quản trị viên nếu bạn cần được hỗ trợ.',
      path: `${location.pathname}${location.search}`,
      timestamp: Date.now(),
    }
    saveLastErrorContext(forbiddenPayload)
    return <Navigate to="/403" replace state={forbiddenPayload} />
  }

  return (
    <div className="employees-page">
      {canViewPositionTab && (
        <CCard className="border-0 shadow-sm rounded-3 mb-4">
          <CCardBody className="p-2">
            <CNav variant="pills" className="d-flex gap-2">
              <CNavItem>
                <CNavLink
                  role="button"
                  active={activeTab === 'employees'}
                  onClick={() => handleTabChange('employees')}
                  className={`d-flex align-items-center gap-2 fw-semibold px-4 py-2 rounded-2 ${
                    activeTab === 'employees'
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-secondary bg-transparent'
                  }`}
                  style={{ cursor: 'pointer' }}
                >
                  <CIcon icon={cilPeople} />
                  Nhân viên
                </CNavLink>
              </CNavItem>

              <CNavItem>
                <CNavLink
                  role="button"
                  active={activeTab === 'positions'}
                  onClick={() => handleTabChange('positions')}
                  className={`d-flex align-items-center gap-2 fw-semibold px-4 py-2 rounded-2 ${
                    activeTab === 'positions'
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-secondary bg-transparent'
                  }`}
                  style={{ cursor: 'pointer' }}
                >
                  <CIcon icon={cilBriefcase} />
                  Chức vụ
                </CNavLink>
              </CNavItem>
            </CNav>
          </CCardBody>
        </CCard>
      )}

      <div className={activeTab === 'employees' || !canViewPositionTab ? '' : 'd-none'}>
        <EmployeeManagementContent />
      </div>

      {canViewPositionTab && (
        <div className={`positions-tab-wrapper${activeTab === 'positions' ? '' : ' d-none'}`}>
          <PositionRoleUser />
        </div>
      )}
    </div>
  )
}

export default Employees