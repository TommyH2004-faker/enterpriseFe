import { ApiResponse } from 'src/api/authApi'
import axiosClient from 'src/api/axiosClient'
import { RecycleBinPagedResponseDto, RecycleBinSummaryDto } from 'src/types/recycleBin'

const BASE_URL = '/api/v1/recycle-bin'

export const recycleBinService = {
  async getRecycleBinItems(): Promise<RecycleBinSummaryDto> {
    const response = await axiosClient.get<ApiResponse<RecycleBinSummaryDto>>(`${BASE_URL}`)
    return response.data.data
  },

  async getPagedRecycleBin(params: {
    tab: 'projects' | 'tasks'
    pageNumber?: number
    pageSize?: number
    search?: string
  }): Promise<RecycleBinPagedResponseDto> {
    const response = await axiosClient.get<ApiResponse<RecycleBinPagedResponseDto>>(
      `${BASE_URL}/paged`,
      {
        params: {
          tab: params.tab,
          pageNumber: params.pageNumber ?? 1,
          pageSize: params.pageSize ?? 10,
          search: params.search?.trim() || undefined,
        },
      },
    )
    return response.data.data
  },

  async restoreProject(projectId: string): Promise<void> {
    await axiosClient.post(`${BASE_URL}/projects/${projectId}/restore`)
  },

  async restoreTask(taskId: string): Promise<void> {
    await axiosClient.post(`${BASE_URL}/tasks/${taskId}/restore`)
  },

  async hardDeleteProject(projectId: string): Promise<void> {
    await axiosClient.delete(`${BASE_URL}/projects/${projectId}`)
  },

  async hardDeleteTask(taskId: string): Promise<void> {
    await axiosClient.delete(`${BASE_URL}/tasks/${taskId}`)
  },
}
