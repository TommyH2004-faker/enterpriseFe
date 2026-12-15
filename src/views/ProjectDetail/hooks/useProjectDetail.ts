import { useCallback, useEffect, useState } from 'react'
import { projectService } from 'src/services/projectService'
import { ProjectDetail } from 'src/types/ProjectType/project'
import { ProjectProgress } from 'src/types/ProjectType/project-progress'
import { ProjectStatistics } from 'src/types/ProjectType/project-statistics'
import {
  extractApiErrorInfo,
  type ErrorContextPayload,
} from 'src/utils/errorContext'

export const useProjectDetail = (projectId: string) => {
  const [project, setProject] = useState<ProjectDetail | null>(null)
  const [progress, setProgress] = useState<ProjectProgress | null>(null)
  const [statistics, setStatistics] = useState<ProjectStatistics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [errorInfo, setErrorInfo] = useState<ErrorContextPayload | null>(null)

  const load = useCallback(async (silent = false) => {
    if (!projectId) return
    try {
      if (!silent) {
        setLoading(true)
        setError(null)
        setErrorInfo(null)
      }

      // Fetch project detail. Progress and statistics fall back gracefully to null if API fails
      const [projectData, progressData, statisticsData] = await Promise.all([
        projectService.getProject(projectId),
        projectService.getProgress(projectId).catch(() => null),
        projectService.getStatistics(projectId).catch(() => null),
      ])

      setProject(projectData)
      setProgress(progressData)
      setStatistics(statisticsData)
    } catch (err: any) {
      if (!silent) {
        const info = extractApiErrorInfo(err)
        setErrorInfo(info)
        setError(info.message)
      }
    } finally {
      if (!silent) {
        setLoading(false)
      }
    }
  }, [projectId])

  const refetch = useCallback(() => load(false), [load])
  const silentRefetch = useCallback(() => load(true), [load])

  useEffect(() => {
    void load(false)
  }, [load])

  return {
    project,
    progress,
    statistics,
    loading,
    error,
    errorInfo,
    refetch,
    silentRefetch,
  }
}