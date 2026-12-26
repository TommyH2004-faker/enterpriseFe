import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { authStorage } from '../../services/authStorage'
import { departmentService } from '../../services/departmentService'
import { employeeService } from '../../services/employeeService'
import { DepartmentResponse } from '../../types/Department'
import {
  CreateEmployeeRequest,
  CreateEmployeeResponse,
  EmployeeResponse,
  PendingAccountResponse,
  PositionResponse,
  UpdateEmployeeRequest,
} from '../../types/Employee'
import {
  FieldErrors,
  parseApiFieldErrors,
  validateEmployeeForm,
} from '../../utils/employeeFormErrors'

export const emptyEmployeeForm: CreateEmployeeRequest = {
  employeeCode: '',
  fullName: '',
  email: '',
  departmentId: '',
  positionId: '',
  joinedDate: null,
  pendingUserId: null,
}

export const emptyEmployeeUpdateForm: UpdateEmployeeRequest = {
  ...emptyEmployeeForm,
  isActive: true,
}

const getErrorMessage = (error: unknown) => {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as {
      response?: {
        data?: {
          message?: string
          title?: string
          errorCode?: string
          errors?: Record<string, string[]>
        }
      }
    }).response
    const data = response?.data
    if (data?.message) return data.message
    if (data?.title) return data.title
    if (data?.errors && !Array.isArray(data.errors)) {
      return Object.values(data.errors).flat().join(', ')
    }
    if (data?.errorCode) return data.errorCode
  }
  return error instanceof Error ? error.message : 'Không thể thực hiện thao tác'
}

