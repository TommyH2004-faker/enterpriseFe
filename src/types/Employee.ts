export interface CreateEmployeeRequest {
  employeeCode: string
  fullName: string
  email: string
  departmentId: string
  positionId: string
  joinedDate: string | null
  pendingUserId?: string | null
}

export interface UpdateEmployeeRequest extends CreateEmployeeRequest {
  isActive: boolean
}

export interface EmployeeActionResponse {
  message?: string
  data?: unknown
}

export interface EmployeeResponse {
  id: string
  userId: string
  employeeCode: string
  fullName: string
  email: string
  departmentId: string
  departmentName: string
  positionId: string
  positionCode?: string
  positionName: string
  positionLevelName: string
  joinedDate: string
  isActive: boolean
  createdDate: string
}

export interface PositionResponse {
  id: string
  code: string
  name: string
  description: string
  departmentId?: string | null
  departmentName?: string | null
  level: number
  levelName: string
  isActive: boolean
  employeeCount: number
  createdDate: string
}

export interface CreateEmployeeResponse {
  employeeId: string
  userId: string
  employeeCode: string
  username: string
  linkedExistingAccount?: boolean
}

export interface PendingAccountResponse {
  userId: string
  username: string
  email: string
  fullName: string
  isEmailVerified: boolean
  status: string
  createdAt: string
  requestedDepartmentId?: string | null
  requestedDepartmentName?: string | null
}

export interface EmployeeApiResponse<T> {
  isSuccess?: boolean
  message?: string
  data: T
}

export interface EmployeeFilters {
  search?: string
  departmentId?: string
  positionId?: string
  includeInactive?: boolean
}

export interface PagedEmployeeFilters extends EmployeeFilters {
  pageNumber?: number
  pageSize?: number
}

export interface PagedListResponse<T> {
  items: T[]
  pageNumber: number
  pageSize: number
  totalCount: number
  totalPages: number
  hasPreviousPage?: boolean
  hasNextPage?: boolean
}

export interface BulkImportErrorDto {
  rowNumber: number
  identifier: string
  reason: string
}

export interface BulkImportResultDto {
  totalRows: number
  successCount: number
  failedCount: number
  errors: BulkImportErrorDto[]
}

