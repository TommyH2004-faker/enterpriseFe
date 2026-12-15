export interface TaskWatcherDto {
  userId: string
  fullName: string
  avatarUrl?: string
  addedAt: string
}

export interface TaskWatchersSummaryDto {
  taskId: string
  isWatching: boolean
  watchers: TaskWatcherDto[]
}
