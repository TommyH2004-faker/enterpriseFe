import React, { useCallback, useEffect, useState } from 'react'
import { CSpinner } from '@coreui/react'
import { useNavigate, useParams } from 'react-router-dom'

import ErrorStatusPage from 'src/components/ErrorStatusPage'
import taskService from 'src/services/taskService'
import { projectService, type ProjectMemberResponse } from 'src/services/projectService'
import type { TaskDetailResponse } from 'src/types/task'
import { extractApiErrorInfo, type ErrorContextPayload } from 'src/utils/errorContext'
import type { TaskAssigneeOption } from '../TaskDetail/components/TaskAssigneesSection'
import TaskDetailModal from '../TaskDetail/components/TaskDetailModal'

const TaskDetailPage: React.FC = () => {
  const { taskId } = useParams<{ taskId: string }>()
  const navigate = useNavigate()
  const [task, setTask] = useState<TaskDetailResponse | null>(null)
  const [columns, setColumns] = useState<Array<{ id: string; name: string }>>([])
  const [members, setMembers] = useState<TaskAssigneeOption[]>([])
  const [assigneeIds, setAssigneeIds] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [errorInfo, setErrorInfo] = useState<ErrorContextPayload | null>(null)

  const load = useCallback(async () => {
    if (!taskId) return
    try {
      setLoading(true)
      setErrorInfo(null)

      const taskData = await taskService.getTaskDetail(taskId)
      const [board, projectMembers, allTasks] = await Promise.all([
        projectService.getBoard(taskData.projectId, taskData.boardId),
        projectService.getProjectMembers(taskData.projectId),
        taskService.getAllTasks({
          page: 1,
          pageSize: 100,
          projectId: taskData.projectId,
        }),
      ])

      const globalTask = allTasks.items.find((item) => item.id === taskData.id)
      const globalAssigneeIds = globalTask?.assignees?.map((assignee) => assignee.id) ?? []

      setTask(taskData)
      setAssigneeIds(Array.from(new Set(
        globalAssigneeIds.length > 0
          ? globalAssigneeIds
          : (taskData.assigneeIds ?? []),
      )))
      setColumns((board.columns ?? []).map((column) => ({
        id: column.id,
        name: column.name,
      })))
      setMembers(projectMembers.map((member: ProjectMemberResponse) => ({
        id: member.id || member.employeeId || '',
        name: member.name || (member as any).fullName || 'Thành viên',
        email: member.email || '',
      })).filter((member) => member.id))
    } catch (err: any) {
      setErrorInfo(extractApiErrorInfo(err))
    } finally {
      setLoading(false)
    }
  }, [taskId])

  useEffect(() => {
    void load()
  }, [load])

  if (loading) {
    return <div className="text-center py-5"><CSpinner /></div>
  }

  if (errorInfo || !task) {
    const resolvedError = errorInfo ?? {
      status: 404,
      code: 'Task.NotFound',
      title: 'Không thể mở công việc',
      message: 'Công việc không tồn tại, đã bị xóa hoặc bạn không có quyền xem công việc này.',
    }

    return (
      <ErrorStatusPage
        statusCode={resolvedError.status ?? 404}
        defaultTitle="Không thể mở công việc"
        errorInfo={resolvedError}
        embedded
        showReload
        onRetry={() => void load()}
        secondaryAction={{
          label: 'Quay lại danh sách công việc',
          onClick: () => navigate('/tasks'),
        }}
      />
    )
  }

  return (
    <TaskDetailModal
      visible
      taskId={task.id}
      projectId={task.projectId}
      columns={columns}
      members={members}
      initialAssigneeIds={assigneeIds}
      onClose={() => {
        if (window.history.length > 1) {
          navigate(-1)
        } else {
          navigate(`/projects/${task.projectId}/kanban`, { replace: true })
        }
      }}
      onNavigateToKanban={() => navigate(`/projects/${task.projectId}/kanban`)}
      onChanged={() => undefined}
    />
  )
}

export default TaskDetailPage
