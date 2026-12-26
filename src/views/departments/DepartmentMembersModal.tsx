import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CBadge,
  CButton,
  CFormInput,
  CFormSelect,
  CInputGroup,
  CInputGroupText,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import {
  cilArrowRight,
  cilPeople,
  cilPlus,
  cilSearch,
  cilUser,
} from '@coreui/icons'
import toast from 'react-hot-toast'
import {
  DepartmentMemberResponse,
  DepartmentMemberRole,
  DepartmentResponse,
} from '../../types/Department'
import { departmentService } from '../../services/departmentService'
import { employeeService } from '../../services/employeeService'
import { authStorage } from '../../services/authStorage'
import { EmployeeResponse, PositionResponse } from '../../types/Employee'
import { groupPositionsForDepartment } from '../../utils/positionDepartmentHelper'
import AppPagination from 'src/components/common/AppPagination'
import { useClientPagination } from 'src/hooks/usePagination'

interface Props {
  visible: boolean
  department: DepartmentResponse | null
  onClose: () => void
  onMembersChanged?: () => void
}

const EMPTY_GUID = '00000000-0000-0000-0000-000000000000'

const normalizeDepartmentRole = (
  role: DepartmentMemberRole | string | number | undefined,
): DepartmentMemberRole => {
  if (typeof role === 'number') {
    if (role === DepartmentMemberRole.Head) return DepartmentMemberRole.Head
    if (role === DepartmentMemberRole.DeputyHead) return DepartmentMemberRole.DeputyHead
    return DepartmentMemberRole.Member
  }
  const raw = String(role ?? '').trim().toLowerCase()
  if (raw === '1' || raw === 'head') return DepartmentMemberRole.Head
  if (raw === '2' || raw === 'deputyhead' || raw === 'deputy_head') {
    return DepartmentMemberRole.DeputyHead
  }
  return DepartmentMemberRole.Member
}

const getRoleBadge = (role: DepartmentMemberRole | string | number) => {
  switch (normalizeDepartmentRole(role)) {
    case DepartmentMemberRole.Head:
      return <CBadge color="danger">Trưởng phòng</CBadge>
    case DepartmentMemberRole.DeputyHead:
      return <CBadge color="info">Phó phòng</CBadge>
    case DepartmentMemberRole.Member:
    default:
      return <CBadge color="secondary">Thành viên</CBadge>
  }
}

const getRoleSelectBorderClass = (role: DepartmentMemberRole): string => {
  switch (role) {
    case DepartmentMemberRole.Head:
      return 'border-danger text-danger fw-semibold'
    case DepartmentMemberRole.DeputyHead:
      return 'border-info text-info-emphasis fw-semibold'
    default:
      return ''
  }
}

