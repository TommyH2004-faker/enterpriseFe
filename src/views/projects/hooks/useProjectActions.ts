// src/views/projects/hooks/useProjectActions.ts

import { useState } from 'react'

import { projectService } from 'src/services/projectService'

export const useProjectActions = () => {
  const [loading, setLoading] =
    useState(false)

  const run = async (
    action: () => Promise<void>,
  ) => {
    try {
      setLoading(true)

      await action()

      return {
        success: true,
        error: null,
        errorCode: null as string | null,
      }
    } catch (err: any) {
      const responseMessage = err?.response?.data?.message
      const responseDescription = err?.response?.data?.error?.description
      const errorCode =
        err?.response?.data?.code ||
        err?.response?.data?.error?.code ||
        err?.apiError?.code ||
        null
      return {
        success: false,
        error:
          responseMessage ||
          responseDescription ||
          err?.message ||
          'Thao tác thất bại.',
        errorCode: errorCode as string | null,
      }
    } finally {
      setLoading(false)
    }
  }

  return {
    loading,

    start: (id: string) =>
      run(() => projectService.start(id)),

    hold: (id: string, reason = 'Tạm dừng dự án') =>
      run(() => projectService.hold(id, reason)),

    resume: (id: string) =>
      run(() => projectService.resume(id)),

    returnToPlanning: (id: string, reason = 'Chuyển về Đang lên kế hoạch để lập kế hoạch lại') =>
      run(() => projectService.returnToPlanning(id, reason)),

    complete: (id: string, force = false, reason?: string) =>
      run(() =>
        projectService.complete(id, force, reason),
      ),

    cancel: (id: string, reason = 'Hủy dự án') =>
      run(() =>
        projectService.cancel(id, reason),
      ),

    reopen: (id: string) =>
      run(() =>
        projectService.reopen(id),
      ),

    deleteProject: (id: string) =>
      run(() =>
        projectService.deleteProject(id),
      ),
  }
}