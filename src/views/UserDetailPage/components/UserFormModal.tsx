import React, { useMemo } from 'react'
import {
  CAlert,
  CBadge,
  CButton,
  CForm,
  CFormInput,
  CFormLabel,
  CFormSelect,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CSpinner,
} from '@coreui/react'
import {
  getModuleLabel,
  getModuleSortOrder,
  getPermissionMeta,
  getRoleDescription,
  getRoleDisplayName,
  isSystemRole,
} from 'src/constants/rbacMetadata'
import { User } from 'src/types/user'

interface RoleOption {
  id: string
  code: string
  displayName: string
  description?: string
  isSystem?: boolean
}

interface PermissionOption {
  id: string
  code: string
  module: string
  action: string
  displayName: string
  description: string
}

interface UserForm {
  username: string
  email: string
  fullName: string
  status: number
  roleIds: string[]
  rolePermissions: Record<string, string[]>
}

interface UserFormModalProps {
  visible: boolean
  loading?: boolean
  editingUser: User | null
  form: UserForm
  formError?: string | null
  roles?: RoleOption[]
  permissions?: PermissionOption[]
  loadingRoleIds?: Record<string, boolean>
  onClose: () => void
  onSubmit: (form: UserForm) => void | Promise<void>
  onToggleRole: (roleId: string, checked: boolean) => void | Promise<void>
  onFormChange: (updates: Partial<UserForm>) => void
}

