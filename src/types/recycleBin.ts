export interface DeletedProjectDto {
  id: string
  code: string
  name: string
  deletedAt?: string
  deletedByName?: string
}

export interface DeletedTaskDto {
  id: string
  title: string
  projectId: string
  projectName: string
  deletedAt?: string
  deletedByName?: string
}

export interface RecycleBinSummaryDto {
  projects: DeletedProjectDto[]
  tasks: DeletedTaskDto[]
}

export interface RecycleBinPagedSlice<T> {
  items: T[]
  pageNumber: number
  pageSize: number
  totalCount: number
  totalPages: number
}

export interface RecycleBinPagedResponseDto {
  totalDeletedProjects: number
  totalDeletedTasks: number
  projectsPage?: RecycleBinPagedSlice<DeletedProjectDto> | null
  tasksPage?: RecycleBinPagedSlice<DeletedTaskDto> | null
}