export const useEmployees = () => {
  const isAdmin = authStorage.isAdmin()
  const canCreate = isAdmin || authStorage.hasPermission('EMPLOYEE.CREATE')
  const canUpdate = isAdmin || authStorage.hasPermission('EMPLOYEE.UPDATE')
  const canDelete = isAdmin || authStorage.hasPermission('EMPLOYEE.DELETE')
  const canManageEmployees = canCreate || canUpdate || canDelete
  const canViewPositionTab =
    isAdmin || authStorage.hasAnyPermission(['POSITION.CREATE', 'POSITION.UPDATE', 'POSITION.DELETE'])
  const canLoadPositions = canViewPositionTab || canManageEmployees || authStorage.hasPermission('POSITION.VIEW')

  const [departments, setDepartments] = useState<DepartmentResponse[]>([])
  const [positions, setPositions] = useState<PositionResponse[]>([])
  const [employees, setEmployees] = useState<EmployeeResponse[]>([])
  const [myDepartmentName, setMyDepartmentName] = useState<string>('')
  const [derivedPositions, setDerivedPositions] = useState<PositionResponse[]>([])
  const [pendingAccounts, setPendingAccounts] = useState<PendingAccountResponse[]>([])
  const [pendingAccountsLoading, setPendingAccountsLoading] = useState(false)
  const [departmentsLoading, setDepartmentsLoading] = useState(false)
  const [positionsLoading, setPositionsLoading] = useState(false)
  const [positionsError, setPositionsError] = useState('')
  const [employeesLoading, setEmployeesLoading] = useState(true)
  const hasLoadedEmployeesOnceRef = useRef(false)
  const [loading, setLoading] = useState(false)
  const [search, setSearchState] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [departmentId, setDepartmentIdState] = useState('')
  const [positionId, setPositionIdState] = useState('')
  const [includeInactive, setIncludeInactiveState] = useState(false)
  const [pageNumber, setPageNumber] = useState(1)
  const [pageSize, setPageSizeState] = useState(10)
  const [totalCount, setTotalCount] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  // ---- Lỗi theo từng ô của form ----
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [generalError, setGeneralError] = useState('')

  const clearFieldError = useCallback((field: keyof CreateEmployeeRequest) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev
      const { [field]: _removed, ...rest } = prev
      return rest
    })
    setGeneralError('')
  }, [])

  const resetFormErrors = useCallback(() => {
    setFieldErrors({})
    setGeneralError('')
  }, [])

  const validateField = useCallback(
    (
      form: CreateEmployeeRequest,
      field: keyof CreateEmployeeRequest,
      opts: { isEditing: boolean; isOnboardingPending: boolean },
    ) => {
      const all = validateEmployeeForm(form, opts)
      setFieldErrors((prev) => {
        const next = { ...prev }
        if (all[field]) {
          next[field] = all[field]
        } else {
          delete next[field]
        }
        return next
      })
    },
    [],
  )

  const handleSubmitError = (error: any) => {
    const { fieldErrors: serverErrors, generalMessage } = parseApiFieldErrors(error)
    setFieldErrors(serverErrors)
    const hasFieldErrors = Object.keys(serverErrors).length > 0
    // Lỗi 5xx/mạng đã có toast từ axios interceptor -> không hiện thêm
    if (!hasFieldErrors && !error?._toastShown) {
      setGeneralError(generalMessage || getErrorMessage(error))
    } else {
      setGeneralError('')
    }
  }

  const setSearch = useCallback((val: string) => {
    setSearchState(val)
    setPageNumber(1)
  }, [])

  const setDepartmentId = useCallback((val: string) => {
    setDepartmentIdState(val)
    setPageNumber(1)
  }, [])

  const setPositionId = useCallback((val: string) => {
    setPositionIdState(val)
    setPageNumber(1)
  }, [])

  const setIncludeInactive = useCallback((val: boolean) => {
    setIncludeInactiveState(val)
    setPageNumber(1)
  }, [])

  const setPageSize = useCallback((size: number) => {
    setPageSizeState(size)
    setPageNumber(1)
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim())
    }, 300)
    return () => window.clearTimeout(timer)
  }, [search])

  const loadEmployees = useCallback(async () => {
    try {
      if (!hasLoadedEmployeesOnceRef.current) {
        setEmployeesLoading(true)
      }
      const data = await employeeService.getPagedEmployees({
        pageNumber,
        pageSize,
        search: debouncedSearch || undefined,
        departmentId: canManageEmployees ? departmentId || undefined : undefined,
        positionId: positionId || undefined,
        includeInactive: canManageEmployees ? includeInactive : false,
      })
      const loadedItems = data.items ?? []
      setEmployees(loadedItems)
      setTotalCount(data.totalCount ?? 0)
      setTotalPages(Math.max(1, data.totalPages ?? 1))
      hasLoadedEmployeesOnceRef.current = true

      if (!canManageEmployees && loadedItems.length > 0 && loadedItems[0].departmentName) {
        setMyDepartmentName(loadedItems[0].departmentName)
      }

      if (!canLoadPositions && loadedItems.length > 0) {
        setDerivedPositions((prev) => {
          const map = new Map<string, PositionResponse>()
          prev.forEach((p) => map.set(p.id, p))
          loadedItems.forEach((emp) => {
            if (emp.positionId && emp.positionName && !map.has(emp.positionId)) {
              map.set(emp.positionId, {
                id: emp.positionId,
                code: emp.positionCode || '',
                name: emp.positionName,
                description: '',
                level: 0,
                levelName: '',
                isActive: true,
                employeeCount: 1,
                createdDate: '',
              })
            }
          })
          return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'vi'))
        })
      }
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setEmployeesLoading(false)
    }
  }, [
    canManageEmployees,
    canLoadPositions,
    departmentId,
    includeInactive,
    pageNumber,
    pageSize,
    positionId,
    debouncedSearch,
  ])

  const loadDepartments = useCallback(async () => {
    if (!canManageEmployees) return
    try {
      setDepartmentsLoading(true)
      const response = await departmentService.getAllDepartments(
        1,
        100,
        {
          sortBy: 'Name',
          sortDescending: false,
        },
        { skipAuthRedirect403: true },
      )
      setDepartments(response.items.filter((department) => department.isActive))
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setDepartmentsLoading(false)
    }
  }, [canManageEmployees])

  const loadPositions = useCallback(async () => {
    if (!canLoadPositions) return
    try {
      setPositionsLoading(true)
      setPositionsError('')
      setPositions(await employeeService.getPositions({ skipAuthRedirect403: true }))
    } catch (error) {
      const message = getErrorMessage(error)
      setPositionsError(message)
      if (canManageEmployees) {
        toast.error(`Không tải được danh sách chức vụ: ${message}`)
      }
    } finally {
      setPositionsLoading(false)
    }
  }, [canLoadPositions, canManageEmployees])

  const loadPendingAccounts = useCallback(async () => {
    if (!canCreate) return
    try {
      setPendingAccountsLoading(true)
      const data = await employeeService.getPendingAccounts({ skipAuthRedirect403: true })
      setPendingAccounts(data)
    } catch {
      // Không chặn giao diện nếu không tải được danh sách chờ duyệt
    } finally {
      setPendingAccountsLoading(false)
    }
  }, [canCreate])

  useEffect(() => {
    void loadEmployees()
  }, [loadEmployees])

  useEffect(() => {
    void Promise.all([loadDepartments(), loadPositions(), loadPendingAccounts()])
  }, [loadDepartments, loadPositions, loadPendingAccounts])

  const effectivePositions = useMemo(
    () => (canLoadPositions ? positions : derivedPositions),
    [canLoadPositions, derivedPositions, positions],
  )

  const createEmployee = async (
    formData: CreateEmployeeRequest,
  ): Promise<CreateEmployeeResponse | null> => {
    const clientErrors = validateEmployeeForm(formData, {
      isEditing: false,
      isOnboardingPending: Boolean(formData.pendingUserId),
    })
    setFieldErrors(clientErrors)
    setGeneralError('')
    if (Object.keys(clientErrors).length) return null

    try {
      setLoading(true)
      const response = await employeeService.createEmployee({
        employeeCode: formData.employeeCode.trim(),
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        departmentId: formData.departmentId,
        positionId: formData.positionId,
        joinedDate: formData.joinedDate || null,
        pendingUserId: formData.pendingUserId || null,
      })
      if (response.data?.linkedExistingAccount) {
        toast.success(
          'Đã duyệt và liên kết tài khoản có sẵn vào phòng ban & chức vụ thành công!',
        )
      } else {
        toast.success(
          response.message ||
            'Tạo nhân viên thành công. Tài khoản và mật khẩu sẽ được gửi qua email.',
        )
      }
      await Promise.all([loadEmployees(), loadPendingAccounts(), loadDepartments()])
      return response.data
    } catch (error: any) {
      handleSubmitError(error)
      if (error?.response?.status === 409) {
        void Promise.all([loadEmployees(), loadPendingAccounts()])
      }
      return null
    } finally {
      setLoading(false)
    }
  }

  const updateEmployee = async (
    id: string,
    formData: UpdateEmployeeRequest,
  ): Promise<boolean> => {
    const clientErrors = validateEmployeeForm(formData, {
      isEditing: true,
      isOnboardingPending: false,
    })
    setFieldErrors(clientErrors)
    setGeneralError('')
    if (Object.keys(clientErrors).length) return false

    try {
      setLoading(true)
      const response = await employeeService.updateEmployee(id, {
        employeeCode: formData.employeeCode.trim(),
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        departmentId: formData.departmentId,
        positionId: formData.positionId,
        joinedDate: formData.joinedDate || null,
        isActive: formData.isActive,
      })
      toast.success(response.message || 'Cập nhật nhân viên & đồng bộ phòng ban thành công')
      await Promise.all([loadEmployees(), loadDepartments()])
      return true
    } catch (error) {
      handleSubmitError(error)
      return false
    } finally {
      setLoading(false)
    }
  }

  const deleteEmployee = async (id: string): Promise<boolean> => {
    try {
      setLoading(true)
      const response = await employeeService.deleteEmployee(id)
      toast.success(response.message || 'Đã xóa nhân viên và tài khoản liên kết thành công')
      if (employees.length === 1 && pageNumber > 1) {
        setPageNumber((prev) => Math.max(1, prev - 1))
      } else {
        await loadEmployees()
      }
      await loadPendingAccounts()
      return true
    } catch (error) {
      toast.error(getErrorMessage(error))
      return false
    } finally {
      setLoading(false)
    }
  }

  return {
    canCreate,
    canUpdate,
    canDelete,
    canManageEmployees,
    canViewPositionTab,
    myDepartmentName,
    departments,
    positions: effectivePositions,
    employees,
    pendingAccounts,
    pendingAccountsLoading,
    departmentsLoading,
    positionsLoading,
    positionsError,
    employeesLoading,
    loading,
    search,
    departmentId,
    positionId,
    includeInactive,
    pageNumber,
    pageSize,
    totalCount,
    totalPages,
    fieldErrors,
    generalError,
    clearFieldError,
    resetFormErrors,
    validateField,
    setPageNumber,
    setPageSize,
    loadEmployees,
    loadPendingAccounts,
    setSearch,
    setDepartmentId,
    setPositionId,
    setIncludeInactive,
    createEmployee,
    updateEmployee,
    deleteEmployee,
  }
}