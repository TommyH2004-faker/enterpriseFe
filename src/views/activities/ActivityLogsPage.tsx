import { useEffect, useState } from 'react'
import { CCard, CCardBody } from '@coreui/react'
import ToastAlert from 'src/components/ToastAlert'

import type {
  ActivityFilters,
  ActivityLogFilterOptions,
  SelectOption,
} from 'src/types/activityLog'

import ActivityStats from './components/ActivityStats'
import ActivityTable from './components/ActivityTable'
import { toOptions, toParam } from './utils/logHelpers'
import { useAsync } from './hooks/useAsync'
import { useFilters } from './hooks/useFilters'
import PageHeader from './common/PageHeader'
import FilterBar from './common/FilterBar'
import FilterSelect from './common/FilterSelect'
import AppPagination from 'src/components/common/AppPagination'
import activityLogQueryService from 'src/services/activityLogQueryService'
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

export default function ActivityLogsPage() {
  const { draft, applied, patch, apply, reset } =
    useFilters<ActivityFilters>(INITIAL_FILTERS)

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(PAGE_SIZE)
  const isAdmin = authStorage.isAdmin()

  const list = useAsync(
    () =>
      activityLogQueryService.getActivityLogs({
        page,
        pageSize,
        ...applied,
        fromDate: toParam(applied.fromDate),
        toDate: toParam(applied.toDate),
      }),
    [applied, page, pageSize],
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
        title="Nhật ký hoạt động"
        subtitle={
          isAdmin
            ? 'Theo dõi toàn bộ dòng thời gian hoạt động trong hệ thống (Quản trị viên)'
            : 'Theo dõi các thay đổi liên quan đến dự án và công việc của bạn'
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
            />
          </div>

          <AppPagination
            page={page}
            pageSize={pageSize}
            totalCount={list.data?.totalCount ?? 0}
            totalPages={list.data?.totalPages ?? 1}
            unitLabel="hoạt động"
            loading={list.loading}
            className="px-0 pb-0 mt-3"
            onPageChange={setPage}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize)
              setPage(1)
            }}
          />
        </CCardBody>
      </CCard>
    </>
  )
}
