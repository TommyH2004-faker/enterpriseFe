import React, { useEffect, useState } from 'react'
import { CAvatar, CBadge, CButton, CSpinner, CTooltip } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilBell } from '@coreui/icons'
import toast from 'react-hot-toast'
import { taskWatcherService } from 'src/services/taskWatcherService'
import { TaskWatchersSummaryDto } from 'src/types/watcher'

interface TaskWatcherSectionProps {
  taskId: string
}

export const TaskWatcherSection: React.FC<TaskWatcherSectionProps> = ({ taskId }) => {
  const [data, setData] = useState<TaskWatchersSummaryDto | null>(null)
  const [loading, setLoading] = useState(false)
  const [toggling, setToggling] = useState(false)

  const loadWatchers = async () => {
    try {
      setLoading(true)
      const res = await taskWatcherService.getWatchers(taskId)
      setData(res)
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (taskId) {
      void loadWatchers()
    }
  }, [taskId])

  const handleToggle = async () => {
    try {
      setToggling(true)
      const nowWatching = await taskWatcherService.toggleWatcher(taskId)
      toast.success(nowWatching ? 'Đã bắt đầu theo dõi công việc' : 'Đã bỏ theo dõi công việc')
      await loadWatchers()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể cập nhật theo dõi')
    } finally {
      setToggling(false)
    }
  }

  const isWatching = data?.isWatching ?? false
  const watchers = data?.watchers ?? []

  return (
    <div className="border-top pt-3">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <label className="text-uppercase text-muted fw-bold small mb-0" style={{ fontSize: '11px' }}>
          Người theo dõi ({watchers.length})
        </label>
        <CButton
          color={isWatching ? 'warning' : 'secondary'}
          variant={isWatching ? undefined : 'outline'}
          size="sm"
          onClick={handleToggle}
          disabled={toggling}
          className="d-flex align-items-center gap-1 py-0 px-2"
          style={{ fontSize: '12px' }}
        >
          {toggling ? (
            <CSpinner size="sm" />
          ) : (
            <>
              <CIcon icon={cilBell} size="sm" />
              {isWatching ? 'Đang theo dõi' : 'Theo dõi'}
            </>
          )}
        </CButton>
      </div>

      {loading ? (
        <CSpinner size="sm" color="primary" />
      ) : watchers.length > 0 ? (
        <div className="d-flex flex-wrap gap-1">
          {watchers.map((w) => (
            <CTooltip key={w.userId} content={w.fullName}>
              <div className="position-relative">
                <CAvatar
                  src={w.avatarUrl}
                  size="sm"
                  color="primary"
                  textColor="white"
                  className="shadow-sm"
                >
                  {w.fullName?.charAt(0) || 'U'}
                </CAvatar>
              </div>
            </CTooltip>
          ))}
        </div>
      ) : (
        <div className="text-muted small fst-italic" style={{ fontSize: '12px' }}>
          Chưa có ai theo dõi.
        </div>
      )}
    </div>
  )
}
