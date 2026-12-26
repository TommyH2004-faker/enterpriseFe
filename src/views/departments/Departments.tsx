import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import {
  CButton,
  CCard,
  CCardBody,
  CCardHeader,
  CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilPlus, cilTrash } from '@coreui/icons'
import AppPagination from 'src/components/common/AppPagination'
import { departmentService } from 'src/services/departmentService'
import { employeeService } from 'src/services/employeeService'
import { EmployeeResponse } from 'src/types/Employee'
import { enrichDepartmentsWithManagers } from 'src/utils/departmentManagerHelper'
import { saveLastErrorContext, type ErrorContextPayload } from '../../utils/errorContext'
import {
  CreateDepartmentRequest,
  DepartmentResponse,
} from '../../types/Department'
import { useDepartments } from './useDepartments.ts'
import DepartmentContent from './DepartmentContent'
import DepartmentFilters from './DepartmentFilters'
import DepartmentModal from './DepartmentModal'
import DepartmentMembersModal from './DepartmentMembersModal'
import { authStorage } from '../../services/authStorage'

const DepartmentsInner: React.FC = () => {
  const api = useDepartments()
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list')
  const [visible, setVisible] = useState(false)
  const [editDept, setEditDept] = useState<DepartmentResponse | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [employees, setEmployees] = useState<EmployeeResponse[]>([])
  const [allRawDepartments, setAllRawDepartments] = useState<DepartmentResponse[]>([])
  const [formData, setFormData] = useState<CreateDepartmentRequest>({
    code: '',
    name: '',
    description: '',
    isActive: true,
    managerUserId: '',
  })

  const [membersModalVisible, setMembersModalVisible] = useState(false)
  const [selectedDepartmentForMembers, setSelectedDepartmentForMembers] =
    useState<DepartmentResponse | null>(null)

  const loadReferenceData = useCallback(async () => {
    try {
      const [empList, allDeptsRes] = await Promise.all([
        employeeService.getEmployees({ includeInactive: true }, { skipAuthRedirect403: true }).catch(() => []),
        departmentService.getAllDepartments(1, 200, undefined, { skipAuthRedirect403: true }).catch(() => ({
          items: [] as DepartmentResponse[],
        })),
      ])
      setEmployees(empList ?? [])
      setAllRawDepartments(allDeptsRes.items ?? [])
    } catch {
      // Bỏ qua nếu tài khoản không có quyền đọc danh sách nhân viên phụ trợ
    }
  }, [])

  useEffect(() => {
    void loadReferenceData()
  }, [loadReferenceData])

  const enrichedDepartments = useMemo(
    () => enrichDepartmentsWithManagers(api.departments, employees),
    [api.departments, employees],
  )

  const enrichedAllDepartments = useMemo(
    () =>
      enrichDepartmentsWithManagers(
        allRawDepartments.length > 0 ? allRawDepartments : api.departments,
        employees,
      ),
    [allRawDepartments, api.departments, employees],
  )

  const openCreate = () => {
    setEditDept(null)
    setFormData({
      code: '',
      name: '',
      description: '',
      isActive: true,
      managerUserId: '',
    })
    setVisible(true)
  }

  const openEdit = (department: DepartmentResponse) => {
    setEditDept(department)
    setFormData({
      code: department.code,
      name: department.name,
      description: department.description,
      isActive: department.isActive,
      managerUserId: department.managerUserId ?? '',
    })
    setVisible(true)
  }

  const openMembersModal = (department: DepartmentResponse) => {
    setSelectedDepartmentForMembers(department)
    setMembersModalVisible(true)
  }

  const handleFormChange = (
    field: keyof CreateDepartmentRequest,
    value: string | boolean,
  ) => setFormData((previous) => ({ ...previous, [field]: value }))

  const handleSave = async () => {
    if (await api.saveDepartment(formData, editDept)) {
      setVisible(false)
      await loadReferenceData()
    }
  }

  const handleSelectAll = (event: React.ChangeEvent<HTMLInputElement>) =>
    setSelectedIds(
      event.target.checked
        ? new Set(enrichedDepartments.map((department) => department.id))
        : new Set(),
    )

  const handleSelect = (id: string) =>
    setSelectedIds((previous) => {
      const next = new Set(previous)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= Math.max(1, api.pagination.totalPages)) {
      void api.fetchDepartments(page)
      setSelectedIds(new Set())
    }
  }

  const handlePageSizeChange = (size: number) => {
    void api.fetchDepartments(1, size)
    setSelectedIds(new Set())
  }

  return (
    <div className="departments-page">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="mb-0 fw-bold text-dark">Quản lý Phòng ban</h2>
          <div className="text-muted small">
            Tổng: {api.pagination.totalCount} phòng ban{' '}
            {api.loading && (
              <CSpinner size="sm" className="ms-2" variant="border" />
            )}
          </div>
        </div>
        {(authStorage.hasPermission('DEPARTMENT.CREATE') ||
          authStorage.isAdmin()) && (
          <CButton
            color="primary"
            onClick={openCreate}
            className="d-flex align-items-center gap-2"
          >
            <CIcon icon={cilPlus} />
            Thêm phòng ban
          </CButton>
        )}
      </div>

      <CCard className="border-0 shadow-sm rounded-3 mb-4 overflow-hidden">
        <CCardHeader className="bg-white border-bottom pt-3 pb-0 px-4">
          <DepartmentFilters
            searchName={api.searchName}
            sortOption={api.sortOption}
            viewMode={viewMode}
            onSearchNameChange={(value) => {
              api.setSearchName(value)
              setSelectedIds(new Set())
            }}
            onSortChange={(value) => {
              api.handleSortChange(value)
              setSelectedIds(new Set())
            }}
            onViewModeChange={setViewMode}
          />
          {selectedIds.size > 0 && (
            <div className="d-flex justify-content-between align-items-center px-3 py-2 bg-primary bg-opacity-10 rounded-2 mb-3 border border-primary border-opacity-25">
              <span className="text-primary fw-semibold small">
                {selectedIds.size} phòng ban đã chọn
              </span>
              <div className="d-flex gap-2">
                <CButton
                  color="light"
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedIds(new Set())}
                >
                  Hủy chọn
                </CButton>
                {(authStorage.hasPermission('DEPARTMENT.DELETE') ||
                  authStorage.isAdmin()) && (
                  <CButton
                    color="danger"
                    size="sm"
                    className="text-white"
                    onClick={async () => {
                      const ok = await api.deleteSelected(selectedIds)
                      if (ok) {
                        setSelectedIds(new Set())
                      }
                    }}
                    disabled={api.loading}
                  >
                    <CIcon icon={cilTrash} className="me-1" />
                    Xóa đã chọn
                  </CButton>
                )}
              </div>
            </div>
          )}
        </CCardHeader>
        <CCardBody className="p-0">
          {api.loading && !enrichedDepartments.length ? (
            <div className="d-flex justify-content-center py-5">
              <CSpinner color="primary" />
            </div>
          ) : enrichedDepartments.length ? (
            <DepartmentContent
              departments={enrichedDepartments}
              viewMode={viewMode}
              selectedIds={selectedIds}
              loading={api.loading}
              onSelectAll={handleSelectAll}
              onSelect={handleSelect}
              onEdit={openEdit}
              onDelete={api.deleteDepartment}
              onViewMembers={openMembersModal}
            />
          ) : (
            <div className="text-center py-5 text-muted">
              Không có dữ liệu phòng ban
            </div>
          )}
          <AppPagination
            page={api.pagination.pageNumber}
            pageSize={api.pagination.pageSize}
            totalCount={api.pagination.totalCount}
            totalPages={api.pagination.totalPages}
            unitLabel="phòng ban"
            loading={api.loading}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        </CCardBody>
      </CCard>

      <DepartmentModal
        visible={visible}
        loading={api.loading}
        editDept={editDept}
        allDepartments={enrichedAllDepartments}
        preloadedEmployees={employees}
        formData={formData}
        onClose={() => setVisible(false)}
        onSave={() => void handleSave()}
        onChange={handleFormChange}
      />

      <DepartmentMembersModal
        visible={membersModalVisible}
        department={selectedDepartmentForMembers}
        onClose={() => setMembersModalVisible(false)}
        onMembersChanged={() => {
          void api.fetchDepartments(api.pagination.pageNumber, api.pagination.pageSize)
          void loadReferenceData()
        }}
      />
    </div>
  )
}

const Departments: React.FC = () => {
  const location = useLocation()
  const canAccessDepartments =
    authStorage.isAdmin() ||
    authStorage.hasAnyPermission([
      'DEPARTMENT.CREATE',
      'DEPARTMENT.UPDATE',
      'DEPARTMENT.DELETE',
      'DEPARTMENT_MEMBER.ADD',
    ])

  if (!canAccessDepartments) {
    const payload: ErrorContextPayload = {
      status: 403,
      code: 'Auth.Forbidden',
      title: 'Bạn không có quyền truy cập trang này',
      message: 'Tài khoản của bạn không có quyền truy cập trang "Phòng ban".',
      detail: 'Vui lòng liên hệ quản trị viên nếu bạn cần được hỗ trợ.',
      path: `${location.pathname}${location.search}`,
      timestamp: Date.now(),
    }
    saveLastErrorContext(payload)
    return <Navigate to="/403" replace state={payload} />
  }
  return <DepartmentsInner />
}

export default Departments
