import axiosClient from '../api/axiosClient'

export interface TaskBreakdownDto {
  taskId: string
  checklistId?: string | null
  items: string[]
  appliedToChecklist: boolean
}

export interface TaskSummaryDto {
  taskId: string
  commentCount: number
  summary: string
  generatedAt: string
}

export interface ProjectRiskForecastDto {
  projectId: string
  projectName: string
  riskLevel: 'Thấp' | 'Trung bình' | 'Cao' | string
  riskScore: number
  totalTasks: number
  completedTasks: number
  overdueTasks: number
  blockedTasks: number
  progressPercentage: number
  remainingDays: number
  diagnosis: string
  recommendations: string[]
}

export interface AIDraftTaskCurrentStateDto {
  title?: string
  description?: string
  taskType?: number
  priority?: number
  columnId?: string | null
  startDate?: string | null
  dueDate?: string | null
  assigneeIds?: string[]
  labelIds?: string[]
  checklistItems?: string[]
}

export interface AIDraftTaskResponseDto {
  reply: string
  title: string
  description: string
  taskType: number
  priority: number
  columnId?: string | null
  startDate?: string | null
  dueDate?: string | null
  assigneeIds: string[]
  labelIds: string[]
  checklistItems: string[]
}

export const aiAssistantService = {
  async breakdownTask(
    taskId: string,
    autoApply = false,
    items?: string[],
  ): Promise<TaskBreakdownDto> {
    const res = await axiosClient.post<{ data: TaskBreakdownDto }>(
      `/api/v1/ai/tasks/${taskId}/breakdown`,
      { autoApply, ...(items && items.length > 0 ? { items } : {}) },
    )
    return res.data.data
  },

  async summarizeTask(taskId: string): Promise<TaskSummaryDto> {
    const res = await axiosClient.post<{ data: TaskSummaryDto }>(
      `/api/v1/ai/tasks/${taskId}/summarize`,
    )
    return res.data.data
  },

  async forecastProjectRisk(projectId: string): Promise<ProjectRiskForecastDto> {
    const res = await axiosClient.get<{ data: ProjectRiskForecastDto }>(
      `/api/v1/ai/projects/${projectId}/risk-forecast`,
    )
    return res.data.data
  },

  async draftProjectTask(
    projectId: string,
    payload: {
      prompt: string
      boardId?: string | null
      currentDraft?: AIDraftTaskCurrentStateDto | null
    },
  ): Promise<AIDraftTaskResponseDto> {
    const res = await axiosClient.post<{ data: AIDraftTaskResponseDto }>(
      `/api/v1/ai/projects/${projectId}/draft-task`,
      payload,
      { timeout: 60_000 },
    )
    return res.data.data
  },
}

export default aiAssistantService