const DepartmentMembersModal: React.FC<Props> = ({
  visible,
  department,
  onClose,
  onMembersChanged,
}) => {
  const navigate = useNavigate()
  const [members, setMembers] = useState<DepartmentMemberResponse[]>([])
  const [employees, setEmployees] = useState<EmployeeResponse[]>([])
  const [positions, setPositions] = useState<PositionResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)

  // Tìm kiếm & lọc trong modal
  const [searchKeyword, setSearchKeyword] = useState('')
  const [roleFilter, setRoleFilter] = useState<string>('ALL')

  // Form thêm thành viên chưa có phòng ban (chỉ hiện khi có nhân sự trống phòng)
  const [selectedUserId, setSelectedUserId] = useState<string>('')
  const [selectedRole, setSelectedRole] = useState<DepartmentMemberRole>(
    DepartmentMemberRole.Member,
  )

  const currentUserId = authStorage.getCurrentUserId()
  const isAdmin = authStorage.isAdmin()

  const resolveEffectiveRole = (m: DepartmentMemberResponse): DepartmentMemberRole =>
    department?.managerUserId && m.userId === department.managerUserId
      ? DepartmentMemberRole.Head
      : normalizeDepartmentRole(m.role)

  const isCurrentUserHead = Boolean(
    department &&
      currentUserId &&
      (department.managerUserId === currentUserId ||
        members.some(
          (m) =>
            m.userId === currentUserId &&
            normalizeDepartmentRole(m.role) === DepartmentMemberRole.Head,
        )),
  )

  const isCurrentUserDeputy =
    !isCurrentUserHead &&
    Boolean(
      currentUserId &&
        members.some(
          (m) =>
            m.userId === currentUserId &&
            normalizeDepartmentRole(m.role) === DepartmentMemberRole.DeputyHead,
        ),
    )

  const canManageMembers =
    isAdmin ||
    isCurrentUserHead ||
    isCurrentUserDeputy ||
    authStorage.hasAnyPermission([
      'DEPARTMENT_MEMBER.ADD',
      'EMPLOYEE.CREATE',
      'EMPLOYEE.UPDATE',
    ])

  const canChangeDepartmentRole =
    isAdmin ||
    (authStorage.hasPermission('DEPARTMENT_MEMBER.CHANGE_ROLE') &&
      (isCurrentUserHead || authStorage.hasPermission('DEPARTMENT.UPDATE')))

  const canUpdatePosition =
    isAdmin ||
    authStorage.hasPermission('EMPLOYEE.UPDATE') ||
    isCurrentUserHead ||
    isCurrentUserDeputy

  useEffect(() => {
    if (visible && department) {
      setSearchKeyword('')
      setRoleFilter('ALL')
      void loadMembers()
      if (canManageMembers) {
        void loadAllEmployees()
      }
      if (canUpdatePosition) {
        void loadPositions()
      }
    } else {
      setMembers([])
      setSelectedUserId('')
      setSearchKeyword('')
      setRoleFilter('ALL')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, department?.id])

  const loadPositions = async () => {
    try {
      const data = await employeeService.getPositions({ skipAuthRedirect403: true })
      setPositions(data || [])
    } catch {
      // Bỏ qua nếu không có quyền xem danh mục chức vụ
    }
  }

  const loadMembers = async (silent = false) => {
    if (!department) return
    if (!silent) {
      setLoading(true)
    }
    try {
      const data = await departmentService.getMembers(department.id)
      setMembers(data)
    } catch {
      toast.error('Không thể tải danh sách thành viên phòng ban')
    } finally {
      if (!silent) {
        setLoading(false)
      }
    }
  }

  const loadAllEmployees = async () => {
    try {
      const data = await employeeService.getEmployees(undefined, {
        skipAuthRedirect403: true,
      })
      setEmployees(data || [])
    } catch {
      // Bỏ qua lỗi phụ
    }
  }

  const handleAddMember = async () => {
    if (!department || !selectedUserId) {
      toast.error('Vui lòng chọn nhân viên để thêm')
      return
    }

    setActionLoading(true)
    try {
      await departmentService.addMember(department.id, {
        userId: selectedUserId,
        role: Number(selectedRole) as DepartmentMemberRole,
      })
      toast.success('Thêm thành viên vào phòng ban thành công!')
      setSelectedUserId('')
      await loadMembers(true)
      onMembersChanged?.()
    } catch (error: any) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.errors?.[0]?.description ||
        'Thêm thành viên thất bại'
      toast.error(message)
    } finally {
      setActionLoading(false)
    }
  }

  const handleUpdateRole = async (
    userId: string,
    newRole: DepartmentMemberRole,
  ) => {
    if (!department) return
    setActionLoading(true)
    try {
      await departmentService.updateMemberRole(department.id, userId, {
        role: Number(newRole) as DepartmentMemberRole,
      })
      toast.success('Cập nhật vai trò phòng ban thành công!')
      await loadMembers(true)
      onMembersChanged?.()
    } catch (error: any) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.errors?.[0]?.description ||
        'Không thể cập nhật vai trò'
      toast.error(message)
    } finally {
      setActionLoading(false)
    }
  }

  const handleUpdatePosition = async (
    member: DepartmentMemberResponse,
    newPositionId: string,
  ) => {
    if (!department || !newPositionId || newPositionId === member.positionId) return
    setActionLoading(true)
    try {
      await departmentService.updateMemberPosition(department.id, member.userId, {
        positionId: newPositionId,
      })
      toast.success('Cập nhật chức danh thành công!')
      await loadMembers(true)
      onMembersChanged?.()
    } catch (error: any) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.errors?.[0]?.description ||
        'Không thể cập nhật chức danh'
      toast.error(message)
    } finally {
      setActionLoading(false)
    }
  }

  const handleNavigateToEmployees = () => {
    onClose()
    navigate('/employees')
  }

  const positionSections = useMemo(
    () => groupPositionsForDepartment(positions, department ?? undefined, false),
    [positions, department],
  )

  const currentMemberUserIds = useMemo(
    () => new Set(members.map((m) => m.userId)),
    [members],
  )

  const availableEmployees = useMemo(
    () =>
      employees.filter(
        (e) =>
          e.isActive &&
          !currentMemberUserIds.has(e.userId) &&
          (!e.departmentId || e.departmentId === EMPTY_GUID),
      ),
    [employees, currentMemberUserIds],
  )

  const summaryCounts = useMemo(() => {
    let leaders = 0
    let regular = 0
    for (const m of members) {
      const r = resolveEffectiveRole(m)
      if (r === DepartmentMemberRole.Head || r === DepartmentMemberRole.DeputyHead) {
        leaders++
      } else {
        regular++
      }
    }
    return { total: members.length, leaders, regular }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [members, department?.managerUserId])

  const filteredMembers = useMemo(() => {
    const kw = searchKeyword.trim().toLowerCase()
    return members.filter((m) => {
      const effectiveRole = resolveEffectiveRole(m)
      if (roleFilter !== 'ALL' && String(effectiveRole) !== roleFilter) {
        return false
      }
      if (!kw) return true
      return (
        (m.fullName || '').toLowerCase().includes(kw) ||
        (m.employeeCode || '').toLowerCase().includes(kw) ||
        (m.email || '').toLowerCase().includes(kw) ||
        (m.positionName || '').toLowerCase().includes(kw)
      )
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [members, searchKeyword, roleFilter, department?.managerUserId])

  const pagination = useClientPagination(filteredMembers, 8)

  return (
    <CModal visible={visible} onClose={onClose} size="xl" alignment="center">
      <CModalHeader className="bg-light border-bottom">
        <CModalTitle className="fw-bold d-flex align-items-center gap-2">
          <CIcon icon={cilPeople} className="text-primary" />
          Thành viên phòng ban — {department?.name}
        </CModalTitle>
      </CModalHeader>

      <CModalBody className="p-4">
        {/* Tóm tắt phòng ban */}
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3 p-3 bg-light rounded-3 border">
          <div>
            <div className="d-flex align-items-center gap-2">
              <span className="fw-bold text-dark fs-6">{department?.name}</span>
              <CBadge color={department?.isActive ? 'success' : 'secondary'}>
                {department?.isActive ? 'Đang hoạt động' : 'Ngưng hoạt động'}
              </CBadge>
            </div>
            <div className="text-muted small mt-1">
              Mã phòng: <span className="fw-semibold text-dark">{department?.code}</span>
            </div>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            <span className="badge bg-white text-dark border px-3 py-2 fw-normal">
              Tổng nhân sự: <strong className="text-primary">{summaryCounts.total}</strong>
            </span>
            <span className="badge bg-white text-dark border px-3 py-2 fw-normal">
              Trưởng / Phó phòng: <strong className="text-danger">{summaryCounts.leaders}</strong>
            </span>
            <span className="badge bg-white text-dark border px-3 py-2 fw-normal">
              Thành viên: <strong>{summaryCounts.regular}</strong>
            </span>
          </div>
        </div>

        {/* Khu vực Thêm nhanh (chỉ hiển thị khi thực sự có nhân sự trống phòng) hoặc Thanh điều hướng sang Quản lý Nhân viên */}
        {canManageMembers && availableEmployees.length > 0 && (
          <div className="card mb-3 border shadow-sm bg-body-tertiary">
            <div className="card-body p-3">
              <h6 className="fw-bold mb-2 d-flex align-items-center gap-2">
                <CIcon icon={cilPlus} className="text-success" />
                Gán nhân viên chưa có phòng ban vào phòng này
              </h6>
              <div className="row g-2 align-items-center">
                <div className="col-md-6">
                  <CFormSelect
                    size="sm"
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    disabled={actionLoading}
                  >
                    <option value="">-- Chọn nhân viên chưa có phòng ban --</option>
                    {availableEmployees.map((emp) => (
                      <option key={emp.userId} value={emp.userId}>
                        {emp.fullName} ({emp.employeeCode} - {emp.email})
                      </option>
                    ))}
                  </CFormSelect>
                </div>
                <div className="col-md-4">
                  <CFormSelect
                    size="sm"
                    value={selectedRole}
                    onChange={(e) =>
                      setSelectedRole(Number(e.target.value) as DepartmentMemberRole)
                    }
                    disabled={actionLoading}
                  >
                    <option value={DepartmentMemberRole.Member}>Thành viên</option>
                    {canChangeDepartmentRole && (
                      <>
                        <option value={DepartmentMemberRole.DeputyHead}>Phó phòng</option>
                        <option value={DepartmentMemberRole.Head}>Trưởng phòng</option>
                      </>
                    )}
                  </CFormSelect>
                </div>
                <div className="col-md-2">
                  <CButton
                    color="primary"
                    size="sm"
                    className="w-100"
                    onClick={handleAddMember}
                    disabled={!selectedUserId || actionLoading}
                  >
                    {actionLoading ? <CSpinner size="sm" /> : 'Thêm'}
                  </CButton>
                </div>
              </div>
            </div>
          </div>
        )}

        {canManageMembers && availableEmployees.length === 0 && (
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 px-3 py-2 rounded-3 bg-primary bg-opacity-10 border border-primary border-opacity-25">
            <div className="small text-dark">
              Để <strong>tạo nhân viên mới</strong>, <strong>duyệt tài khoản chờ</strong> hoặc{' '}
              <strong>điều chuyển nhân sự giữa các phòng ban</strong>, vui lòng thao tác tại trang Quản lý Nhân viên.
            </div>
            <CButton
              color="primary"
              size="sm"
              variant="outline"
              className="d-flex align-items-center gap-1 bg-white"
              onClick={handleNavigateToEmployees}
            >
              Mở Quản lý Nhân viên
              <CIcon icon={cilArrowRight} size="sm" />
            </CButton>
          </div>
        )}

        {/* Thanh tìm kiếm & lọc vai trò */}
        <div className="row g-2 align-items-center mb-3">
          <div className="col-md-8">
            <CInputGroup size="sm">
              <CInputGroupText className="bg-white">
                <CIcon icon={cilSearch} />
              </CInputGroupText>
              <CFormInput
                placeholder="Tìm theo họ tên, mã nhân viên, email hoặc chức danh..."
                value={searchKeyword}
                onChange={(e) => {
                  setSearchKeyword(e.target.value)
                  pagination.setPage(1)
                }}
              />
            </CInputGroup>
          </div>
          <div className="col-md-4">
            <CFormSelect
              size="sm"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value)
                pagination.setPage(1)
              }}
            >
              <option value="ALL">Tất cả vai trò ({members.length})</option>
              <option value={String(DepartmentMemberRole.Head)}>Trưởng phòng</option>
              <option value={String(DepartmentMemberRole.DeputyHead)}>Phó phòng</option>
              <option value={String(DepartmentMemberRole.Member)}>Thành viên</option>
            </CFormSelect>
          </div>
        </div>

        {/* Bảng danh sách thành viên */}
        {loading ? (
          <div className="text-center py-5">
            <CSpinner color="primary" />
            <div className="text-muted small mt-2">Đang tải danh sách thành viên...</div>
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="text-center py-4 text-muted border rounded-3 bg-light">
            {members.length === 0
              ? 'Phòng ban này chưa có thành viên nào.'
              : 'Không tìm thấy thành viên khớp với bộ lọc hiện tại.'}
          </div>
        ) : (
          <div className="table-responsive border rounded-3">
            <CTable hover align="middle" className="mb-0">
              <CTableHead className="table-light">
                <CTableRow>
                  <CTableHeaderCell style={{ minWidth: '250px' }}>Nhân viên</CTableHeaderCell>
                  <CTableHeaderCell style={{ minWidth: '230px' }}>
                    Chức danh chuyên môn
                  </CTableHeaderCell>
                  <CTableHeaderCell style={{ minWidth: '175px' }}>
                    Vai trò phòng ban
                  </CTableHeaderCell>
                  <CTableHeaderCell style={{ minWidth: '120px' }}>
                    Ngày gia nhập
                  </CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {pagination.pagedItems.map((m) => {
                  const effectiveRole = resolveEffectiveRole(m)
                  const isRowHead = effectiveRole === DepartmentMemberRole.Head
                  const isLockedOrInactive =
                    !m.isActive ||
                    (m.userStatus && m.userStatus.toLowerCase() !== 'active')

                  const canEditRowPosition =
                    canUpdatePosition &&
                    Boolean(m.employeeId) &&
                    positions.length > 0 &&
                    !(
                      isCurrentUserDeputy &&
                      isRowHead &&
                      m.userId !== currentUserId
                    )

                  const hasInSections = positionSections.some((sec) =>
                    sec.positions.some((p) => p.id === m.positionId),
                  )

                  return (
                    <CTableRow key={m.id}>
                      <CTableDataCell>
                        <div className="d-flex align-items-center gap-2">
                          {m.avatarUrl ? (
                            <img
                              src={m.avatarUrl}
                              alt={m.fullName}
                              className="rounded-circle flex-shrink-0"
                              style={{ width: '36px', height: '36px', objectFit: 'cover' }}
                            />
                          ) : (
                            <div
                              className="rounded-circle bg-primary bg-opacity-10 text-primary d-flex align-items-center justify-content-center flex-shrink-0"
                              style={{ width: '36px', height: '36px' }}
                            >
                              <CIcon icon={cilUser} />
                            </div>
                          )}
                          <div>
                            <div className="d-flex align-items-center gap-2 flex-wrap">
                              <span className="fw-semibold text-dark">{m.fullName}</span>
                              {isLockedOrInactive && (
                                <CBadge color="warning" className="text-dark">
                                  Đã khóa
                                </CBadge>
                              )}
                            </div>
                            <div className="text-muted small">
                              {m.employeeCode ? `${m.employeeCode} • ` : ''}
                              {m.email}
                            </div>
                          </div>
                        </div>
                      </CTableDataCell>

                      <CTableDataCell>
                        {!canEditRowPosition ? (
                          <span className="badge bg-light text-dark border fw-normal px-2 py-1">
                            {m.positionName || 'Chưa cập nhật'}
                          </span>
                        ) : (
                          <CFormSelect
                            size="sm"
                            value={m.positionId ?? ''}
                            onChange={(e) => handleUpdatePosition(m, e.target.value)}
                            disabled={actionLoading}
                          >
                            {!m.positionId && (
                              <option value="">-- Chọn chức danh --</option>
                            )}
                            {m.positionId && !hasInSections && (
                              <option value={m.positionId}>
                                {m.positionName || 'Chức danh hiện tại'}
                              </option>
                            )}
                            {positionSections.map((section) => (
                              <optgroup key={section.key} label={section.label}>
                                {section.positions.map((pos) => (
                                  <option key={pos.id} value={pos.id}>
                                    {pos.name}
                                  </option>
                                ))}
                              </optgroup>
                            ))}
                          </CFormSelect>
                        )}
                      </CTableDataCell>

                      <CTableDataCell>
                        {canChangeDepartmentRole ? (
                          <CFormSelect
                            size="sm"
                            className={getRoleSelectBorderClass(effectiveRole)}
                            style={{ maxWidth: '160px' }}
                            value={effectiveRole}
                            onChange={(e) =>
                              handleUpdateRole(
                                m.userId,
                                Number(e.target.value) as DepartmentMemberRole,
                              )
                            }
                            disabled={actionLoading}
                          >
                            <option value={DepartmentMemberRole.Head}>Trưởng phòng</option>
                            <option value={DepartmentMemberRole.DeputyHead}>Phó phòng</option>
                            <option value={DepartmentMemberRole.Member}>Thành viên</option>
                          </CFormSelect>
                        ) : (
                          getRoleBadge(effectiveRole)
                        )}
                      </CTableDataCell>

                      <CTableDataCell className="text-muted small">
                        {m.joinedDate
                          ? new Date(m.joinedDate).toLocaleDateString('vi-VN')
                          : '—'}
                      </CTableDataCell>
                    </CTableRow>
                  )
                })}
              </CTableBody>
            </CTable>
            <AppPagination
              page={pagination.page}
              pageSize={pagination.pageSize}
              totalCount={pagination.totalCount}
              totalPages={pagination.totalPages}
              pageSizeOptions={[8, 15, 30]}
              unitLabel="thành viên"
              compact
              onPageChange={pagination.setPage}
              onPageSizeChange={pagination.setPageSize}
            />
          </div>
        )}
      </CModalBody>

      <CModalFooter className="border-top">
        <CButton color="secondary" onClick={onClose}>
          Đóng
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

export default DepartmentMembersModal
