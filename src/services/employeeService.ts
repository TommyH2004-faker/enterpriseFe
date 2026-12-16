import axiosClient from '../api/axiosClient'
import {
  CreateEmployeeRequest,
  CreateEmployeeResponse,
  EmployeeActionResponse,
  EmployeeFilters,
  EmployeeApiResponse,
  EmployeeResponse,
  PagedEmployeeFilters,
  PagedListResponse,
  PendingAccountResponse,
  PositionResponse,
  UpdateEmployeeRequest,
  BulkImportResultDto,
} from '../types/Employee'

class EmployeeService {
  async getEmployees(
    filters?: EmployeeFilters,
    options?: { skipAuthRedirect403?: boolean },
  ): Promise<EmployeeResponse[]> {
    const response = await axiosClient.get<
      EmployeeApiResponse<EmployeeResponse[]>
    >('/api/v1/employees', {
      params: filters,
      ...(options?.skipAuthRedirect403 ? { skipAuthRedirect403: true } : {}),
    } as any)
    return response.data.data
  }

  async getPagedEmployees(
    filters?: PagedEmployeeFilters,
    options?: { skipAuthRedirect403?: boolean },
  ): Promise<PagedListResponse<EmployeeResponse>> {
    const response = await axiosClient.get<
      EmployeeApiResponse<PagedListResponse<EmployeeResponse>>
    >('/api/v1/employees/paged', {
      params: {
        pageNumber: filters?.pageNumber ?? 1,
        pageSize: filters?.pageSize ?? 10,
        search: filters?.search || undefined,
        departmentId: filters?.departmentId || undefined,
        positionId: filters?.positionId || undefined,
        includeInactive: filters?.includeInactive ?? false,
      },
      ...(options?.skipAuthRedirect403 ? { skipAuthRedirect403: true } : {}),
    } as any)
    return response.data.data
  }

  async getPagedPositions(
    params?: {
      pageNumber?: number
      pageSize?: number
      search?: string
      isActive?: boolean
      includeInactive?: boolean
    },
    options?: { skipAuthRedirect403?: boolean },
  ): Promise<PagedListResponse<PositionResponse>> {
    const response = await axiosClient.get<
      EmployeeApiResponse<PagedListResponse<PositionResponse>>
    >('/api/v1/positions/paged', {
      params: {
        pageNumber: params?.pageNumber ?? 1,
        pageSize: params?.pageSize ?? 10,
        search: params?.search || undefined,
        isActive: params?.isActive,
        includeInactive: params?.includeInactive ?? true,
      },
      ...(options?.skipAuthRedirect403 ? { skipAuthRedirect403: true } : {}),
    } as any)
    return response.data.data
  }

  async getPendingAccounts(options?: { skipAuthRedirect403?: boolean }): Promise<PendingAccountResponse[]> {
    const response = await axiosClient.get<
      EmployeeApiResponse<PendingAccountResponse[]>
    >('/api/v1/employees/pending-accounts', {
      ...(options?.skipAuthRedirect403 ? { skipAuthRedirect403: true } : {}),
    } as any)
    return response.data.data ?? []
  }

  async getNextEmployeeCode(): Promise<string> {
    const response = await axiosClient.get<EmployeeApiResponse<string>>(
      '/api/v1/employees/next-code',
    )
    return response.data.data ?? ''
  }

  async getPositions(options?: { skipAuthRedirect403?: boolean }): Promise<PositionResponse[]> {
    const response = await axiosClient.get<
      EmployeeApiResponse<PositionResponse[]>
    >('/api/v1/positions', {
      params: { includeInactive: false },
      ...(options?.skipAuthRedirect403 ? { skipAuthRedirect403: true } : {}),
    } as any)
    return response.data.data
  }

  async createEmployee(
    request: CreateEmployeeRequest,
  ): Promise<{ data: CreateEmployeeResponse; message?: string }> {
    const response = await axiosClient.post<
      EmployeeApiResponse<CreateEmployeeResponse>
    >('/api/v1/employees', request)
    // log ra loi 
    console.log('createEmployee response:', response.data)
    return response.data
  }

  async updateEmployee(
    id: string,
    request: UpdateEmployeeRequest,
  ): Promise<EmployeeActionResponse> {
    const url = `/api/v1/employees/${id}`
    console.log('updateEmployee request:', {
      url,
      employeeId: id,
      payload: JSON.stringify(request, null, 2),
    })

    try {
      const response = await axiosClient.put<EmployeeActionResponse>(
        url,
        request,
      )
      return response.data
    } catch (error: any) {
      console.error('updateEmployee error response:', {
        status: error.response?.status,
        data: JSON.stringify(error.response?.data, null, 2),
      })
      throw error
    }
  }

  async deleteEmployee(id: string): Promise<EmployeeActionResponse> {
    const response = await axiosClient.delete<EmployeeActionResponse>(
      `/api/v1/employees/${id}`,
    )
    return response.data
  }

  async bulkImport(file: File): Promise<BulkImportResultDto> {
    const formData = new FormData()
    formData.append('file', file)
    const response = await axiosClient.post<EmployeeApiResponse<BulkImportResultDto>>(
      '/api/v1/employees/import',
      formData,
    )
    return response.data.data
  }

  async downloadImportTemplate(): Promise<Blob> {
    const response = await axiosClient.get('/api/v1/employees/import/template', {
      responseType: 'blob',
    })
    return response.data
  }
}

export const employeeService = new EmployeeService()
