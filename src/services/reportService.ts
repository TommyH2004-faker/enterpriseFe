import { ApiResponse, getErrorMessage } from 'src/api/authApi'
import axiosClient from 'src/api/axiosClient'
import { departmentService } from 'src/services/departmentService'
import { employeeService } from 'src/services/employeeService'
import { projectService } from 'src/services/projectService'
import { isDueDateOverdue } from 'src/utils/dateOverdue'
import {
  CustomReportGroupBy,
  CustomReportRowDto,
  DepartmentPerformanceReportItemDto,
  EmployeePerformanceReportItemDto,
  ProjectProgressReportItemDto,
  ReportChartSnapshot,
  ReportFilterOptionsDto,
  ReportFilterParams,
  ReportOverviewDto,
  ReportPrintScope,
  ReportTabKey,
  TasksOverTimeReportDto,
} from 'src/types/reports'

const BASE_URL = '/api/v1/reports'

function cleanParams(filters?: ReportFilterParams): Record<string, string> {
  if (!filters) return {}
  const params: Record<string, string> = {}
  if (filters.fromDate) params.fromDate = filters.fromDate
  if (filters.toDate) params.toDate = filters.toDate
  if (filters.departmentId) params.departmentId = filters.departmentId
  if (filters.projectId) params.projectId = filters.projectId
  if (filters.employeeId) params.employeeId = filters.employeeId
  return params
}

function escapeXml(value?: string | number | null): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function safeNumber(value: unknown): number {
  const num = Number(value)
  return Number.isFinite(num) ? num : 0
}

/**
 * Fallback tổng hợp từ các API hiện có (projects, departments, employees)
 * trong trường hợp Backend chưa kịp restart để nhận ReportsController mới.
 */
