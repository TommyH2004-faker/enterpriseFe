import { useEffect, useRef, useState } from 'react'
import { CBadge, CCard, CCardBody } from '@coreui/react'
import ToastAlert from 'src/components/ToastAlert'

import type {
  ActivityFilters,
  ActivityLogFilterOptions,
  SelectOption,
} from 'src/types/activityLog'

import ActivityStats from './components/ActivityStats'
import ActivityTable from './components/ActivityTable'
import { toParam } from './utils/logHelpers'
import { useAsync } from './hooks/useAsync'
import { useFilters } from './hooks/useFilters'
import PageHeader from './common/PageHeader'
import FilterBar from './common/FilterBar'
import FilterSelect from './common/FilterSelect'
import LogPagination from './common/LogPagination'
import activityLogQueryService, {
  getActivityLastSeenAt,
  markActivitiesSeen,
} from 'src/services/activityLogQueryService'
import { authStorage } from 'src/services/authStorage'
import {
  PROJECT_REALTIME_CHANGED_EVENT,
  PROJECTS_LIST_CHANGED_EVENT,
} from 'src/hooks/useNotificationConnection'

const PAGE_SIZE = 10

const INITIAL_FILTERS: ActivityFilters = {
  search: '',
  activityType: '',
  employeeId: '',
  fromDate: '',
  toDate: '',
}

function toOptions(values?: string[]): SelectOption[] {
  return (values ?? []).map((value) => ({
    value,
    label: value,
  }))
}

export default function ActivityLogsPage() {
  const { draft, applied, patch, apply, reset } =
    useFilters<ActivityFilters>(INITIAL_FILTERS)

  const [page, setPage] = useState(1)
  const isAdmin = authStorage.isAdmin()
  const currentUserId = authStorage.getCurrentUserId()

  // Giữ mốc lastSeen trước khi vào trang để tô nổi các hoạt động mới trong phiên xem này
  const previousSeenRef = useRef<string>(
    getActivityLastSeenAt() ?? new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
  )
  const [newArrivalCount, setNewArrivalCount] = useState(0)

  const list = useAsync(
    () =>
      activityLogQueryService.getActivityLogs({
        page,
        pageSize: PAGE_SIZE,
        ...applied,
        fromDate: toParam(applied.fromDate),
        toDate: toParam(applied.toDate),
      }),
    [applied, page],
  )

  const stats = useAsync(
    () =>
      activityLogQueryService.getActivityLogStats({
        fromDate: toParam(applied.fromDate),
        toDate: toParam(applied.toDate),
      }),
    [applied.fromDate, applied.toDate],
  )

  const filterOptions = useAsync<ActivityLogFilterOptions>(
    () => activityLogQueryService.getActivityLogFilters(),
    [],
  )

  // Khi vào trang /activities: đếm số mục mới kể từ lần xem trước rồi đánh dấu đã xem để xóa badge đỏ trên Sidebar & Header
  useEffect(() => {
    let disposed = false
    const captureAndClear = async () => {
      try {
        const res = await activityLogQueryService.getUnreadCount(previousSeenRef.current)
        if (!disposed) {
          setNewArrivalCount(res?.count ?? 0)
        }
        markActivitiesSeen(res?.latestCreatedAt)
      } catch {
        markActivitiesSeen()
      }
    }

    void captureAndClear()
    return () => {
      disposed = true
    }
  }, [])

  // Cập nhật mốc đã xem nếu dữ liệu mới nhất trên bảng mới hơn mốc hiện tại
  useEffect(() => {
    const newest = list.data?.items?.[0]?.createdAt
    if (newest) {
      markActivitiesSeen(newest)
    }
  }, [list.data])

  // Tự động tải lại khi có thay đổi realtime từ dự án/công việc trong lúc đang mở trang Hoạt động
  useEffect(() => {
    let timer: number | null = null
    const handleRealtime = () => {
      if (timer !== null) window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        timer = null
        list.reload()
        stats.reload()
      }, 600)
    }

    window.addEventListener(PROJECT_REALTIME_CHANGED_EVENT, handleRealtime)
    window.addEventListener(PROJECTS_LIST_CHANGED_EVENT, handleRealtime)
    return () => {
      if (timer !== null) window.clearTimeout(timer)
      window.removeEventListener(PROJECT_REALTIME_CHANGED_EVENT, handleRealtime)
      window.removeEventListener(PROJECTS_LIST_CHANGED_EVENT, handleRealtime)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const employeeOptions: SelectOption[] = (
    filterOptions.data?.employees ?? []
  ).map((employee) => ({
    value: employee.id,
    label: employee.employeeCode
      ? `${employee.fullName} (${employee.employeeCode})`
      : employee.fullName,
  }))

  const activityTypeOptions = toOptions(
    filterOptions.data?.activityTypes,
  )

  const handleApply = () => {
    apply()
    setPage(1)
  }

  const handleReset = () => {
    reset()
    setPage(1)
  }

  return (
    <>
      <PageHeader
        title="Nhật ký hoạt động (Activity Logs)"
        subtitle={
          isAdmin
            ? 'Theo dõi toàn bộ dòng thời gian hoạt động trong hệ thống (Quản trị viên)'
            : 'Theo dõi các thay đổi liên quan đến dự án và công việc của bạn'
        }
        badge={
          newArrivalCount > 0 ? (
            <CBadge color="danger" shape="rounded-pill">
              {newArrivalCount > 99 ? '99+' : newArrivalCount} mới
            </CBadge>
          ) : undefined
        }
      />

      <ActivityStats stats={stats.data ?? null} />

      <CCard className="mt-3">
        <CCardBody>
          <FilterBar
            searchPlaceholder="Tìm kiếm tên nhân viên, tiêu đề, mô tả..."
            value={draft}
            onChange={patch}
            onApply={handleApply}
            onReset={handleReset}
            loading={list.loading}
          >
            <FilterSelect
              value={draft.employeeId}
              placeholder="Tất cả nhân viên"
              options={employeeOptions}
              onChange={(value) => patch({ employeeId: value })}
            />

            <FilterSelect
              value={draft.activityType}
              placeholder="Tất cả loại hoạt động"
              options={activityTypeOptions}
              onChange={(value) => patch({ activityType: value })}
            />
          </FilterBar>

          <ToastAlert message={list.error} />

          <div className="mt-3">
            <ActivityTable
              items={list.data?.items ?? []}
              loading={list.loading}
              highlightSince={previousSeenRef.current}
              currentUserId={currentUserId}
            />
          </div>

          <LogPagination
            page={page}
            totalPages={list.data?.totalPages ?? 1}
            pageSize={PAGE_SIZE}
            totalCount={list.data?.totalCount ?? 0}
            onChange={setPage}
          />
        </CCardBody>
      </CCard>
    </>
  )
}
