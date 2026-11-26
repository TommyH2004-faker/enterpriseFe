import React, { useEffect, useState } from 'react'
import { CAlert, CCol, CRow } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilChartLine, cilInfo } from '@coreui/icons'
import { getHttpErrorMessage } from 'src/api/authApi'
import { authStorage } from 'src/services/authStorage'
import { dashboardService } from 'src/services/dashboardService'
import { activityLogQueryService } from 'src/services/activityLogQueryService'
import { notificationService } from 'src/services/notificationService'
import profileService from 'src/services/profileService'
import type {
  ActivityLogListItem,
  ActivityLogPageResult,
} from 'src/types/activityLog'
import type {
  NotificationDto,
  SystemNotificationDto,
} from 'src/types/notifications'
import type {
  DashboardSummaryDto,
  DashboardWeeklyTrendResponse,
} from 'src/types/dashboard'

import DashboardError from './components/DashboardError'
import DashboardHeader from './components/DashboardHeader'
import DashboardLoading from './components/DashboardLoading'
import DashboardStats from './components/DashboardStats'
import DashboardSummaryCard from './components/DashboardSummaryCard'
import TaskPriorityChart from './components/TaskPriorityChart'
import TaskStatusChart from './components/TaskStatusChart'
import WeeklyProjectProgressChart from './components/WeeklyProjectProgressChart'
import RecentActivityList from './components/RecentActivityList'
import RecentNotifications from './components/RecentNotifications'

const DEFAULT_ERROR = 'Đã xảy ra lỗi khi tải dữ liệu. Vui lòng thử lại.'