async function buildFallbackOverview(
  filters?: ReportFilterParams,
): Promise<ReportOverviewDto> {
  const [deptRes, projRes, empRes] = await Promise.allSettled([
    departmentService.getAllDepartments(1, 100),
    projectService.getProjects({
      page: 1,
      pageSize: 100,
      departmentId: filters?.departmentId || undefined,
    }),
    employeeService.getEmployees({
      departmentId: filters?.departmentId || undefined,
      includeInactive: false,
    }),
  ])

  const rawDepts =
    deptRes.status === 'fulfilled' ? (deptRes.value?.items ?? []) : []
  const rawProjects =
    projRes.status === 'fulfilled' ? (projRes.value?.items ?? []) : []
  const rawEmployees = empRes.status === 'fulfilled' ? (empRes.value ?? []) : []

  const filteredProjects = rawProjects.filter((p) => {
    if (filters?.projectId && p.id !== filters.projectId) return false
    if (filters?.departmentId && p.departmentId !== filters.departmentId)
      return false
    return true
  })

  // Lấy thống kê tiến độ và danh sách công việc cho từng dự án từ API hiện có
  const projectDetails = await Promise.all(
    filteredProjects.map(async (proj) => {
      const [progressRes, tasksRes] = await Promise.allSettled([
        projectService.getProgress(proj.id),
        projectService.getProjectTasks(proj.id),
      ])
      const progressData =
        progressRes.status === 'fulfilled' ? progressRes.value : null
      const tasksData =
        tasksRes.status === 'fulfilled' ? (tasksRes.value ?? []) : []
      return { proj, progressData, tasksData }
    }),
  )

  const allTasks = projectDetails.flatMap((d) =>
    d.tasksData.map((t) => ({ ...t, projectId: d.proj.id, departmentId: d.proj.departmentId })),
  )

  const projectProgress: ProjectProgressReportItemDto[] = projectDetails.map(
    ({ proj, progressData, tasksData }) => {
      const totalTasks = progressData?.totalTasks ?? tasksData.length
      const completedTasks =
        progressData?.completedTasks ??
        tasksData.filter((t) => String(t.status).toLowerCase() === 'done' || Number(t.status) === 4).length
      const inProgressTasks =
        progressData?.inProgressTasks ??
        tasksData.filter((t) => String(t.status).toLowerCase() === 'inprogress' || Number(t.status) === 2).length
      const overdueTasks =
        (progressData as any)?.overdueTasks ??
        tasksData.filter((t) => {
          const isDone = String(t.status).toLowerCase() === 'done' || Number(t.status) === 4
          return isDueDateOverdue(t.dueDate, isDone)
        }).length

      const progress =
        totalTasks > 0
          ? Math.round((completedTasks * 100) / totalTasks)
          : Math.round(progressData?.overallProgress ?? progressData?.progress ?? 0)

      let healthStatus = 'On track'
      let statusColor = progress >= 50 ? 'success' : 'info'

      if (overdueTasks > 0 && totalTasks > 0 && (overdueTasks * 100) / totalTasks >= 30) {
        healthStatus = 'Behind'
        statusColor = 'danger'
      } else if (overdueTasks > 0) {
        healthStatus = 'At risk'
        statusColor = 'warning'
      }

      return {
        projectId: proj.id,
        projectCode: proj.code || 'PRJ',
        projectName: proj.name,
        departmentId: proj.departmentId,
        departmentName: proj.departmentName || 'Chưa phân phòng ban',
        managerName: proj.managerName || 'Chưa gán',
        projectStatus: String(proj.status || 'Active'),
        totalTasks,
        completedTasks,
        inProgressTasks,
        overdueTasks,
        progress,
        healthStatus,
        statusColor,
        startDate: proj.startDate,
        endDate: proj.endDate,
      }
    },
  )

  const filteredEmps = rawEmployees.filter((e) => {
    if (filters?.employeeId && e.id !== filters.employeeId && e.userId !== filters.employeeId) {
      return false
    }
    return true
  })

  const employeePerformance: EmployeePerformanceReportItemDto[] = filteredEmps.map((emp) => {
    const empTasks = allTasks.filter((t: any) => {
      const assignees: any[] = t.assignees ?? t.assigneeIds ?? []
      return assignees.some(
        (a) =>
          a === emp.id ||
          a === emp.userId ||
          a?.id === emp.id ||
          a?.employeeId === emp.id ||
          a?.userId === emp.userId,
      )
    })

    const total = empTasks.length
    const completed = empTasks.filter(
      (t) => String(t.status).toLowerCase() === 'done' || Number(t.status) === 4,
    ).length
    const inProgress = empTasks.filter(
      (t) => String(t.status).toLowerCase() === 'inprogress' || Number(t.status) === 2,
    ).length
    const overdue = empTasks.filter((t) => {
      const isDone = String(t.status).toLowerCase() === 'done' || Number(t.status) === 4
      return isDueDateOverdue(t.dueDate, isDone)
    }).length

    const completionRate = total > 0 ? Math.round((completed * 100) / total) : 0
    let evaluation = 'Chưa giao việc'
    let badgeColor = 'secondary'
    if (total > 0) {
      if (completionRate >= 90 && overdue === 0) {
        evaluation = 'Xuất sắc'
        badgeColor = 'success'
      } else if (completionRate >= 75) {
        evaluation = 'Tốt'
        badgeColor = 'success'
      } else if (completionRate >= 50) {
        evaluation = 'Khá'
        badgeColor = 'warning'
      } else {
        evaluation = 'Cần chú ý'
        badgeColor = 'danger'
      }
    }

    return {
      employeeId: emp.id,
      userId: emp.userId || emp.id,
      employeeCode: emp.employeeCode || 'NV',
      fullName: emp.fullName,
      departmentId: emp.departmentId,
      departmentName: emp.departmentName || 'Chưa phân phòng ban',
      totalAssignedTasks: total,
      completedTasks: completed,
      inProgressTasks: inProgress,
      overdueTasks: overdue,
      completionRate,
      evaluation,
      badgeColor,
    }
  })

  const departmentPerformance: DepartmentPerformanceReportItemDto[] = rawDepts
    .filter((d) => !filters?.departmentId || d.id === filters.departmentId)
    .map((dept) => {
      const deptProjects = projectProgress.filter((p) => p.departmentId === dept.id)
      const totalTasks = deptProjects.reduce((acc, p) => acc + p.totalTasks, 0)
      const completedTasks = deptProjects.reduce((acc, p) => acc + p.completedTasks, 0)
      const inProgressTasks = deptProjects.reduce((acc, p) => acc + p.inProgressTasks, 0)
      const overdueTasks = deptProjects.reduce((acc, p) => acc + p.overdueTasks, 0)
      const completionRate = totalTasks > 0 ? Math.round((completedTasks * 100) / totalTasks) : 0
      const activeEmployeesCount = rawEmployees.filter((e) => e.departmentId === dept.id).length

      return {
        departmentId: dept.id,
        departmentCode: dept.code,
        departmentName: dept.name,
        activeEmployeesCount,
        totalProjects: deptProjects.length,
        totalTasks,
        completedTasks,
        inProgressTasks,
        overdueTasks,
        completionRate,
        badgeColor:
          completionRate >= 80
            ? 'success'
            : completionRate >= 60
              ? 'warning'
              : totalTasks > 0
                ? 'info'
                : 'secondary',
      }
    })

  // Build 7 months points
  const points = []
  const now = new Date()
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const nextMonth = new Date(now.getFullYear(), now.getMonth() - i + 1, 1)
    const monthTasks = allTasks.filter((t: any) => {
      if (!t.createdAt) return false
      const c = new Date(t.createdAt)
      return c >= d && c < nextMonth
    })
    const completedInMonth = allTasks.filter((t: any) => {
      const isDone = String(t.status).toLowerCase() === 'done' || Number(t.status) === 4
      if (!isDone) return false
      const refDate = t.completedDate || t.updatedAt || t.createdAt
      if (!refDate) return false
      const c = new Date(refDate)
      return c >= d && c < nextMonth
    })
    points.push({
      label: `Tháng ${d.getMonth() + 1}/${d.getFullYear()}`,
      periodKey: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      createdCount: monthTasks.length,
      completedCount: completedInMonth.length,
      overdueCount: 0,
    })
  }

  const totalTasksCount = projectProgress.reduce((s, p) => s + p.totalTasks, 0)
  const completedTasksCount = projectProgress.reduce((s, p) => s + p.completedTasks, 0)
  const inProgressTasksCount = projectProgress.reduce((s, p) => s + p.inProgressTasks, 0)
  const overdueTasksCount = projectProgress.reduce((s, p) => s + p.overdueTasks, 0)

  return {
    kpiSummary: {
      exportableReportsCount: 4,
      onTrackProjects: projectProgress.filter((p) => p.healthStatus === 'On track').length,
      atRiskProjects: projectProgress.filter((p) => p.healthStatus === 'At risk').length,
      behindProjects: projectProgress.filter((p) => p.healthStatus === 'Behind').length,
      totalProjects: projectProgress.length,
      totalTasks: totalTasksCount,
      completedTasks: completedTasksCount,
      inProgressTasks: inProgressTasksCount,
      overdueTasks: overdueTasksCount,
      overallCompletionRate:
        totalTasksCount > 0 ? Math.round((completedTasksCount * 100) / totalTasksCount) : 0,
    },
    tasksOverTime: {
      points,
      rangeLabel: '7 tháng gần đây',
      sourceLabel: 'Tasks + Projects',
      generatedAt: new Date().toISOString(),
    },
    projectProgress,
    employeePerformance,
    departmentPerformance,
    filterOptions: {
      departments: rawDepts.map((d) => ({ id: d.id, code: d.code, name: d.name })),
      projects: rawProjects.map((p) => ({
        id: p.id,
        code: p.code || '',
        name: p.name,
        departmentId: p.departmentId,
      })),
      employees: rawEmployees.map((e) => ({
        id: e.id,
        userId: e.userId || e.id,
        employeeCode: e.employeeCode || '',
        fullName: e.fullName,
        departmentId: e.departmentId,
        departmentName: e.departmentName || '',
      })),
    },
    generatedAt: new Date().toISOString(),
  }
}

