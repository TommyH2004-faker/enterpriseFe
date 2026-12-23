import { ApiResponse } from 'src/api/authApi'
import axiosClient from 'src/api/axiosClient'
import {
  CalendarAiSummaryResponseDto,
  CalendarQueryParams,
  CalendarRemindTargetScope,
  CalendarScopeMode,
  CalendarSummaryDto,
  CalendarTaskDto,
  CalendarTaskRemindResultDto,
  CalendarTasksResponseDto,
  CalendarWorkloadResponseDto,
} from 'src/types/calendar'

const BASE_URL = '/api/v1/calendar'

const FALLBACK_META = {
  role: 'Employee' as const,
  defaultView: 'week' as const,
  defaultScope: 'mine' as const,
  canCreate: false,
  canDragReschedule: false,
  canFilterByMember: false,
}

const cleanParams = (params: object) => {
  const cleaned: Record<string, unknown> = {}
  Object.entries(params as Record<string, unknown>).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      cleaned[key] = value
    }
  })
  return cleaned
}

export const calendarService = {
  async getCalendarTasks(
    params: CalendarQueryParams & { startDate: string; endDate: string },
  ): Promise<CalendarTasksResponseDto> {
    const response = await axiosClient.get<ApiResponse<CalendarTasksResponseDto | CalendarTaskDto[]>>(
      `${BASE_URL}/tasks`,
      { params: cleanParams(params) },
    )
    const payload = response.data.data
    if (Array.isArray(payload)) {
      return { meta: FALLBACK_META, items: payload }
    }
    return {
      meta: payload?.meta ?? FALLBACK_META,
      items: payload?.items ?? [],
    }
  },

  async getUnscheduledTasks(
    params: {
      scope?: CalendarScopeMode
      projectId?: string
      assigneeId?: string
      onlyMine?: boolean
      includeCreatedByMe?: boolean
    } = {},
  ): Promise<CalendarTasksResponseDto> {
    const response = await axiosClient.get<ApiResponse<CalendarTasksResponseDto>>(
      `${BASE_URL}/unscheduled`,
      { params: cleanParams(params) },
    )
    const payload = response.data.data
    return {
      meta: payload?.meta ?? FALLBACK_META,
      items: payload?.items ?? [],
    }
  },

  async getCalendarSummary(
    params: {
      scope?: string
      projectId?: string
      assigneeId?: string
      onlyMine?: boolean
      includeCreatedByMe?: boolean
    } = {},
  ): Promise<CalendarSummaryDto> {
    const response = await axiosClient.get<ApiResponse<CalendarSummaryDto>>(
      `${BASE_URL}/summary`,
      { params: cleanParams(params) },
    )
    return (
      response.data.data ?? {
        meta: FALLBACK_META,
        overdue: 0,
        today: 0,
        thisWeek: 0,
        unscheduled: 0,
        unassigned: null,
      }
    )
  },

  async getCalendarWorkload(params: {
    startDate: string
    endDate: string
    projectId?: string
    status?: string
    priority?: string
  }): Promise<CalendarWorkloadResponseDto> {
    const response = await axiosClient.get<ApiResponse<CalendarWorkloadResponseDto>>(
      `${BASE_URL}/workload`,
      { params: cleanParams(params) },
    )
    return (
      response.data.data ?? {
        meta: {
          ...FALLBACK_META,
          role: 'Admin',
          defaultView: 'month',
          defaultScope: 'all',
          canFilterByMember: true,
        },
        rows: [],
      }
    )
  },

  async getCalendarAiSummary(params: {
    startDate: string
    endDate: string
    scope?: string
    projectId?: string
    assigneeId?: string
    onlyMine?: boolean
    includeCreatedByMe?: boolean
  }): Promise<CalendarAiSummaryResponseDto> {
    const response = await axiosClient.get<ApiResponse<CalendarAiSummaryResponseDto>>(
      `${BASE_URL}/ai-summary`,
      { params: cleanParams(params) },
    )
    return response.data.data
  },

  async remindCalendarTask(
    taskId: string,
    payload: { targetScope: CalendarRemindTargetScope; customMessage?: string },
  ): Promise<CalendarTaskRemindResultDto> {
    const response = await axiosClient.post<ApiResponse<CalendarTaskRemindResultDto>>(
      `${BASE_URL}/tasks/${taskId}/remind`,
      payload,
    )
    return response.data.data
  },
}
