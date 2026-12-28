import React, { useMemo, useState } from 'react'
import { CCard } from '@coreui/react'
import toast from 'react-hot-toast'
import AppPagination from 'src/components/common/AppPagination'
import ToastAlert from 'src/components/ToastAlert'
import { useClientPagination } from 'src/hooks/usePagination'
import { useUserFilters } from './hooks/useUserFilters'
import { useUserStatistics } from './hooks/useUserStatistics'
import { useUser } from './hooks/useUser'
import { useUserForm } from './hooks/useUserForm'
import UserPageHeader from './components/UserPageHeader'
import UserStatistics from './components/UserStatistics'
import UserTableHeader from './components/UserTableHeader'
import UserTable from './components/UserTable'
import UserFormModal from './components/UserFormModal'
import UserDeleteModal from './components/UserDeleteModal'

const UserPage = () => {
  const {
    users,
    loading,
    error,
    createUser,
    updateUserAccess,
    deleteUser,
    getUserPermissions,
    getAllRoles,
    getAllPermissions,
    getRolePermissions,
  } = useUser()

  const {
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    roleFilter,
    setRoleFilter,
    filteredUsers,
  } = useUserFilters(users)

  const pagination = useClientPagination(filteredUsers, 10)
  const stats = useUserStatistics(users)

  const roleFilterOptions = useMemo(() => {
    const map = new Map<string, { id: string; code: string; displayName: string }>()
    users.forEach((user) => {
      user.roles?.forEach((role) => {
        if (!map.has(role.code)) {
          map.set(role.code, {
            id: role.id,
            code: role.code,
            displayName: role.displayName,
          })
        }
      })
    })
    return Array.from(map.values())
  }, [users])

  const {
    showModal,
    editingUser,
    form,
    setForm,
    formError,
    openCreateModal,
    openEditModal,
    closeModal,
    toggleRole,
    loadingRoleIds,
    handleSubmit,
    roles,
    permissions,
    loadingAccess,
  } = useUserForm(
    createUser,
    updateUserAccess,
    getUserPermissions,
    getAllRoles,
    getAllPermissions,
    getRolePermissions,
  )

  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [selectedUser, setSelectedUser] = useState<any>(null)

  const openDeleteModal = (user: any) => {
    setSelectedUser(user)
    setShowDeleteModal(true)
  }

  const closeDeleteModal = () => {
    setSelectedUser(null)
    setShowDeleteModal(false)
  }

  const handleDelete = async () => {
    if (!selectedUser) return

    try {
      await deleteUser(selectedUser.id)
      closeDeleteModal()
      toast.success('Đã xóa mềm tài khoản người dùng thành công')
    } catch (err: any) {
      if (!err?._toastShown) {
        toast.error(
          err?.response?.data?.message ||
            err?.response?.data?.error?.description ||
            err?.response?.data?.title ||
            'Không thể xóa người dùng.',
        )
      }
    }
  }

  return (
    <div className="user-page">
      <UserPageHeader onAddClick={openCreateModal} />
      <ToastAlert message={error} />
      <UserStatistics stats={stats} />

      <CCard className="border-0 shadow-sm overflow-hidden">
        <UserTableHeader
          search={search}
          statusFilter={statusFilter}
          roleFilter={roleFilter}
          roleOptions={roleFilterOptions}
          onSearchChange={setSearch}
          onStatusFilterChange={setStatusFilter}
          onRoleFilterChange={setRoleFilter}
        />

        <UserTable
          users={pagination.pagedItems}
          loading={loading}
          onEdit={openEditModal}
          onDelete={openDeleteModal}
        />

        {!loading && (
          <AppPagination
            page={pagination.page}
            pageSize={pagination.pageSize}
            totalCount={pagination.totalCount}
            totalPages={pagination.totalPages}
            unitLabel="người dùng"
            loading={loading}
            onPageChange={pagination.setPage}
            onPageSizeChange={pagination.setPageSize}
          />
        )}
      </CCard>

      <UserFormModal
        visible={showModal}
        loading={loading || loadingAccess}
        editingUser={editingUser}
        form={form}
        roles={roles}
        permissions={permissions}
        loadingRoleIds={loadingRoleIds}
        formError={formError}
        onClose={closeModal}
        onSubmit={handleSubmit}
        onToggleRole={toggleRole}
        onFormChange={(updates) =>
          setForm((prev) => ({
            ...prev,
            ...updates,
          }))
        }
      />

      <UserDeleteModal
        visible={showDeleteModal}
        loading={loading}
        selectedUser={selectedUser}
        onClose={closeDeleteModal}
        onConfirm={handleDelete}
      />
    </div>
  )
}

export default UserPage