export function buildClientCustomReportRows(
  overview: ReportOverviewDto,
  groupBy: CustomReportGroupBy,
): CustomReportRowDto[] {
  if (groupBy === 'department') {
    return overview.departmentPerformance.map((d) => ({
      key: d.departmentId,
      name: d.departmentName,
      subtitle: `${d.departmentCode} · ${d.activeEmployeesCount} nhân sự · ${d.totalProjects} dự án`,
      totalTasks: d.totalTasks,
      completedTasks: d.completedTasks,
      inProgressTasks: d.inProgressTasks,
      overdueTasks: d.overdueTasks,
      completionRate: d.completionRate,
      statusLabel:
        d.completionRate >= 80
          ? 'Hiệu quả cao'
          : d.completionRate >= 50
            ? 'Ổn định'
            : 'Cần cải thiện',
      statusColor: d.badgeColor,
    }))
  }

  if (groupBy === 'employee') {
    return overview.employeePerformance.map((e) => ({
      key: e.employeeId,
      name: e.fullName,
      subtitle: `${e.employeeCode} · ${e.departmentName}`,
      totalTasks: e.totalAssignedTasks,
      completedTasks: e.completedTasks,
      inProgressTasks: e.inProgressTasks,
      overdueTasks: e.overdueTasks,
      completionRate: e.completionRate,
      statusLabel: e.evaluation,
      statusColor: e.badgeColor,
    }))
  }

  return overview.projectProgress.map((p) => ({
    key: p.projectId,
    name: p.projectName,
    subtitle: `${p.projectCode} · ${p.departmentName} · QL: ${p.managerName}`,
    totalTasks: p.totalTasks,
    completedTasks: p.completedTasks,
    inProgressTasks: p.inProgressTasks,
    overdueTasks: p.overdueTasks,
    completionRate: p.progress,
    statusLabel: p.healthStatus,
    statusColor: p.statusColor,
  }))
}

