export interface CalendarTaskDto {
  id: string
  title: string
  projectId: string
  projectName: string
  startDate?: string
  dueDate?: string
  status: number
  priority: number
  isOverdue: boolean
  progress: number
  createdAt?: string
}
