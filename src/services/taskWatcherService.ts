import { ApiResponse } from 'src/api/authApi'
import axiosClient from 'src/api/axiosClient'
import { TaskWatchersSummaryDto } from 'src/types/watcher'

const BASE_URL = '/api/v1'

export const taskWatcherService = {
  async getWatchers(taskId: string): Promise<TaskWatchersSummaryDto> {
    const response = await axiosClient.get<ApiResponse<TaskWatchersSummaryDto>>(
      `${BASE_URL}/tasks/${taskId}/watchers`,
    )
    return response.data.data
  },

  async toggleWatcher(taskId: string, targetUserId?: string): Promise<boolean> {
    const response = await axiosClient.post<ApiResponse<boolean>>(
      `${BASE_URL}/tasks/${taskId}/watchers/toggle`,
      { targetUserId },
    )
    return response.data.data
  },
}
