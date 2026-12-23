export type CalendarTaskPriority = 'High' | 'Medium' | 'Low'

export type CalendarTaskStatus = 'Todo' | 'InProgress' | 'Review' | 'Done'

export type CalendarSpanType = 'single' | 'start' | 'middle' | 'end'

export type CalendarRole = 'Employee' | 'Admin'

export type CalendarViewMode = 'week' | 'month' | 'agenda' | 'workload'

export type CalendarScopeMode = 'mine' | 'project' | 'all'

export type CalendarRelationFilter = 'assignedToMe' | 'delegatedByMe' | 'colleague' | null

export type CalendarRemindTargetScope = 'project' | 'task' | 'assignees'

export interface CalendarMetaDto {
  role: CalendarRole
  defaultView: 'week' | 'month'
  defaultScope: CalendarScopeMode
  canCreate: boolean
  canDragReschedule: boolean
  canFilterByMember: boolean
}

export interface CalendarAssigneeDto {
  id: string
  name: string
  avatar?: string | null
}

export interface CalendarTaskDto {
  id: string
  title: string
  description?: string
  projectId: string
  projectName: string
  boardId?: string
  columnId?: string
  startDate?: string | null
  dueDate?: string | null
  status: CalendarTaskStatus
  priority: CalendarTaskPriority
  isOverdue: boolean
  progress: number
  createdAt?: string
  assignees: CalendarAssigneeDto[]
  spanType: CalendarSpanType
  canEdit: boolean
  canRemind: boolean
  version?: number
  isAssignedToMe?: boolean
  isCreatedByMe?: boolean
  isDelegatedByMe?: boolean
}

export interface CalendarTasksResponseDto {
  meta: CalendarMetaDto
  items: CalendarTaskDto[]
}

export interface CalendarSummaryDto {
  meta: CalendarMetaDto
  overdue: number
  today: number
  thisWeek: number
  unscheduled: number
  unassigned?: number | null
}

export interface CalendarWorkloadDayDto {
  date: string
  totalTasks: number
  openTasks: number
  overdueTasks: number
  isOverloaded: boolean
  tasks: CalendarTaskDto[]
}

export interface CalendarMemberWorkloadDto {
  memberId?: string | null
  memberName: string
  avatar?: string | null
  isUnassignedBucket: boolean
  totalOpenInPeriod: number
  overloadedDaysCount: number
  days: CalendarWorkloadDayDto[]
}

export interface CalendarWorkloadResponseDto {
  meta: CalendarMetaDto
  rows: CalendarMemberWorkloadDto[]
}

export interface CalendarTaskRemindResultDto {
  taskId: string
  taskTitle: string
  recipientCount: number
  daysRemaining?: number | null
  deadlineSummary: string
  targetScope: CalendarRemindTargetScope
  sentAtUtc: string
}

export interface CalendarAiProjectStatDto {
  projectId: string
  projectName: string
  totalTasks: number
  needActionCount: number
  doneCount: number
  overdueCount: number
}

export interface CalendarAiSummaryResponseDto {
  meta: CalendarMetaDto
  scopeLabel: string
  periodLabel: string
  totalScheduledTasks: number
  todoCount: number
  inProgressCount: number
  reviewCount: number
  doneCount: number
  overdueCount: number
  unscheduledCount: number
  unassignedCount: number
  completionRatePercent: number
  executiveSummary: string
  actionRecommendations: string[]
  needActionTasks: CalendarTaskDto[]
  completedTasks: CalendarTaskDto[]
  projectBreakdown: CalendarAiProjectStatDto[]
  generatedAtUtc: string
}

export interface CalendarQueryParams {
  startDate?: string
  endDate?: string
  scope?: CalendarScopeMode
  projectId?: string
  assigneeId?: string
  status?: CalendarTaskStatus | ''
  priority?: CalendarTaskPriority | ''
  onlyMine?: boolean
  includeCreatedByMe?: boolean
  unassignedOnly?: boolean
  overdueOnly?: boolean
}
