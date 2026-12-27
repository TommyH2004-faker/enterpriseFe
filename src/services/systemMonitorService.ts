import axiosClient from 'src/api/axiosClient'
import { ApiResponse } from 'src/api/authApi'

export interface OutboxIssueDto {
  id: string
  eventName: string
  displayName?: string
  status: string
  statusLabel?: string
  retryCount: number
  occurredAtVn: string
  nextRetryAtVn?: string | null
  error?: string | null
}

export interface AppErrorEntryDto {
  timestampVn: string
  traceId: string
  message: string
}

export interface SystemHealthSummaryDto {
  overallStatus: 'Healthy' | 'Degraded' | 'Unhealthy' | string
  statusTitle?: string
  statusSummary?: string
  alerts?: string[]
  checkedAtUtc: string
  checkedAtVn: string
  runtime: {
    environment: string
    appVersion: string
    dotNetVersion: string
    processorCount?: number
    workingSetMb: number
    gcHeapMb: number
    totalMemoryMb?: number
    memoryUsagePercent?: number
    uptimeSeconds: number
    startedAtVn: string
  }
  disk?: {
    totalGb: number
    usedGb: number
    freeGb: number
    usagePercent: number
  }
  database: {
    healthy: boolean
    latencyMs: number
    latencyLevel?: 'fast' | 'normal' | 'slow' | 'error' | string
    latencyLabel?: string
    sizeMb: number
    activeConnections?: number
    maxConnections?: number
  }
  realtime: {
    onlineUsersCount: number
    activeSessionsCount?: number
  }
  backup?: {
    hasBackupLog: boolean
    lastStatus: 'Success' | 'Failed' | 'Unknown' | string
    lastStatusLabel: string
    lastRunAtVn?: string | null
    lastFileSize?: string | null
    cloudStatus?: string | null
    summaryLine?: string | null
  }
  logs?: {
    errorCountToday: number
    warningCountToday: number
    recentErrors: AppErrorEntryDto[]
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
