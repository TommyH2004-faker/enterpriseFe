import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { confirmToast } from '../../utils/confirmToast'
import { departmentService } from '../../services/departmentService'
import {
  CreateDepartmentRequest,
  DepartmentResponse,
  PaginationData,
  UpdateDepartmentRequest,
} from '../../types/Department'

const initialPagination: PaginationData = {
  pageNumber: 1,
  pageSize: 10,
  totalCount: 0,
  totalPages: 0,
  hasPreviousPage: false,
  hasNextPage: true,
}

export const useDepartments = () => {
  const [departments, setDepartments] = useState<DepartmentResponse[]>([])
  const [pagination, setPagination] = useState(initialPagination)
  const [loading, setLoading] = useState(false)
  const [searchName, setSearchName] = useState('')
  const [sortBy, setSortBy] = useState('Name')
  const [sortDescending, setSortDescending] = useState(false)
  const [sortOption, setSortOption] = useState('name-asc')

  const fetchDepartments = useCallback(
    async (
      pageNumber = 1,
      pageSize = pagination.pageSize,
      currentSortBy = sortBy,
      currentSortDescending = sortDescending,
    ) => {
      try {
        setLoading(true)
        const data = await departmentService.getAllDepartments(pageNumber, pageSize, {
          name: searchName || undefined,
          sortBy: currentSortBy,
          sortDescending: currentSortDescending,
        })
        setDepartments(data.items)
        setPagination({
          pageNumber: data.pageNumber,
          pageSize: data.pageSize,
          totalCount: data.totalCount,
          totalPages: data.totalPages,
          hasPreviousPage: data.hasPreviousPage,
          hasNextPage: data.hasNextPage,
        })
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Lỗi tải dữ liệu')
      } finally {
        setLoading(false)
      }
    },
    [pagination.pageSize, searchName, sortBy, sortDescending],
  )

  useEffect(() => {
    const timer = setTimeout(() => fetchDepartments(1, pagination.pageSize), searchName ? 300 : 0)
    return () => clearTimeout(timer)
  }, [searchName])

  const handleSortChange = (value: string) => {
    const options: Record<string, [string, boolean]> = {
      'name-asc': ['Name', false],
      'name-desc': ['Name', true],
      'code-asc': ['Code', false],
      'code-desc': ['Code', true],
      'date-new': ['CreatedAt', true],
      'date-old': ['CreatedAt', false],
    }
    const [nextSortBy, nextDescending] = options[value] || options['name-asc']
    setSortOption(value)
    setSortBy(nextSortBy)
    setSortDescending(nextDescending)
    fetchDepartments(1, pagination.pageSize, nextSortBy, nextDescending)
  }

  const saveDepartment = async (
    formData: CreateDepartmentRequest,
    editDept: DepartmentResponse | null,
  ) => {
    if (!formData.code.trim()) {
      toast.error('Mã phòng ban không được để trống')
      return false
    }
    if (!formData.name.trim()) {
      toast.error('Tên phòng ban không được để trống')
      return false
    }
    if (formData.isActive === null) {
      toast.error('Vui lòng chọn trạng thái phòng ban')
      return false
    }

    try {
      setLoading(true)
      if (editDept) {
        const trimmedManagerId = formData.managerUserId?.trim() || ''
        const request: UpdateDepartmentRequest = {
          code: formData.code.trim(),
          name: formData.name.trim(),
          description: formData.description,
          isActive: formData.isActive,
          managerUserId: trimmedManagerId ? trimmedManagerId : null,
          clearManager: !trimmedManagerId && Boolean(editDept.managerUserId),
        }
        await departmentService.updateDepartment(editDept.id, request)
        toast.success('Cập nhật phòng ban thành công')
      } else {
        const trimmedManagerId = formData.managerUserId?.trim() || ''
        const request: CreateDepartmentRequest = {
          code: formData.code.trim(),
          name: formData.name.trim(),
          description: formData.description,
          isActive: formData.isActive,
          managerUserId: trimmedManagerId ? trimmedManagerId : null,
        }
        await departmentService.createDepartment(request)
        toast.success('Tạo phòng ban thành công')
      }
      await fetchDepartments(pagination.pageNumber, pagination.pageSize)
      return true
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi lưu dữ liệu')
      return false
    } finally {
      setLoading(false)
    }
  }

  const deleteDepartment = async (id: string) => {
    const target = departments.find((d) => d.id === id)
    const deptName = target?.name || 'này'
    const memberCount = (target as any)?.memberCount ?? (target as any)?.employeeCount
    const countNote =
      typeof memberCount === 'number' && memberCount > 0
        ? ` Hiện đang có ${memberCount} nhân viên trong phòng ban này.`
        : ''
    const confirmed = await confirmToast({
      title: `Xóa phòng ban "${deptName}"?`,
      description: `Thao tác này sẽ xóa phòng ban khỏi danh sách hoạt động.${countNote}`,
      confirmText: 'Xóa phòng ban',
      cancelText: 'Hủy',
      variant: 'danger',
    })
    if (!confirmed) return

    try {
      setLoading(true)
      await departmentService.deleteDepartment(id)
      toast.success('Xóa phòng ban thành công')
      await fetchDepartments(pagination.pageNumber, pagination.pageSize)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || (err instanceof Error ? err.message : 'Lỗi xóa dữ liệu'))
    } finally {
      setLoading(false)
    }
  }

  const deleteSelected = async (selectedIds: Set<string>): Promise<boolean> => {
    if (!selectedIds.size) return false
    const confirmed = await confirmToast({
      title: `Xóa ${selectedIds.size} phòng ban đã chọn?`,
      description: 'Các phòng ban được chọn sẽ bị xóa nếu không còn ràng buộc dữ liệu.',
      confirmText: 'Xóa đã chọn',
      cancelText: 'Hủy',
      variant: 'danger',
    })
    if (!confirmed) return false

    try {
      setLoading(true)
      for (const id of selectedIds) {
        await departmentService.deleteDepartment(id)
      }
      toast.success(`Đã xóa ${selectedIds.size} phòng ban`)
      const remainingOnPage = departments.length - selectedIds.size
      const targetPage =
        remainingOnPage <= 0 && pagination.pageNumber > 1
          ? pagination.pageNumber - 1
          : pagination.pageNumber
      await fetchDepartments(targetPage, pagination.pageSize)
      return true
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Lỗi xóa dữ liệu')
      return false
    } finally {
      setLoading(false)
    }
  }

  return {
    departments,
    pagination,
    loading,
    searchName,
    sortOption,
    setSearchName,
    handleSortChange,
    fetchDepartments,
    saveDepartment,
    deleteDepartment,
    deleteSelected,
  }
}
