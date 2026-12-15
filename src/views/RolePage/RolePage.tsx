import React, { useMemo, useState } from 'react'
import { CCard, CCardHeader } from '@coreui/react'
import { isSystemRole } from 'src/constants/rbacMetadata'
import type { Role } from 'src/types/role'
import { useRoleData } from './hooks/useRoleData'
import { useRoleForm } from './hooks/useRoleForm'
import { useRoleDelete } from './hooks/useRoleDelete'
import RolePageHeader from './components/RolePageHeader'
import RoleStatistics from './components/RoleStatistics'
import RoleTable from './components/RoleTable'
import RoleFormModal from './components/RoleFormModal'
import RoleDeleteModal from './components/RoleDeleteModal'
import RoleSearchBar from './components/RoleSearchBar'
import RolePermissionModal from './components/RolePermissionModal'
import AppPagination from 'src/components/common/AppPagination'
import ToastAlert from 'src/components/ToastAlert'

const RolePage: React.FC = () => {
  const [permissionModalState, setPermissionModalState] = useState<{
    role: Role | null
    mode: 'view' | 'edit'
  }>({ role: null, mode: 'view' })

  const {
    roles,
    loading,
    error,
    pagination,
    pageNumber,
    pageSize,
    search,
    sortBy,
    sortDescending,
    totalRoles,

    setPageNumber,
    setPageSize,
    handleSearchChange,
    handleSort,
    loadRoles,
  } = useRoleData()

  const {
    showModal: showFormModal,
    editingRole,
    form,
    loading: formLoading,
    error: formError,

    openCreateModal,
    openEditModal,
    closeModal,
    setForm,
    handleSubmit,
  } = useRoleForm(loadRoles)

  const {
    showModal: showDeleteModal,
    selectedRole,
    loading: deleteLoading,

    openModal: openDeleteModal,
    closeModal: closeDeleteModal,
    handleDelete,
  } = useRoleDelete(loadRoles, () => {
    if (roles.length === 1 && pageNumber > 1) {
      setPageNumber(pageNumber - 1)
    }
  })

  const { systemRolesCount, customRolesCount } = useMemo(() => {
    const sys = roles.filter((r) => isSystemRole(r)).length
    return {
      systemRolesCount: sys,
      customRolesCount: Math.max(0, roles.length - sys),
    }
  }, [roles])

  const handleViewDetail = (role: Role) => {
    setPermissionModalState({ role, mode: 'view' })
  }

  const handlePermissions = (role: Role) => {
    setPermissionModalState({
      role,
      mode: isSystemRole(role) ? 'view' : 'edit',
    })
  }

  const closePermissionModal = () => {
    setPermissionModalState({ role: null, mode: 'view' })
  }

  return (
    <div className="role-page">
      <RolePageHeader onAddClick={openCreateModal} />
      <ToastAlert message={error} />

      <RoleStatistics
        totalRoles={totalRoles}
        systemRolesCount={systemRolesCount}
        customRolesCount={customRolesCount}
      />

      <CCard className="border-0 shadow-sm">
        <CCardHeader className="bg-transparent py-3">
          <RoleSearchBar
            search={search}
            totalRoles={totalRoles}
            onSearchChange={handleSearchChange}
          />
        </CCardHeader>

        <RoleTable
          roles={roles}
          loading={loading}
          sortBy={sortBy}
          sortDescending={sortDescending}
          onSort={handleSort}
          onViewDetail={handleViewDetail}
          onEdit={openEditModal}
          onDelete={openDeleteModal}
          onPermissions={handlePermissions}
          onAddClick={openCreateModal}
        />

        {!loading && roles.length > 0 && (
          <AppPagination
            page={pageNumber}
            pageSize={pageSize}
            totalCount={totalRoles}
            totalPages={pagination?.totalPages ?? 1}
            unitLabel="vai trò"
            loading={loading}
            onPageChange={setPageNumber}
            onPageSizeChange={setPageSize}
          />
        )}
      </CCard>

      <RoleFormModal
        visible={showFormModal}
        loading={formLoading}
        editingRole={editingRole}
        form={form}
        error={formError}
        onClose={closeModal}
        onSubmit={handleSubmit}
        onFormChange={setForm}
      />

      <RoleDeleteModal
        visible={showDeleteModal}
        loading={deleteLoading}
        selectedRole={selectedRole}
        onClose={closeDeleteModal}
        onConfirm={async () => {
          await handleDelete()
        }}
      />

      <RolePermissionModal
        visible={permissionModalState.role !== null}
        role={permissionModalState.role}
        mode={permissionModalState.mode}
        onClose={closePermissionModal}
        onSaved={() => {
          void loadRoles()
        }}
      />
    </div>
  )
}

export default RolePage
