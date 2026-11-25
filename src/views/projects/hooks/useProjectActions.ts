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

    hold: (id: string) =>
      run(() => projectService.hold(id)),

    resume: (id: string) =>
      run(() => projectService.resume(id)),

    complete: (id: string, force = false) =>
      run(() =>
        projectService.complete(id, force),
      ),

    cancel: (id: string) =>
      run(() =>
        projectService.cancel(id),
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