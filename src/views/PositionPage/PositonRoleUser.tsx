import React, { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { CCard } from '@coreui/react'
import toast from 'react-hot-toast'
import AppPagination from 'src/components/common/AppPagination'
import ToastAlert from 'src/components/ToastAlert'
import { useClientPagination } from 'src/hooks/usePagination'
import { authStorage } from 'src/services/authStorage'
import { departmentService } from 'src/services/departmentService'
import { DepartmentResponse } from 'src/types/Department'
import { saveLastErrorContext, type ErrorContextPayload } from 'src/utils/errorContext'
import { usePositionFilters } from './hooks/usePositionFilters'
import { usePositionForm } from './hooks/usePositionForm'
import { usePositionStatistics } from './hooks/usePositionStatistics'
import { usePosition } from './hooks/usePosition'
import PositionPageHeader from './components/PositionPageHeader'
import PositionStatistics from './components/PositionStatistics'
import PositionTableHeader from './components/PositionTableHeader'
import PositionTable from './components/PositionTable'
import PositionFormModal from './components/PositionFormModal'
import PositionDeleteModal from './components/PositionDeleteModal'

const PositionRoleUserInner = () => {
  const {
    positions,
    loading,
    error,
    createPosition,
    updatePosition,
    deletePosition,
  } = usePosition()

  const {
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    filteredPositions,
  } = usePositionFilters(positions)

  const pagination = useClientPagination(filteredPositions, 10)
  const stats = usePositionStatistics(positions)

  const {
    showModal,
    editingPosition,
    form,
    setForm,
    formError,
    openCreateModal,
    openEditModal,
    closeModal,
    handleSubmit,
  } = usePositionForm(
    () => {},
    createPosition as any,
    updatePosition as any,
  )

  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [selectedPosition, setSelectedPosition] = useState<any>(null)
  const [departments, setDepartments] = useState<DepartmentResponse[]>([])

  useEffect(() => {
    departmentService
      .getAllDepartments(1, 200, { sortBy: 'Name', sortDescending: false }, { skipAuthRedirect403: true })
      .then((res) => setDepartments(res.items ?? []))
      .catch(() => setDepartments([]))
  }, [])

  const openDeleteModal = (position: any) => {
    setSelectedPosition(position)
    setShowDeleteModal(true)
  }

  const closeDeleteModal = () => {
    setSelectedPosition(null)
    setShowDeleteModal(false)
  }

  const handleDelete = async () => {
    if (!selectedPosition) {
      return
    }

    try {
      await deletePosition(selectedPosition.id)
      closeDeleteModal()
    } catch (err: any) {
      const msg =
        err?.response?.data?.errors?.[0]?.description ||
        err?.response?.data?.message ||
        err?.message ||
        'Không thể xóa chức vụ. Vui lòng thử lại.'
      toast.error(msg)
    }
  }

  return (
    <div className="role-user-page">
      <PositionPageHeader onAddClick={openCreateModal} />
      <ToastAlert message={error} />
      <PositionStatistics stats={stats} />

      <CCard className="border-0 shadow-sm overflow-hidden">
        <PositionTableHeader
          search={search}
          statusFilter={statusFilter}
          onSearchChange={setSearch}
          onStatusFilterChange={setStatusFilter}
        />

        <PositionTable
          positions={pagination.pagedItems}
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
            unitLabel="chức vụ"
            loading={loading}
            onPageChange={pagination.setPage}
            onPageSizeChange={pagination.setPageSize}
          />
        )}
      </CCard>

      <PositionFormModal
        visible={showModal}
        loading={loading}
        editingPosition={editingPosition}
        departments={departments}
        form={form}
        formError={formError}
        onClose={closeModal}
        onSubmit={handleSubmit}
        onFormChange={(updates) => setForm({ ...form, ...updates })}
      />

      <PositionDeleteModal
        visible={showDeleteModal}
        loading={loading}
        selectedPosition={selectedPosition}
        onClose={closeDeleteModal}
        onConfirm={handleDelete}
      />
    </div>
  )
}

const PositionRoleUser: React.FC = () => {
  const location = useLocation()
  const canAccess = authStorage.isAdmin() || authStorage.hasPermission('POSITION.VIEW')
  if (!canAccess) {
    const payload: ErrorContextPayload = {
      status: 403,
      code: 'Auth.Forbidden',
      title: 'Bạn không có quyền truy cập trang này',
      message: 'Tài khoản của bạn không có quyền truy cập trang này.',
      detail: 'Vui lòng liên hệ quản trị viên nếu bạn cần được hỗ trợ.',
      path: `${location.pathname}${location.search}`,
      timestamp: Date.now(),
    }
    saveLastErrorContext(payload)
    return <Navigate to="/403" replace state={payload} />
  }
  return <PositionRoleUserInner />
}

export default PositionRoleUser
