import { ApiResponse } from 'src/api/authApi'
import axiosClient from 'src/api/axiosClient'
import { AddDependencyRequest, TaskDependenciesSummaryDto } from 'src/types/dependency'

const BASE_URL = '/api/v1'

export const taskDependencyService = {
  async getDependencies(taskId: string): Promise<TaskDependenciesSummaryDto> {
    const response = await axiosClient.get<ApiResponse<TaskDependenciesSummaryDto>>(
      `${BASE_URL}/tasks/${taskId}/dependencies`,
    )
    return response.data.data
  },

  async addDependency(payload: AddDependencyRequest): Promise<{ id: string; warnings: string[] }> {
    const response = await axiosClient.post<any>(
      `${BASE_URL}/tasks/dependencies`,
      payload,
    )
    const data = response.data?.data
    const id = typeof data === 'string' ? data : (data?.id ?? '')
    const warnings: string[] = Array.isArray(response.data?.warnings)
      ? response.data.warnings
      : Array.isArray(data?.warnings)
        ? data.warnings
        : []
    return { id, warnings }
  },

  async removeDependency(dependencyId: string): Promise<void> {
    await axiosClient.delete(`${BASE_URL}/tasks/dependencies/${dependencyId}`)
  },
}
