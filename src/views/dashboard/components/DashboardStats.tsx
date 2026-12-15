import React from 'react'
import { CCol, CRow } from '@coreui/react'
import {
  cilBriefcase,
  cilCheckCircle,
  cilClock,
  cilWarning,
} from '@coreui/icons'
import { useNavigate } from 'react-router-dom'
import { authStorage } from 'src/services/authStorage'
import { DashboardSummaryDto } from 'src/types/dashboard'
import DashboardStatCard, { DashboardStatCardProps } from './DashboardStatCard'

interface Props {
  summary: DashboardSummaryDto
}

const DashboardStats: React.FC<Props> = ({ summary }) => {
  const navigate = useNavigate()
  const isAdmin = authStorage.isAdmin()
  const isPersonal = Boolean(summary.isPersonalTaskScope)
  const mineQuery = isPersonal ? '&mine=1' : ''

  const stats: Array<DashboardStatCardProps & { key: string }> = [
    {
      key: 'projects',
      title: isAdmin ? 'Tổng dự án' : 'Dự án tham gia',
      value: summary.totalProjects,
      subtitle: isAdmin
        ? `${summary.totalDepartments} phòng ban · ${summary.totalEmployees} nhân sự`
        : 'Các dự án bạn đang tham gia',
      icon: cilBriefcase,
      color: 'primary',
      onClick: () => navigate('/projects'),
    },
    {
      key: 'inProgress',
      title: isPersonal ? 'Việc của tôi đang làm' : 'Đang thực hiện',
      value: summary.inProgressTasks,
      subtitle: isPersonal
        ? `Trên tổng ${summary.totalTasks} việc giao cho bạn`
        : `Trên tổng ${summary.totalTasks} công việc`,
      icon: cilClock,
      color: 'info',
      onClick: () => navigate(`/tasks?status=InProgress${mineQuery}`),
    },
    {
      key: 'completed',
      title: 'Đã hoàn thành',
      value: summary.completedTasks,
      subtitle: `${summary.tasksCompletedLast28Days} việc hoàn thành 28 ngày qua`,
      icon: cilCheckCircle,
      color: 'success',
      onClick: () => navigate(`/tasks?status=Done${mineQuery}`),
    },
    {
      key: 'overdue',
      title: 'Công việc quá hạn',
      value: summary.overdueTasks,
      subtitle: `Đến hạn hôm nay: ${summary.tasksDueToday} việc`,
      icon: cilWarning,
      color: summary.overdueTasks > 0 ? 'danger' : 'warning',
      onClick: () => navigate(`/tasks?status=Overdue${mineQuery}`),
    },
  ]

  return (
    <CRow className="g-3 mb-4">
      {stats.map(({ key, ...stat }) => (
        <CCol sm={6} xl={3} key={key}>
          <DashboardStatCard {...stat} />
        </CCol>
      ))}
    </CRow>
  )
}

export default DashboardStats
