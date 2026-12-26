// src/views/projects/hooks/useProjects.ts

import { useCallback, useEffect, useRef, useState } from 'react'
import { projectService } from 'src/services/projectService'
import { ProjectFilters, ProjectListData } from 'src/types/ProjectType/project'

const EMPTY_DATA: ProjectListData = {
  items: [],
  page: 1,
  pageSize: 12,
  totalCount: 0,
  totalPages: 0,
  hasPreviousPage: false,
  hasNextPage: false,
}

export const useProjects = (filters: ProjectFilters) => {
  const [data, setData] = useState<ProjectListData>(EMPTY_DATA)
  const [loading, setLoading] = useState(true)
  const [isFetching, setIsFetching] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const hasLoadedOnceRef = useRef(false)

  const fetchProjects = useCallback(
    async (options?: { silent?: boolean }) => {
      const silent = options?.silent === true || hasLoadedOnceRef.current
      try {
        if (!silent) {
          setLoading(true)
        } else {
          setIsFetching(true)
        }
        setError(null)

        const result = await projectService.getProjects(filters)
        setData(result)
        hasLoadedOnceRef.current = true
      } catch (err: any) {
        if (!hasLoadedOnceRef.current) {
          setError(err?.response?.data?.message || 'Không thể tải danh sách dự án.')
        }
      } finally {
        setLoading(false)
        setIsFetching(false)
      }
    },
    [filters],
  )

  const silentRefetch = useCallback(async () => {
    await fetchProjects({ silent: true })
  }, [fetchProjects])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchProjects()
    }, filters.search ? 300 : 0)
    return () => window.clearTimeout(timer)
  }, [fetchProjects, filters.search])

  return {
    data,
    loading,
    isFetching,
    error,
    refetch: fetchProjects,
    silentRefetch,
  }
}
