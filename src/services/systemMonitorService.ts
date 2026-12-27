import axiosClient from 'src/api/axiosClient'
import { ApiResponse } from 'src/api/authApi'

export interface OutboxIssueDto {
  id: string
  eventName: string
  status: string
  retryCount: number
  occurredAtVn: string
  nextRetryAtVn?: string | null
  error?: string | null
}

export interface SystemHealthSummaryDto {
  overallStatus: 'Healthy' | 'Degraded' | 'Unhealthy' | string
  checkedAtUtc: string
  checkedAtVn: string
  runtime: {
    environment: string
    appVersion: string
    dotNetVersion: string
    workingSetMb: number
    gcHeapMb: number
    uptimeSeconds: number
    startedAtVn: string
  }
  database: {
    healthy: boolean
    latencyMs: number
    sizeMb: number
  }
  realtime: {
    onlineUsersCount: number
  }
  outbox: {
    pending: number
    processing: number
    completed: number
    failed: number
    deadLetter: number
    total: number
    recentIssues: OutboxIssueDto[]
  }
  integrations: {
    openTelemetryEnabled: boolean
    emailSmtpConfigured: boolean
    cloudinaryConfigured: boolean
    geminiAiConfigured: boolean
    webPushEnabled: boolean
  }
}

export const systemMonitorService = {
  async getHealthSummary(): Promise<SystemHealthSummaryDto> {
    const response = await axiosClient.get<ApiResponse<SystemHealthSummaryDto>>(
      '/api/v1/system/health-summary',
    )
    if (!response.data?.data) {
      throw new Error('Không thể tải dữ liệu giám sát hệ thống.')
    }
    return response.data.data
  },
}