const UserFormModal: React.FC<UserFormModalProps> = ({
  visible,
  loading = false,
  editingUser,
  form,
  formError,
  roles = [],
  permissions = [],
  loadingRoleIds = {},
  onClose,
  onSubmit,
  onToggleRole,
  onFormChange,
}) => {
  const handleChange = (
    field: keyof UserForm,
    value: string | number | string[] | Record<string, string[]>,
  ) => {
    onFormChange({
      [field]: value,
    } as Partial<UserForm>)
  }

  const getRole = (roleId: string) =>
    roles.find((role) => role.id === roleId)

  const permissionMap = useMemo(() => {
    const map = new Map<string, PermissionOption>()
    permissions.forEach((p) => map.set(p.id, p))
    return map
  }, [permissions])

  return (
    <CModal
      visible={visible}
      onClose={onClose}
      size="lg"
      backdrop="static"
      alignment="center"
    >
      <CModalHeader>
        <CModalTitle>
          {editingUser ? 'Chỉnh sửa người dùng' : 'Thêm người dùng'}
        </CModalTitle>
      </CModalHeader>

      <CModalBody style={{ maxHeight: '72vh', overflowY: 'auto' }}>
        {formError && <div className="alert alert-danger">{formError}</div>}

        <CForm>
          <div className="row g-3">
            <div className="col-md-6">
              <CFormLabel>Tên đăng nhập</CFormLabel>
              <CFormInput
                value={form.username}
                disabled={!!editingUser}
                onChange={(e) => handleChange('username', e.target.value)}
                placeholder="Nhập tên đăng nhập"
              />
            </div>

            <div className="col-md-6">
              <CFormLabel>Email</CFormLabel>
              <CFormInput
                type="email"
                value={form.email}
                onChange={(e) => handleChange('email', e.target.value)}
                placeholder="example@company.com"
              />
            </div>

            <div className="col-md-8">
              <CFormLabel>Họ và tên</CFormLabel>
              <CFormInput
                value={form.fullName}
                onChange={(e) => handleChange('fullName', e.target.value)}
                placeholder="Nhập họ và tên"
              />
            </div>

            <div className="col-md-4">
              <CFormLabel>Trạng thái</CFormLabel>
              <CFormSelect
                value={form.status}
                onChange={(e) => handleChange('status', Number(e.target.value))}
              >
                <option value={1}>Chờ kích hoạt</option>
                <option value={2}>Hoạt động</option>
                <option value={3}>Không hoạt động</option>
                <option value={4}>Đã khóa</option>
                <option value={5}>Đã xóa</option>
              </CFormSelect>
            </div>
          </div>

          <hr className="my-4" />

          <h6 className="fw-semibold mb-2">Vai trò hệ thống</h6>
          <div className="small text-body-secondary mb-3">
            Chọn một hoặc nhiều vai trò phù hợp để áp dụng quyền cho tài khoản này. Quyền chi tiết của từng vai trò sẽ hiển thị ngay bên dưới.
          </div>

          <div className="border rounded p-3 mb-3">
            {roles.length === 0 ? (
              <div className="text-body-secondary small">
                Chưa có danh sách vai trò.
              </div>
            ) : (
              roles.map((role) => {
                const checked = form.roleIds.includes(role.id)
                const systemRole = isSystemRole(role)

                return (
                  <div key={role.id} className="mb-2">
                    <label
                      className={`d-flex align-items-start gap-2 p-2 rounded border ${
                        checked
                          ? 'border-primary border-opacity-50 bg-primary bg-opacity-10'
                          : 'border-light-subtle'
                      }`}
                      style={{ cursor: 'pointer' }}
                    >
                      <input
                        type="checkbox"
                        className="form-check-input mt-1"
                        checked={checked}
                        onChange={(e) =>
                          void onToggleRole(role.id, e.target.checked)
                        }
                      />

                      <div className="flex-grow-1">
                        <div className="d-flex flex-wrap align-items-center gap-2">
                          <strong>{getRoleDisplayName(role)}</strong>
                          <CBadge
                            color={systemRole ? 'primary' : 'success'}
                            shape="rounded-pill"
                            className="bg-opacity-10 fw-medium"
                            style={{
                              color: systemRole
                                ? 'var(--cui-primary)'
                                : 'var(--cui-success)',
                            }}
                          >
                            {systemRole ? 'Vai trò hệ thống' : 'Vai trò tùy chỉnh'}
                          </CBadge>
                        </div>
                        <div className="small text-body-secondary mt-1">
                          {getRoleDescription(role)}
                        </div>
                      </div>
                    </label>
                  </div>
                )
              })
            )}
          </div>

          {form.roleIds.length > 0 && (
            <div>
              <CAlert color="info" className="small py-2 mb-3">
                Quyền chi tiết được kế thừa theo vai trò đã chọn. Để điều chỉnh quyền của vai trò tùy chỉnh, vui lòng cấu hình tại mục <strong>Quản lý vai trò</strong>.
              </CAlert>

              {form.roleIds.map((roleId) => {
                const role = getRole(roleId)
                const isRoleLoading = !!loadingRoleIds[roleId]
                const assignedIds = form.rolePermissions[roleId] ?? []

                const grouped = assignedIds.reduce<Record<string, string[]>>(
                  (acc, permId) => {
                    const perm = permissionMap.get(permId)
                    if (!perm) return acc
                    const meta = getPermissionMeta(perm)
                    if (!acc[meta.module]) acc[meta.module] = []
                    acc[meta.module].push(meta.label)
                    return acc
                  },
                  {},
                )

                const moduleKeys = Object.keys(grouped).sort(
                  (a, b) => getModuleSortOrder(a) - getModuleSortOrder(b),
                )

                return (
                  <div
                    key={roleId}
                    className="border rounded p-3 mb-3 bg-body-tertiary"
                  >
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2 pb-2 border-bottom">
                      <span className="fw-semibold">
                        {role ? getRoleDisplayName(role) : 'Vai trò đã chọn'}
                      </span>
                      {isRoleLoading ? (
                        <span className="small text-body-secondary d-inline-flex align-items-center gap-1">
                          <CSpinner size="sm" />
                          Đang tải quyền...
                        </span>
                      ) : (
                        <CBadge color="primary" shape="rounded-pill">
                          {assignedIds.length} quyền · {moduleKeys.length} nhóm
                        </CBadge>
                      )}
                    </div>

                    {isRoleLoading ? (
                      <div className="text-center py-3 text-body-secondary small">
                        <CSpinner size="sm" className="me-2" />
                        Đang tải danh sách quyền của vai trò...
                      </div>
                    ) : moduleKeys.length === 0 ? (
                      <div className="small text-body-secondary">
                        Vai trò này hiện chưa được gán quyền chức năng nào.
                      </div>
                    ) : (
                      <div className="row g-2">
                        {moduleKeys.map((modKey) => (
                          <div key={modKey} className="col-12 col-md-6">
                            <div className="p-2 rounded border bg-body h-100">
                              <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
                                <span className="small fw-semibold text-primary">
                                  {getModuleLabel(modKey)}
                                </span>
                                <CBadge color="secondary" shape="rounded-pill">
                                  {grouped[modKey].length}
                                </CBadge>
                              </div>
                              <ul className="mb-0 ps-3 small text-body-secondary">
                                {grouped[modKey].map((label) => (
                                  <li key={label}>{label}</li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </CForm>
      </CModalBody>

      <CModalFooter>
        <CButton
          color="secondary"
          variant="outline"
          onClick={onClose}
          disabled={loading}
        >
          Hủy
        </CButton>

        <CButton
          color="primary"
          onClick={() => onSubmit(form)}
          disabled={loading}
        >
          {loading && <CSpinner size="sm" className="me-2" />}
          {editingUser ? 'Lưu thay đổi' : 'Tạo người dùng'}
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

export default UserFormModal
