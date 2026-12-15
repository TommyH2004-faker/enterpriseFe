import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  CAlert,
  CBadge,
  CButton,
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
import {
  cilCheck,
  cilLockLocked,
  cilSearch,
  cilWarning,
  cilX,
} from '@coreui/icons'
import toast from 'react-hot-toast'
import ToastAlert from 'src/components/ToastAlert'
import {
  getModuleLabel,
  getModuleSortOrder,
  getRoleDescription,
  getRoleDisplayName,
  isSystemRole,
} from 'src/constants/rbacMetadata'
import type { Role } from 'src/types/role'
import { ROLE_MESSAGES } from '../contants/RoleConstants'
import {
  type EnrichedRolePermission,
  useRolePermission,
} from '../hooks/useRolePermission'

interface RolePermissionModalProps {
  visible: boolean
  role: Role | null
  mode: 'view' | 'edit'
  onClose: () => void
  onSaved?: () => void
}

const RolePermissionModal: React.FC<RolePermissionModalProps> = ({
  visible,
  role,
  mode,
  onClose,
  onSaved,
}) => {
  const roleId = role?.id ?? null
  const systemRole = isSystemRole(role)
  const isReadOnly = mode === 'view' || systemRole

  const [confirmingImpact, setConfirmingImpact] = useState(false)

  const {
    permissions,
    allPermissionsCount,
    selectedPermissionIds,
    initialSelectedIds,
    loading,
    saving,
    error,

    search,
    setSearch,

    togglePermission,
    toggleModule,

    isModuleFullySelected,
    isModulePartiallySelected,

    selectAll,
    clearAll,

    save,
  } = useRolePermission(roleId)

  const displayedPermissions = useMemo(() => {
    if (isReadOnly) {
      return permissions.filter((p) => selectedPermissionIds.has(p.id))
    }
    return permissions
  }, [isReadOnly, permissions, selectedPermissionIds])

  const groupedPermissions = useMemo(() => {
    return displayedPermissions.reduce<Record<string, EnrichedRolePermission[]>>(
      (groups, permission) => {
        if (!groups[permission.vnModuleKey]) {
          groups[permission.vnModuleKey] = []
        }
        groups[permission.vnModuleKey].push(permission)
        return groups
      },
      {},
    )
  }, [displayedPermissions])

  const modules = useMemo(() => {
    return Object.keys(groupedPermissions).sort(
      (a, b) => getModuleSortOrder(a) - getModuleSortOrder(b),
    )
  }, [groupedPermissions])

  const selectedCount = selectedPermissionIds.size

  const diffSummary = useMemo(() => {
    let added = 0
    let removed = 0
    selectedPermissionIds.forEach((id) => {
      if (!initialSelectedIds.has(id)) added += 1
    })
    initialSelectedIds.forEach((id) => {
      if (!selectedPermissionIds.has(id)) removed += 1
    })
    return { added, removed, totalChanged: added + removed }
  }, [selectedPermissionIds, initialSelectedIds])

  const moduleCheckboxRefs = useRef<Record<string, HTMLInputElement | null>>({})

  useEffect(() => {
    if (isReadOnly) return
    modules.forEach((moduleKey) => {
      const checkbox = moduleCheckboxRefs.current[moduleKey]
      if (checkbox) {
        checkbox.indeterminate = isModulePartiallySelected(moduleKey)
      }
    })
  }, [isReadOnly, modules, isModulePartiallySelected])

  useEffect(() => {
    if (!visible) {
      setSearch('')
      setConfirmingImpact(false)
    }
  }, [visible, setSearch])

  useEffect(() => {
    setConfirmingImpact(false)
  }, [selectedPermissionIds])

  const executeSave = async () => {
    const success = await save()
    if (!success) return
    toast.success('Đã cập nhật quyền cho vai trò thành công.')
    setConfirmingImpact(false)
    onSaved?.()
    onClose()
  }

  const handleSaveClick = async () => {
    if (isReadOnly) return
    const hasHighImpact =
      diffSummary.totalChanged >= 5 ||
      ((role?.userCount ?? 0) > 0 && diffSummary.totalChanged > 0)

    if (hasHighImpact && !confirmingImpact) {
      setConfirmingImpact(true)
      return
    }
    await executeSave()
  }

  if (!role) {
    return null
  }

  const roleName = getRoleDisplayName(role)
  const roleDesc = getRoleDescription(role)

  return (
    <CModal
      visible={visible}
      onClose={onClose}
      size="xl"
      alignment="center"
      backdrop="static"
    >
      <CModalHeader>
        <CModalTitle>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <span>
              {isReadOnly ? 'Chi tiết vai trò' : 'Thiết lập quyền cho vai trò'}
            </span>
            <CBadge
              color={systemRole ? 'primary' : 'success'}
              shape="rounded-pill"
              className="fw-medium"
            >
              {systemRole
                ? ROLE_MESSAGES.TYPE_SYSTEM
                : ROLE_MESSAGES.TYPE_CUSTOM}
            </CBadge>
          </div>
          <div className="small text-body-secondary mt-1 fw-normal">
            <strong>{roleName}</strong> — {roleDesc}
          </div>
        </CModalTitle>
      </CModalHeader>

      <CModalBody style={{ maxHeight: '72vh', overflowY: 'auto' }}>
        <ToastAlert message={error} />

        {/* Summary strip */}
        <div className="d-flex flex-wrap gap-3 align-items-center justify-content-between p-3 rounded bg-body-tertiary border mb-3">
          <div className="d-flex flex-wrap gap-4">
            <div>
              <div className="small text-body-secondary">Phạm vi quyền</div>
              <div className="fw-semibold">
                <span className="text-primary">{selectedCount}</span> /{' '}
                {allPermissionsCount} quyền hệ thống
              </div>
            </div>
            <div>
              <div className="small text-body-secondary">Nhóm chức năng</div>
              <div className="fw-semibold">{modules.length} nhóm</div>
            </div>
            <div>
              <div className="small text-body-secondary">Người dùng đang áp dụng</div>
              <div className="fw-semibold">{role.userCount ?? 0} tài khoản</div>
            </div>
          </div>

          {systemRole && (
            <div className="small text-primary d-flex align-items-center gap-1">
              <CIcon icon={cilLockLocked} size="sm" />
              <span>Vai trò hệ thống mặc định được bảo vệ, chỉ cho phép xem.</span>
            </div>
          )}
        </div>

        {/* Toolbar */}
        <div className="d-flex flex-column flex-md-row gap-2 mb-3">
          <div className="flex-grow-1 position-relative">
            <CIcon
              icon={cilSearch}
              className="position-absolute top-50 translate-middle-y ms-3 text-body-secondary"
            />
            <CFormInput
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm theo tên chức năng, mô tả hoặc nhóm chức năng..."
              className="ps-5"
            />
          </div>

          {!isReadOnly && (
            <div className="d-flex gap-2">
              <CButton
                color="primary"
                variant="outline"
                onClick={selectAll}
                disabled={loading || allPermissionsCount === 0}
              >
                Chọn tất cả
              </CButton>

              <CButton
                color="secondary"
                variant="outline"
                onClick={clearAll}
                disabled={loading || selectedCount === 0}
              >
                Bỏ chọn tất cả
              </CButton>
            </div>
          )}
        </div>

        {/* High-impact confirmation */}
        {!isReadOnly && confirmingImpact && (
          <CAlert color="warning" className="d-flex align-items-start gap-2 mb-3">
            <CIcon icon={cilWarning} className="mt-1 flex-shrink-0" />
            <div className="small">
              <strong>Xác nhận thay đổi quyền:</strong> Bạn đang thay đổi{' '}
              <strong>{diffSummary.totalChanged}</strong> quyền
              {diffSummary.added > 0 ? ` (+${diffSummary.added} thêm mới)` : ''}
              {diffSummary.removed > 0 ? ` (-${diffSummary.removed} thu hồi)` : ''}
              {(role.userCount ?? 0) > 0
                ? `, ảnh hưởng trực tiếp tới ${role.userCount} tài khoản đang sử dụng vai trò này`
                : ''}
              . Nhấn <strong>Xác nhận lưu</strong> để áp dụng.
            </div>
          </CAlert>
        )}

        {/* Loading */}
        {loading && (
          <div className="d-flex justify-content-center py-5">
            <CSpinner color="primary" />
          </div>
        )}

        {/* Empty */}
        {!loading && modules.length === 0 && (
          <div className="text-center py-5 text-body-secondary">
            {search
              ? 'Không tìm thấy quyền chức năng phù hợp.'
              : isReadOnly
                ? 'Vai trò này hiện chưa được cấp quyền chức năng nào.'
                : 'Chưa có danh mục quyền nào trong hệ thống.'}
          </div>
        )}

        {/* Permission groups */}
        {!loading &&
          modules.map((moduleKey) => {
            const modulePermissions = groupedPermissions[moduleKey]
            const moduleLabel = getModuleLabel(moduleKey)
            const moduleSelectedCount = modulePermissions.filter((p) =>
              selectedPermissionIds.has(p.id),
            ).length
            const fullySelected = isModuleFullySelected(moduleKey)

            return (
              <div key={moduleKey} className="border rounded mb-3 overflow-hidden">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 py-2 bg-body-tertiary border-bottom">
                  <div className="d-flex align-items-center gap-2">
                    {!isReadOnly && (
                      <input
                        ref={(element) => {
                          moduleCheckboxRefs.current[moduleKey] = element
                        }}
                        type="checkbox"
                        className="form-check-input mt-0"
                        checked={fullySelected}
                        onChange={() => toggleModule(moduleKey)}
                        aria-label={`Chọn toàn bộ nhóm ${moduleLabel}`}
                      />
                    )}

                    <span className="fw-semibold">{moduleLabel}</span>

                    <CBadge
                      color={moduleSelectedCount > 0 ? 'primary' : 'secondary'}
                      shape="rounded-pill"
                    >
                      {isReadOnly
                        ? `${modulePermissions.length} quyền`
                        : `${moduleSelectedCount}/${modulePermissions.length}`}
                    </CBadge>
                  </div>

                  {!isReadOnly && (
                    <button
                      type="button"
                      className="btn btn-link btn-sm text-decoration-none p-0"
                      onClick={() => toggleModule(moduleKey)}
                    >
                      {fullySelected ? 'Bỏ chọn nhóm' : 'Chọn cả nhóm'}
                    </button>
                  )}
                </div>

                <div className="p-2">
                  <div className="row g-2">
                    {modulePermissions.map((permission) => {
                      const checked = selectedPermissionIds.has(permission.id)

                      return (
                        <div key={permission.id} className="col-12 col-md-6">
                          <div
                            className={`d-flex align-items-start gap-2 p-2 rounded border h-100 ${
                              checked
                                ? 'border-primary border-opacity-50 bg-primary bg-opacity-10'
                                : 'border-light-subtle'
                            }`}
                            style={{ cursor: isReadOnly ? 'default' : 'pointer' }}
                            onClick={() => {
                              if (!isReadOnly) togglePermission(permission.id)
                            }}
                          >
                            <div className="pt-1">
                              {isReadOnly ? (
                                <CIcon icon={cilCheck} className="text-primary" />
                              ) : (
                                <CFormCheck
                                  checked={checked}
                                  onChange={() => togglePermission(permission.id)}
                                  onClick={(event) => event.stopPropagation()}
                                />
                              )}
                            </div>

                            <div className="flex-grow-1 min-w-0">
                              <div className="fw-semibold small text-body-emphasis">
                                {permission.vnLabel}
                              </div>
                              <div className="small text-body-secondary">
                                {permission.vnDescription}
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            )
          })}
      </CModalBody>

      <CModalFooter>
        <CButton
          color="secondary"
          variant="outline"
          onClick={onClose}
          disabled={saving}
        >
          <CIcon icon={cilX} className="me-1" />
          {isReadOnly ? 'Đóng' : 'Hủy'}
        </CButton>

        {!isReadOnly && (
          <CButton
            color={confirmingImpact ? 'warning' : 'primary'}
            onClick={() => void handleSaveClick()}
            disabled={loading || saving}
          >
            {saving ? (
              <>
                <CSpinner size="sm" className="me-2" />
                Đang lưu...
              </>
            ) : (
              <>
                <CIcon icon={cilCheck} className="me-1" />
                {confirmingImpact ? 'Xác nhận lưu' : 'Lưu thay đổi'}
              </>
            )}
          </CButton>
        )}
      </CModalFooter>
    </CModal>
  )
}

export default RolePermissionModal