const Dashboard: React.FC = () => {
  const [summary, setSummary] = useState<DashboardSummaryDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [fromDate, setFromDate] = useState<string | undefined>(undefined)
  const [toDate, setToDate] = useState<string | undefined>(undefined)

  const [weeklyTrend, setWeeklyTrend] = useState<DashboardWeeklyTrendResponse | null>(null)
  const [weeklyLoading, setWeeklyLoading] = useState(true)
  const [weeklyError, setWeeklyError] = useState<string | null>(null)

  const [activities, setActivities] = useState<ActivityLogListItem[]>([])
  const [activitiesLoading, setActivitiesLoading] = useState(true)
  const [activitiesError, setActivitiesError] = useState<string | null>(null)

  const isAdmin = authStorage.isAdmin()
  const [notifications, setNotifications] = useState<SystemNotificationDto[]>([])
  const [personalNotifications, setPersonalNotifications] = useState<NotificationDto[]>([])
  const [notificationsTotal, setNotificationsTotal] = useState(0)
  const [notificationsLoading, setNotificationsLoading] = useState(true)
  const [notificationsError, setNotificationsError] = useState<string | null>(null)
  const [isPendingOnboarding, setIsPendingOnboarding] = useState(false)

  const handleDateRangeChange = (from?: string, to?: string) => {
    setFromDate(from)
    setToDate(to)
  }

  useEffect(() => {
    let ignore = false
    profileService
      .getMyProfile()
      .then((profile) => {
        if (!ignore) {
          setIsPendingOnboarding(profile.employee === null)
        }
      })
      .catch(() => {
        // Không chặn giao diện nếu không tải được profile
      })
    return () => {
      ignore = true
    }
  }, [reloadKey])

  // Tải dữ liệu tổng quan Dashboard (chỉ tải khi mount hoặc người dùng bấm Thử lại)
  useEffect(() => {
    let ignore = false

    const load = async () => {
      setLoading(true)
      setError(null)

      try {
        const data = await dashboardService.getSummary()
        if (!ignore) setSummary(data)
      } catch (err) {
        if (ignore) return

        setSummary(null)
        setError(
          getHttpErrorMessage(err, '') ||
            (err instanceof Error && err.message) ||
            DEFAULT_ERROR,
        )
      } finally {
        if (!ignore) setLoading(false)
      }
    }

    void load()

    return () => {
      ignore = true
    }
  }, [reloadKey])

  // Tải dữ liệu tiến độ công việc theo thời gian (chỉ reload riêng biểu đồ khi đổi date)
  useEffect(() => {
    let ignore = false

    const loadWeeklyTrend = async () => {
      setWeeklyLoading(true)
      setWeeklyError(null)

      try {
        const trendData = await dashboardService.getWeeklyTrend(
          fromDate && toDate ? undefined : 4,
          fromDate,
          toDate,
        )
        if (!ignore) setWeeklyTrend(trendData)
      } catch (err) {
        if (ignore) return

        setWeeklyTrend(null)
        setWeeklyError(
          getHttpErrorMessage(err, '') ||
            (err instanceof Error && err.message) ||
            'Không thể tải dữ liệu tiến độ công việc.',
        )
      } finally {
        if (!ignore) setWeeklyLoading(false)
      }
    }

    void loadWeeklyTrend()

    return () => {
      ignore = true
    }
  }, [reloadKey, fromDate, toDate])

  useEffect(() => {
    let ignore = false

    const loadActivities = async () => {
      setActivitiesLoading(true)
      setActivitiesError(null)

      try {
        const result: ActivityLogPageResult<ActivityLogListItem> =
          await activityLogQueryService.getActivityLogs({
            page: 1,
            pageSize: 5,
            sortBy: 'CreatedAt',
            sortDirection: 'desc',
          })

        if (!ignore) setActivities(result?.items ?? [])
      } catch (err) {
        if (ignore) return

        setActivities([])
        setActivitiesError(
          getHttpErrorMessage(err, '') ||
            (err instanceof Error && err.message) ||
            'Không thể tải hoạt động gần đây.',
        )
      } finally {
        if (!ignore) setActivitiesLoading(false)
      }
    }

    const loadNotifications = async () => {
      setNotificationsLoading(true)
      setNotificationsError(null)

      try {
        if (isAdmin) {
          const result = await notificationService.getSystemList('general', 1, 5)
          if (ignore) return
          setNotifications(result?.items ?? [])
          setPersonalNotifications([])
          setNotificationsTotal(result?.total ?? 0)
        } else {
          const result = await notificationService.getList('general', 1, 5)
          if (ignore) return
          setPersonalNotifications(result?.items ?? [])
          setNotifications([])
          setNotificationsTotal(result?.total ?? 0)
        }
      } catch (err) {
        if (ignore) return

        setNotifications([])
        setPersonalNotifications([])
        setNotificationsTotal(0)
        setNotificationsError(
          getHttpErrorMessage(err, '') ||
            (err instanceof Error && err.message) ||
            (isAdmin ? 'Không thể tải thông báo hệ thống.' : 'Không thể tải thông báo gần đây.'),
        )
      } finally {
        if (!ignore) setNotificationsLoading(false)
      }
    }

    void loadActivities()
    void loadNotifications()

    return () => {
      ignore = true
    }
  }, [reloadKey])

  const handleRetry = () => {
    setReloadKey((key) => key + 1)
  }

  return (
    <div className="pb-2">
      <DashboardHeader />

      {isPendingOnboarding && (
        <CAlert color="warning" className="mb-4 shadow-sm border-warning">
          <div className="fw-bold mb-1">
            Tài khoản của bạn đang chờ Bộ phận Nhân sự (HR / Admin) duyệt gán Phòng ban &amp; Chức vụ
          </div>
          <div className="small">
            Bạn đã đăng ký tài khoản thành công. Để có thể tham gia vào các Phòng ban, Dự án và nhận Công việc trên bảng Kanban, vui lòng liên hệ Quản trị viên hoặc Bộ phận Nhân sự vào mục <strong>Quản lý Nhân viên</strong> để duyệt và gán hồ sơ nhân sự cho email của bạn.
          </div>
        </CAlert>
      )}

      {!isPendingOnboarding && summary && summary.totalProjects === 0 && !authStorage.isAdmin() && (
        <CAlert color="info" className="mb-4 shadow-sm border-info d-flex align-items-center gap-3">
          <CIcon icon={cilInfo} className="text-info flex-shrink-0" size="xl" />
          <div>
            <div className="fw-bold mb-1">
              Bạn chưa tham gia vào dự án nào
            </div>
            <div className="small">
              Hệ thống bảo mật phân quyền theo phạm vi dữ liệu (Data Scoping). Biểu đồ tiến độ và thống kê công việc sẽ tự động xuất hiện tại đây ngay khi Quản lý dự án hoặc Quản trị viên thêm bạn vào một Dự án (trong tab Thành viên của Dự án) hoặc giao công việc cho bạn.
            </div>
          </div>
        </CAlert>
      )}

      {loading && <DashboardLoading />}

      {!loading && error && (
        <DashboardError message={error} onRetry={handleRetry} />
      )}

      {!loading && !error && summary && (
        <>
          <DashboardStats summary={summary} />

          <CRow className="g-4 mb-4">
            <CCol lg={6}>
              <TaskStatusChart data={summary.tasksByStatus ?? []} />
            </CCol>

            <CCol lg={6}>
              <TaskPriorityChart data={summary.tasksByPriority ?? []} />
            </CCol>
          </CRow>

          <CRow className="g-4 mb-4">
            <CCol xs={12}>
              <WeeklyProjectProgressChart
                data={weeklyTrend}
                loading={weeklyLoading}
                error={weeklyError}
                fromDate={fromDate}
                toDate={toDate}
                onDateRangeChange={handleDateRangeChange}
                onRetry={handleRetry}
              />
            </CCol>
          </CRow>

          <CRow className="g-4 mb-4 align-items-stretch">
            <CCol lg={6} className="d-flex">
              <RecentActivityList
                items={activities}
                loading={activitiesLoading}
                error={activitiesError}
                onRetry={handleRetry}
              />
            </CCol>

            <CCol lg={6} className="d-flex">
              <RecentNotifications
                isAdmin={isAdmin}
                items={notifications}
                personalItems={personalNotifications}
                total={notificationsTotal}
                loading={notificationsLoading}
                error={notificationsError}
                onRetry={handleRetry}
              />
            </CCol>
          </CRow>

          <DashboardSummaryCard summary={summary} />
        </>
      )}
    </div>
  )
}

export default Dashboard