export const reportService = {
  async getOverview(filters?: ReportFilterParams): Promise<ReportOverviewDto> {
    try {
      const response = await axiosClient.get<ApiResponse<ReportOverviewDto>>(
        `${BASE_URL}/overview`,
        { params: cleanParams(filters) },
      )
      const { isSuccess, data, errors, message } = response.data
      if (!isSuccess || !data) {
        throw new Error(getErrorMessage(errors, message || 'Không nhận được dữ liệu báo cáo.'))
      }
      return data
    } catch (err: any) {
      if (err?.response?.status === 404) {
        return buildFallbackOverview(filters)
      }
      throw err
    }
  },

  async getProjectProgress(
    filters?: ReportFilterParams,
  ): Promise<ProjectProgressReportItemDto[]> {
    const response = await axiosClient.get<
      ApiResponse<ProjectProgressReportItemDto[]>
    >(`${BASE_URL}/projects`, { params: cleanParams(filters) })
    return response.data.data ?? []
  },

  async getEmployeePerformance(
    filters?: ReportFilterParams,
  ): Promise<EmployeePerformanceReportItemDto[]> {
    const response = await axiosClient.get<
      ApiResponse<EmployeePerformanceReportItemDto[]>
    >(`${BASE_URL}/employees`, { params: cleanParams(filters) })
    return response.data.data ?? []
  },

  async getTasksOverTime(
    filters?: ReportFilterParams,
  ): Promise<TasksOverTimeReportDto> {
    const response = await axiosClient.get<ApiResponse<TasksOverTimeReportDto>>(
      `${BASE_URL}/tasks-over-time`,
      { params: cleanParams(filters) },
    )
    if (!response.data.data) {
      throw new Error('Không thể tải biểu đồ công việc theo thời gian.')
    }
    return response.data.data
  },

  async getDepartmentPerformance(
    filters?: ReportFilterParams,
  ): Promise<DepartmentPerformanceReportItemDto[]> {
    const response = await axiosClient.get<
      ApiResponse<DepartmentPerformanceReportItemDto[]>
    >(`${BASE_URL}/departments`, { params: cleanParams(filters) })
    return response.data.data ?? []
  },

  async getCustomReport(
    groupBy: CustomReportGroupBy,
    filters?: ReportFilterParams,
    fallbackOverview?: ReportOverviewDto | null,
  ): Promise<CustomReportRowDto[]> {
    try {
      const response = await axiosClient.get<ApiResponse<CustomReportRowDto[]>>(
        `${BASE_URL}/custom`,
        {
          params: {
            groupBy,
            ...cleanParams(filters),
          },
        },
      )
      return response.data.data ?? []
    } catch (err: any) {
      if (fallbackOverview) {
        return buildClientCustomReportRows(fallbackOverview, groupBy)
      }
      throw err
    }
  },

  async exportExcel(filters?: ReportFilterParams): Promise<void> {
    const response = await axiosClient.get(`${BASE_URL}/export`, {
      params: {
        format: 'excel',
        ...cleanParams(filters),
      },
      responseType: 'blob',
    })

    const blob = new Blob([response.data], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    const nowStr = new Date().toISOString().slice(0, 10)
    link.setAttribute('download', `BaoCao_TongHop_${nowStr}.xlsx`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  },

  async exportCsv(filters?: ReportFilterParams): Promise<void> {
    const response = await axiosClient.get(`${BASE_URL}/export`, {
      params: {
        format: 'csv',
        ...cleanParams(filters),
      },
      responseType: 'blob',
    })

    const blob = new Blob([response.data], {
      type: 'text/csv; charset=utf-8',
    })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    const nowStr = new Date().toISOString().slice(0, 10)
    link.setAttribute('download', `BaoCao_TongHop_${nowStr}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  },

  exportPdfPrintView(
    overview: ReportOverviewDto,
    options?: {
      filters?: ReportFilterParams
      filterOptions?: ReportFilterOptionsDto
      activeTab?: ReportTabKey
      printScope?: ReportPrintScope
      chartSnapshots?: ReportChartSnapshot[]
    },
  ): void {
    const win = window.open('', '_blank', 'width=1200,height=860')
    if (!win) {
      throw new Error(
        'Trình duyệt đang chặn cửa sổ bật lên (pop-up). Vui lòng cho phép pop-up để xem trước và in báo cáo PDF.',
      )
    }

    const formatHealthLabel = (status?: string | null): string => {
      switch (String(status ?? '').trim().toLowerCase()) {
        case 'on track':
        case 'ontrack':
          return 'Đúng tiến độ'
        case 'at risk':
        case 'atrisk':
          return 'Nguy cơ trễ'
        case 'behind':
          return 'Trễ tiến độ'
        case 'completed':
          return 'Đã hoàn thành'
        case 'cancelled':
          return 'Đã hủy'
        case 'onhold':
        case 'on hold':
          return 'Tạm dừng'
        case 'planning':
          return 'Đang lên kế hoạch'
        default:
          return status || 'Chưa xác định'
      }
    }

    const healthBadgeStyle = (status?: string | null): string => {
      switch (String(status ?? '').trim().toLowerCase()) {
        case 'behind':
          return 'background:#fee2e2;color:#991b1b;'
        case 'at risk':
        case 'atrisk':
          return 'background:#fef3c7;color:#92400e;'
        case 'on track':
        case 'ontrack':
        case 'completed':
          return 'background:#dcfce7;color:#166534;'
        default:
          return 'background:#f1f5f9;color:#475569;'
      }
    }

    const filters = options?.filters
    const filterOpts = options?.filterOptions ?? overview.filterOptions
    const printScope: ReportPrintScope = options?.printScope ?? 'all'
    const activeTab: ReportTabKey = options?.activeTab ?? 'overview'
    const canViewDept = overview.canViewDepartmentSummary !== false

    const filterParts: string[] = []
    if (filters?.fromDate || filters?.toDate) {
      filterParts.push(
        `Thời gian: ${filters?.fromDate || '...'} đến ${filters?.toDate || '...'}`,
      )
    } else {
      filterParts.push('Thời gian: Tất cả')
    }
    if (filters?.departmentId) {
      const dept = filterOpts?.departments?.find((d) => d.id === filters.departmentId)
      filterParts.push(`Phòng ban: ${dept?.name || filters.departmentId}`)
    }
    if (filters?.projectId) {
      const proj = filterOpts?.projects?.find((p) => p.id === filters.projectId)
      filterParts.push(`Dự án: ${proj?.name || filters.projectId}`)
    }
    if (filters?.employeeId) {
      const emp = filterOpts?.employees?.find(
        (e) => e.id === filters.employeeId || e.userId === filters.employeeId,
      )
      filterParts.push(`Nhân viên: ${emp?.fullName || filters.employeeId}`)
    }

    const tabTitles: Record<ReportTabKey, string> = {
      overview: 'Tổng quan & Xu hướng',
      projects: 'Tiến độ dự án',
      employees: 'Hiệu suất nhân viên',
      departments: 'Tổng hợp phòng ban',
    }

    const reportHeading =
      printScope === 'current'
        ? `BÁO CÁO ${tabTitles[activeTab].toUpperCase()} — MH WORK`
        : 'BÁO CÁO TỔNG HỢP CÔNG VIỆC — MH WORK'

    const generatedTime = new Date(overview.generatedAt).toLocaleString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })

    const chartsHtml =
      options?.chartSnapshots && options.chartSnapshots.length > 0
        ? `<section class="section">
            <h2>Biểu đồ trực quan</h2>
            <div class="charts-grid">
              ${options.chartSnapshots
                .map(
                  (c) => `<div class="chart-box">
                    <div class="chart-title">${escapeXml(c.title)}</div>
                    <img src="${c.dataUrl}" alt="${escapeXml(c.title)}" />
                  </div>`,
                )
                .join('')}
            </div>
          </section>`
        : ''

    const showProjects = printScope === 'all' || activeTab === 'projects'
    const showEmployees = printScope === 'all' || activeTab === 'employees'
    const showDepartments =
      canViewDept && (printScope === 'all' || activeTab === 'departments')
    const showTrend =
      (printScope === 'all' || activeTab === 'overview') &&
      (overview.tasksOverTime?.points?.length ?? 0) > 0

    const totalProjDone = overview.projectProgress.reduce((s, p) => s + safeNumber(p.completedTasks), 0)
    const totalProjTasks = overview.projectProgress.reduce((s, p) => s + safeNumber(p.totalTasks), 0)
    const totalProjOverdue = overview.projectProgress.reduce((s, p) => s + safeNumber(p.overdueTasks), 0)
    const avgProjProgress =
      overview.projectProgress.length > 0
        ? Math.round(
            overview.projectProgress.reduce((s, p) => s + safeNumber(p.progress), 0) /
              overview.projectProgress.length,
          )
        : 0

    const totalEmpAssigned = overview.employeePerformance.reduce((s, e) => s + safeNumber(e.totalAssignedTasks), 0)
    const totalEmpDone = overview.employeePerformance.reduce((s, e) => s + safeNumber(e.completedTasks), 0)
    const totalEmpInProg = overview.employeePerformance.reduce((s, e) => s + safeNumber(e.inProgressTasks), 0)
    const totalEmpOverdue = overview.employeePerformance.reduce((s, e) => s + safeNumber(e.overdueTasks), 0)
    const avgEmpRate = totalEmpAssigned > 0 ? Math.round((totalEmpDone * 100) / totalEmpAssigned) : 0

    const totalDeptStaff = overview.departmentPerformance.reduce((s, d) => s + safeNumber(d.activeEmployeesCount), 0)
    const totalDeptProjects = overview.departmentPerformance.reduce((s, d) => s + safeNumber(d.totalProjects), 0)
    const totalDeptTasks = overview.departmentPerformance.reduce((s, d) => s + safeNumber(d.totalTasks), 0)
    const totalDeptDone = overview.departmentPerformance.reduce((s, d) => s + safeNumber(d.completedTasks), 0)
    const totalDeptOverdue = overview.departmentPerformance.reduce((s, d) => s + safeNumber(d.overdueTasks), 0)
    const avgDeptRate = totalDeptTasks > 0 ? Math.round((totalDeptDone * 100) / totalDeptTasks) : 0

    const html = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>${escapeXml(reportHeading)}</title>
  <style>
    @page { size: A4 landscape; margin: 12mm; }
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 20px; font-size: 12px; line-height: 1.45; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #1d4ed8; padding-bottom: 10px; margin-bottom: 14px; }
    .brand { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #1d4ed8; font-weight: bold; }
    h1 { font-size: 20px; margin: 3px 0 4px; color: #0f172a; }
    h2 { font-size: 14px; margin: 18px 0 8px; color: #1d4ed8; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; page-break-after: avoid; }
    .meta { color: #475569; font-size: 11.5px; }
    .scope-pill { display: inline-block; background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; border-radius: 999px; padding: 3px 10px; font-size: 11px; font-weight: bold; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; }
    .kpi-box { border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; background: #f8fafc; break-inside: avoid; }
    .kpi-label { font-size: 10.5px; text-transform: uppercase; color: #64748b; font-weight: bold; }
    .kpi-val { font-size: 20px; font-weight: bold; margin: 3px 0; color: #0f172a; }
    .kpi-sub { font-size: 11px; color: #475569; }
    .charts-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-bottom: 12px; }
    .chart-box { border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; background: #ffffff; break-inside: avoid; text-align: center; }
    .chart-title { font-weight: bold; font-size: 12px; color: #1e293b; margin-bottom: 6px; text-align: left; }
    .chart-box img { max-width: 100%; max-height: 230px; object-fit: contain; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 11.5px; }
    thead { display: table-header-group; }
    tr { break-inside: avoid; page-break-inside: avoid; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
    th { background: #eff6ff; font-weight: bold; color: #1e3a8a; }
    tfoot td { background: #f1f5f9; font-weight: bold; }
    .text-center { text-align: center; }
    .badge { display: inline-block; padding: 2px 7px; border-radius: 999px; font-size: 10.5px; font-weight: bold; }
    .text-danger { color: #dc2626; font-weight: bold; }
    .signatures { display: grid; grid-template-columns: repeat(2, 1fr); gap: 40px; margin-top: 26px; break-inside: avoid; text-align: center; }
    .sig-role { font-weight: bold; color: #1e293b; margin-bottom: 48px; }
    .sig-note { color: #64748b; font-size: 11px; font-style: italic; }
    @media print {
      body { margin: 0; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">MH Work · Hệ thống Quản lý Công việc Doanh nghiệp</div>
      <h1>${escapeXml(reportHeading)}</h1>
      <div class="meta">Thời điểm trích xuất: ${escapeXml(generatedTime)} (UTC+7) · Bộ lọc: ${escapeXml(filterParts.join(' | '))}</div>
    </div>
    <div>
      <span class="scope-pill">Phạm vi: ${escapeXml(overview.scopeLabel || 'Toàn công ty')}</span>
    </div>
  </div>

  <div class="kpi-grid">
    <div class="kpi-box">
      <div class="kpi-label">Tổng số dự án</div>
      <div class="kpi-val">${safeNumber(overview.kpiSummary.totalProjects)}</div>
      <div class="kpi-sub">${safeNumber(overview.kpiSummary.onTrackProjects)} đúng tiến độ · ${safeNumber(overview.kpiSummary.atRiskProjects)} nguy cơ · ${safeNumber(overview.kpiSummary.behindProjects)} trễ</div>
    </div>
    <div class="kpi-box">
      <div class="kpi-label">Tỷ lệ hoàn thành chung</div>
      <div class="kpi-val" style="color:#16a34a">${safeNumber(overview.kpiSummary.overallCompletionRate)}%</div>
      <div class="kpi-sub">${safeNumber(overview.kpiSummary.completedTasks)} / ${safeNumber(overview.kpiSummary.totalTasks)} công việc</div>
    </div>
    <div class="kpi-box">
      <div class="kpi-label">Đang thực hiện & chờ duyệt</div>
      <div class="kpi-val" style="color:#2563eb">${safeNumber(overview.kpiSummary.inProgressTasks)}</div>
      <div class="kpi-sub">Công việc đang xử lý</div>
    </div>
    <div class="kpi-box">
      <div class="kpi-label">Công việc quá hạn</div>
      <div class="kpi-val" style="color:${safeNumber(overview.kpiSummary.overdueTasks) > 0 ? '#dc2626' : '#16a34a'}">${safeNumber(overview.kpiSummary.overdueTasks)}</div>
      <div class="kpi-sub">Tính theo ngày Việt Nam (UTC+7)</div>
    </div>
  </div>

  ${chartsHtml}

  ${
    showProjects
      ? `<h2>Tiến độ Dự án (${overview.projectProgress.length} dự án)</h2>
  <table>
    <thead>
      <tr>
        <th>Mã dự án</th>
        <th>Tên dự án</th>
        <th>Phòng ban</th>
        <th>Quản lý dự án</th>
        <th class="text-center">Hoàn thành / Tổng</th>
        <th class="text-center">Quá hạn</th>
        <th class="text-center">Tiến độ</th>
        <th class="text-center">Tình trạng</th>
      </tr>
    </thead>
    <tbody>
      ${
        overview.projectProgress.length === 0
          ? '<tr><td colspan="8" class="text-center">Không có dữ liệu dự án phù hợp.</td></tr>'
          : overview.projectProgress
              .map(
                (p) => `<tr>
        <td>${escapeXml(p.projectCode)}</td>
        <td><strong>${escapeXml(p.projectName)}</strong></td>
        <td>${escapeXml(p.departmentName)}</td>
        <td>${escapeXml(p.managerName)}</td>
        <td class="text-center">${safeNumber(p.completedTasks)} / ${safeNumber(p.totalTasks)}</td>
        <td class="text-center ${safeNumber(p.overdueTasks) > 0 ? 'text-danger' : ''}">${safeNumber(p.overdueTasks)}</td>
        <td class="text-center"><strong>${safeNumber(p.progress)}%</strong></td>
        <td class="text-center"><span class="badge" style="${healthBadgeStyle(p.healthStatus)}">${escapeXml(formatHealthLabel(p.healthStatus))}</span></td>
      </tr>`,
              )
              .join('')
      }
    </tbody>
    <tfoot>
      <tr>
        <td colspan="4">TỔNG CỘNG / TRUNG BÌNH</td>
        <td class="text-center">${totalProjDone} / ${totalProjTasks}</td>
        <td class="text-center">${totalProjOverdue}</td>
        <td class="text-center">${avgProjProgress}%</td>
        <td class="text-center">${overview.projectProgress.length} dự án</td>
      </tr>
    </tfoot>
  </table>`
      : ''
  }

  ${
    showEmployees
      ? `<h2>Hiệu suất Nhân viên (${overview.employeePerformance.length} nhân sự)</h2>
  <table>
    <thead>
      <tr>
        <th>Mã NV</th>
        <th>Họ và tên</th>
        <th>Phòng ban</th>
        <th class="text-center">Hoàn thành / Được giao</th>
        <th class="text-center">Đang làm</th>
        <th class="text-center">Quá hạn</th>
        <th class="text-center">Tỷ lệ hoàn thành</th>
        <th class="text-center">Đánh giá</th>
      </tr>
    </thead>
    <tbody>
      ${
        overview.employeePerformance.length === 0
          ? '<tr><td colspan="8" class="text-center">Không có dữ liệu nhân viên phù hợp.</td></tr>'
          : overview.employeePerformance
              .map(
                (e) => `<tr>
        <td>${escapeXml(e.employeeCode)}</td>
        <td><strong>${escapeXml(e.fullName)}</strong></td>
        <td>${escapeXml(e.departmentName)}</td>
        <td class="text-center">${safeNumber(e.completedTasks)} / ${safeNumber(e.totalAssignedTasks)}</td>
        <td class="text-center">${safeNumber(e.inProgressTasks)}</td>
        <td class="text-center ${safeNumber(e.overdueTasks) > 0 ? 'text-danger' : ''}">${safeNumber(e.overdueTasks)}</td>
        <td class="text-center"><strong>${safeNumber(e.completionRate)}%</strong></td>
        <td class="text-center">${escapeXml(e.evaluation)}</td>
      </tr>`,
              )
              .join('')
      }
    </tbody>
    <tfoot>
      <tr>
        <td colspan="3">TỔNG CỘNG</td>
        <td class="text-center">${totalEmpDone} / ${totalEmpAssigned}</td>
        <td class="text-center">${totalEmpInProg}</td>
        <td class="text-center">${totalEmpOverdue}</td>
        <td class="text-center">${avgEmpRate}%</td>
        <td class="text-center">${overview.employeePerformance.length} nhân sự</td>
      </tr>
    </tfoot>
  </table>`
      : ''
  }

  ${
    showDepartments
      ? `<h2>Tổng hợp theo Phòng ban (${overview.departmentPerformance.length} phòng ban)</h2>
  <table>
    <thead>
      <tr>
        <th>Mã PB</th>
        <th>Tên phòng ban</th>
        <th class="text-center">Nhân sự</th>
        <th class="text-center">Số dự án</th>
        <th class="text-center">Hoàn thành / Tổng việc</th>
        <th class="text-center">Quá hạn</th>
        <th class="text-center">Tỷ lệ hoàn thành</th>
      </tr>
    </thead>
    <tbody>
      ${
        overview.departmentPerformance.length === 0
          ? '<tr><td colspan="7" class="text-center">Chưa có dữ liệu phòng ban.</td></tr>'
          : overview.departmentPerformance
              .map(
                (d) => `<tr>
        <td>${escapeXml(d.departmentCode)}</td>
        <td><strong>${escapeXml(d.departmentName)}</strong></td>
        <td class="text-center">${safeNumber(d.activeEmployeesCount)}</td>
        <td class="text-center">${safeNumber(d.totalProjects)}</td>
        <td class="text-center">${safeNumber(d.completedTasks)} / ${safeNumber(d.totalTasks)}</td>
        <td class="text-center ${safeNumber(d.overdueTasks) > 0 ? 'text-danger' : ''}">${safeNumber(d.overdueTasks)}</td>
        <td class="text-center"><strong>${safeNumber(d.completionRate)}%</strong></td>
      </tr>`,
              )
              .join('')
      }
    </tbody>
    <tfoot>
      <tr>
        <td colspan="2">TỔNG CỘNG</td>
        <td class="text-center">${totalDeptStaff}</td>
        <td class="text-center">${totalDeptProjects}</td>
        <td class="text-center">${totalDeptDone} / ${totalDeptTasks}</td>
        <td class="text-center">${totalDeptOverdue}</td>
        <td class="text-center">${avgDeptRate}%</td>
      </tr>
    </tfoot>
  </table>`
      : ''
  }

  ${
    showTrend
      ? `<h2>Xu hướng công việc theo thời gian (${escapeXml(overview.tasksOverTime.rangeLabel)})</h2>
  <table>
    <thead>
      <tr>
        <th>Kỳ báo cáo</th>
        <th class="text-center">Công việc tạo mới</th>
        <th class="text-center">Công việc hoàn thành</th>
        <th class="text-center">Công việc quá hạn</th>
      </tr>
    </thead>
    <tbody>
      ${overview.tasksOverTime.points
        .map(
          (pt) => `<tr>
        <td><strong>${escapeXml(pt.label)}</strong></td>
        <td class="text-center">${safeNumber(pt.createdCount)}</td>
        <td class="text-center">${safeNumber(pt.completedCount)}</td>
        <td class="text-center ${safeNumber(pt.overdueCount) > 0 ? 'text-danger' : ''}">${safeNumber(pt.overdueCount)}</td>
      </tr>`,
        )
        .join('')}
    </tbody>
  </table>`
      : ''
  }

  <div class="signatures">
    <div>
      <div class="sig-role">Người lập báo cáo</div>
      <div class="sig-note">(Ký và ghi rõ họ tên)</div>
    </div>
    <div>
      <div class="sig-role">Quản lý phê duyệt</div>
      <div class="sig-note">(Ký và ghi rõ họ tên)</div>
    </div>
  </div>
</body>
</html>`

    win.document.open()
    win.document.write(html)
    win.document.close()
    win.focus()
    window.setTimeout(() => {
      try {
        win.focus()
        win.print()
      } catch {
        // Ignore if user closed print window early
      }
    }, 300)
  },
}
