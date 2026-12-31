import React from 'react'
import {
  CBadge,
  CCard,
  CCardBody,
  CCardHeader,
  CCol,
  CRow,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react'
import { CChartBar, CChartDoughnut, CChartLine } from '@coreui/react-chartjs'
import {
  DepartmentPerformanceReportItemDto,
  EmployeePerformanceReportItemDto,
  ProjectProgressReportItemDto,
  ReportOverviewDto,
} from 'src/types/reports'

function truncateLabel(value: string, maxLen = 22): string {
  const clean = value.trim()
  if (clean.length <= maxLen) return clean
  return `${clean.slice(0, maxLen - 1)}…`
}

function healthBarColor(status?: string | null): string {
  switch (String(status ?? '').trim().toLowerCase()) {
    case 'behind':
      return '#dc2626'
    case 'at risk':
    case 'atrisk':
      return '#f59e0b'
    case 'completed':
      return '#059669'
    case 'cancelled':
      return '#94a3b8'
    default:
      return '#2563eb'
  }
}

export const OverviewChartsSection: React.FC<{
  overview: ReportOverviewDto
  showCharts?: boolean
}> = ({ overview, showCharts = true }) => {
  const { tasksOverTime, kpiSummary } = overview
  const points = tasksOverTime.points ?? []
  const labels = points.map((p) => p.label)
  const createdSeries = points.map((p) => p.createdCount)
  const completedSeries = points.map((p) => p.completedCount)
  const overdueSeries = points.map((p) => p.overdueCount)

  const totalHealth =
    kpiSummary.onTrackProjects +
    kpiSummary.atRiskProjects +
    kpiSummary.behindProjects

  return (
    <>
      {showCharts && (
      <CRow className="g-4 mb-4">
        <CCol xs={12} lg={8}>
          <CCard className="shadow-sm border-0 h-100">
            <CCardHeader className="bg-white d-flex justify-content-between align-items-center flex-wrap gap-2">
              <strong>Xu hướng công việc theo thời gian</strong>
              <CBadge color="light" className="text-dark border">
                {tasksOverTime.rangeLabel || 'Tất cả thời gian'}
              </CBadge>
            </CCardHeader>
            <CCardBody>
              {points.length === 0 ? (
                <div className="py-5 text-center text-muted">
                  Chưa có dữ liệu xu hướng trong khoảng thời gian đã chọn.
                </div>
              ) : (
                <div
                  className="chart-container-responsive"
                  data-report-chart-title="Xu hướng công việc theo thời gian"
                  style={{ position: 'relative', width: '100%', height: 320 }}
                >
                  <CChartLine
                    style={{ width: '100%', height: '100%' }}
                    data={{
                      labels,
                      datasets: [
                        {
                          label: 'Tạo mới',
                          backgroundColor: 'rgba(37, 99, 235, 0.10)',
                          borderColor: '#2563eb',
                          pointBackgroundColor: '#2563eb',
                          tension: 0.3,
                          fill: true,
                          data: createdSeries,
                        },
                        {
                          label: 'Hoàn thành',
                          backgroundColor: 'rgba(22, 163, 74, 0.10)',
                          borderColor: '#16a34a',
                          pointBackgroundColor: '#16a34a',
                          tension: 0.3,
                          fill: true,
                          data: completedSeries,
                        },
                        {
                          label: 'Quá hạn',
                          backgroundColor: 'transparent',
                          borderColor: '#dc2626',
                          pointBackgroundColor: '#dc2626',
                          borderDash: [5, 5],
                          tension: 0.3,
                          data: overdueSeries,
                        },
                      ],
                    }}
                    options={{
                      maintainAspectRatio: false,
                      plugins: {
                        legend: { position: 'top' },
                      },
                      scales: {
                        y: {
                          beginAtZero: true,
                          ticks: { precision: 0 },
                        },
                      },
                    }}
                  />
                </div>
              )}
            </CCardBody>
          </CCard>
        </CCol>

        <CCol xs={12} lg={4}>
          <CCard className="shadow-sm border-0 h-100">
            <CCardHeader className="bg-white d-flex justify-content-between align-items-center">
              <strong>Sức khỏe danh mục dự án</strong>
              <CBadge color="light" className="text-dark border">
                {kpiSummary.totalProjects} dự án
              </CBadge>
            </CCardHeader>
            <CCardBody className="d-flex flex-column justify-content-between">
              {totalHealth === 0 ? (
                <div className="py-5 text-center text-muted">
                  Chưa có dự án đang hoạt động để phân tích sức khỏe.
                </div>
              ) : (
                <div
                  className="chart-container-responsive"
                  data-report-chart-title="Phân bố sức khỏe dự án"
                  style={{ position: 'relative', width: '100%', height: 240 }}
                >
                  <CChartDoughnut
                    style={{ width: '100%', height: '100%' }}
                    data={{
                      labels: ['Đúng tiến độ', 'Nguy cơ trễ', 'Trễ tiến độ'],
                      datasets: [
                        {
                          data: [
                            kpiSummary.onTrackProjects,
                            kpiSummary.atRiskProjects,
                            kpiSummary.behindProjects,
                          ],
                          backgroundColor: ['#16a34a', '#f59e0b', '#dc2626'],
                          borderWidth: 2,
                          borderColor: '#ffffff',
                        },
                      ],
                    }}
                    options={{
                      maintainAspectRatio: false,
                      plugins: {
                        legend: { position: 'bottom' },
                      },
                    }}
                  />
                </div>
              )}

              <div className="d-flex justify-content-around text-center border-top pt-3 mt-3 small">
                <div>
                  <div className="fw-bold text-success fs-5">
                    {kpiSummary.onTrackProjects}
                  </div>
                  <div className="text-muted">Đúng tiến độ</div>
                </div>
                <div>
                  <div className="fw-bold text-warning fs-5">
                    {kpiSummary.atRiskProjects}
                  </div>
                  <div className="text-muted">Nguy cơ trễ</div>
                </div>
                <div>
                  <div className="fw-bold text-danger fs-5">
                    {kpiSummary.behindProjects}
                  </div>
                  <div className="text-muted">Trễ tiến độ</div>
                </div>
              </div>
            </CCardBody>
          </CCard>
        </CCol>
      </CRow>
      )}

      {points.length > 0 && (
        <CCard className="shadow-sm border-0 mb-4 overflow-hidden">
          <CCardHeader className="bg-white d-flex justify-content-between align-items-center">
            <strong>Chi tiết khối lượng công việc theo từng kỳ</strong>
            <CBadge color="light" className="text-dark border">
              {points.length} kỳ
            </CBadge>
          </CCardHeader>
          <CCardBody className="p-0">
            <CTable hover responsive className="mb-0 align-middle">
              <CTableHead color="light">
                <CTableRow>
                  <CTableHeaderCell>Kỳ báo cáo</CTableHeaderCell>
                  <CTableHeaderCell className="text-center">
                    Tạo mới
                  </CTableHeaderCell>
                  <CTableHeaderCell className="text-center">
                    Hoàn thành
                  </CTableHeaderCell>
                  <CTableHeaderCell className="text-center">
                    Quá hạn
                  </CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {points.map((pt) => (
                  <CTableRow key={pt.periodKey + pt.label}>
                    <CTableDataCell className="fw-semibold">
                      {pt.label}
                    </CTableDataCell>
                    <CTableDataCell className="text-center">
                      <CBadge color="primary">{pt.createdCount}</CBadge>
                    </CTableDataCell>
                    <CTableDataCell className="text-center">
                      <CBadge color="success">{pt.completedCount}</CBadge>
                    </CTableDataCell>
                    <CTableDataCell className="text-center">
                      {pt.overdueCount > 0 ? (
                        <CBadge color="danger">{pt.overdueCount}</CBadge>
                      ) : (
                        <span className="text-muted">0</span>
                      )}
                    </CTableDataCell>
                  </CTableRow>
                ))}
              </CTableBody>
            </CTable>
          </CCardBody>
        </CCard>
      )}
    </>
  )
}

export const ProjectChartsSection: React.FC<{
  items: ProjectProgressReportItemDto[]
}> = ({ items }) => {
  if (items.length === 0) return null

  const topItems = [...items]
    .sort((a, b) => b.totalTasks - a.totalTasks || b.progress - a.progress)
    .slice(0, 10)

  const labels = topItems.map((p) => truncateLabel(p.projectName))
  const progressData = topItems.map((p) => p.progress)
  const progressColors = topItems.map((p) => healthBarColor(p.healthStatus))

  const completedData = topItems.map((p) => p.completedTasks)
  const inProgressData = topItems.map((p) => p.inProgressTasks)
  const overdueData = topItems.map((p) => p.overdueTasks)
  const remainingData = topItems.map((p) =>
    Math.max(0, p.totalTasks - p.completedTasks - p.inProgressTasks - p.overdueTasks),
  )

  const chartHeight = Math.max(260, topItems.length * 34)

  return (
    <CRow className="g-4 mb-4">
      <CCol xs={12} lg={6}>
        <CCard className="shadow-sm border-0 h-100">
          <CCardHeader className="bg-white d-flex justify-content-between align-items-center">
            <strong>So sánh tiến độ dự án (%)</strong>
            <CBadge color="light" className="text-dark border">
              Top {topItems.length} dự án
            </CBadge>
          </CCardHeader>
          <CCardBody>
            <div
              className="chart-container-responsive"
              data-report-chart-title="So sánh tiến độ dự án (%)"
              style={{ position: 'relative', width: '100%', height: chartHeight }}
            >
              <CChartBar
                style={{ width: '100%', height: '100%' }}
                data={{
                  labels,
                  datasets: [
                    {
                      label: 'Tiến độ (%)',
                      data: progressData,
                      backgroundColor: progressColors,
                      borderRadius: 6,
                    },
                  ],
                }}
                options={{
                  indexAxis: 'y',
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { display: false },
                  },
                  scales: {
                    x: {
                      beginAtZero: true,
                      max: 100,
                      ticks: {
                        callback: (value) => `${value}%`,
                      },
                    },
                  },
                }}
              />
            </div>
          </CCardBody>
        </CCard>
      </CCol>

      <CCol xs={12} lg={6}>
        <CCard className="shadow-sm border-0 h-100">
          <CCardHeader className="bg-white d-flex justify-content-between align-items-center">
            <strong>Cơ cấu công việc theo dự án</strong>
            <CBadge color="light" className="text-dark border">
              Hoàn thành / Đang làm / Quá hạn
            </CBadge>
          </CCardHeader>
          <CCardBody>
            <div
              className="chart-container-responsive"
              data-report-chart-title="Cơ cấu công việc theo dự án"
              style={{ position: 'relative', width: '100%', height: chartHeight }}
            >
              <CChartBar
                style={{ width: '100%', height: '100%' }}
                data={{
                  labels,
                  datasets: [
                    {
                      label: 'Hoàn thành',
                      data: completedData,
                      backgroundColor: '#16a34a',
                    },
                    {
                      label: 'Đang thực hiện',
                      data: inProgressData,
                      backgroundColor: '#2563eb',
                    },
                    {
                      label: 'Quá hạn',
                      data: overdueData,
                      backgroundColor: '#dc2626',
                    },
                    {
                      label: 'Chờ làm',
                      data: remainingData,
                      backgroundColor: '#cbd5e1',
                    },
                  ],
                }}
                options={{
                  indexAxis: 'y',
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { position: 'top' },
                  },
                  scales: {
                    x: {
                      stacked: true,
                      beginAtZero: true,
                      ticks: { precision: 0 },
                    },
                    y: {
                      stacked: true,
                    },
                  },
                }}
              />
            </div>
          </CCardBody>
        </CCard>
      </CCol>
    </CRow>
  )
}

export const EmployeeChartsSection: React.FC<{
  items: EmployeePerformanceReportItemDto[]
}> = ({ items }) => {
  if (items.length === 0) return null

  const topEmployees = [...items]
    .sort((a, b) => b.totalAssignedTasks - a.totalAssignedTasks || b.completionRate - a.completionRate)
    .slice(0, 10)

  const labels = topEmployees.map((e) => truncateLabel(e.fullName, 20))
  const chartHeight = Math.max(260, topEmployees.length * 34)

  const evalBuckets = {
    excellent: 0,
    good: 0,
    fair: 0,
    attention: 0,
    unassigned: 0,
  }

  for (const emp of items) {
    const ev = emp.evaluation.toLowerCase()
    if (ev.includes('chưa giao')) evalBuckets.unassigned++
    else if (ev.includes('xuất sắc')) evalBuckets.excellent++
    else if (ev.includes('tốt')) evalBuckets.good++
    else if (ev.includes('khá')) evalBuckets.fair++
    else evalBuckets.attention++
  }

  return (
    <CRow className="g-4 mb-4">
      <CCol xs={12} lg={8}>
        <CCard className="shadow-sm border-0 h-100">
          <CCardHeader className="bg-white d-flex justify-content-between align-items-center">
            <strong>Khối lượng & kết quả công việc theo nhân viên</strong>
            <CBadge color="light" className="text-dark border">
              Top {topEmployees.length} nhân sự
            </CBadge>
          </CCardHeader>
          <CCardBody>
            <div
              className="chart-container-responsive"
              data-report-chart-title="Khối lượng công việc theo nhân viên"
              style={{ position: 'relative', width: '100%', height: chartHeight }}
            >
              <CChartBar
                style={{ width: '100%', height: '100%' }}
                data={{
                  labels,
                  datasets: [
                    {
                      label: 'Hoàn thành',
                      data: topEmployees.map((e) => e.completedTasks),
                      backgroundColor: '#16a34a',
                    },
                    {
                      label: 'Đang thực hiện',
                      data: topEmployees.map((e) => e.inProgressTasks),
                      backgroundColor: '#2563eb',
                    },
                    {
                      label: 'Quá hạn',
                      data: topEmployees.map((e) => e.overdueTasks),
                      backgroundColor: '#dc2626',
                    },
                  ],
                }}
                options={{
                  indexAxis: 'y',
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { position: 'top' },
                  },
                  scales: {
                    x: {
                      stacked: true,
                      beginAtZero: true,
                      ticks: { precision: 0 },
                    },
                    y: {
                      stacked: true,
                    },
                  },
                }}
              />
            </div>
          </CCardBody>
        </CCard>
      </CCol>

      <CCol xs={12} lg={4}>
        <CCard className="shadow-sm border-0 h-100">
          <CCardHeader className="bg-white d-flex justify-content-between align-items-center">
            <strong>Phân bố xếp loại nhân sự</strong>
            <CBadge color="light" className="text-dark border">
              {items.length} nhân sự
            </CBadge>
          </CCardHeader>
          <CCardBody className="d-flex flex-column justify-content-center">
            <div
              className="chart-container-responsive"
              data-report-chart-title="Phân bố xếp loại nhân sự"
              style={{ position: 'relative', width: '100%', height: 260 }}
            >
              <CChartDoughnut
                style={{ width: '100%', height: '100%' }}
                data={{
                  labels: ['Xuất sắc', 'Tốt', 'Khá', 'Cần chú ý', 'Chưa giao việc'],
                  datasets: [
                    {
                      data: [
                        evalBuckets.excellent,
                        evalBuckets.good,
                        evalBuckets.fair,
                        evalBuckets.attention,
                        evalBuckets.unassigned,
                      ],
                      backgroundColor: [
                        '#059669',
                        '#22c55e',
                        '#f59e0b',
                        '#dc2626',
                        '#94a3b8',
                      ],
                      borderWidth: 2,
                      borderColor: '#ffffff',
                    },
                  ],
                }}
                options={{
                  maintainAspectRatio: false,
                  plugins: {
                    legend: { position: 'bottom' },
                  },
                }}
              />
            </div>
          </CCardBody>
        </CCard>
      </CCol>
    </CRow>
  )
}

export const DepartmentChartsSection: React.FC<{
  items: DepartmentPerformanceReportItemDto[]
}> = ({ items }) => {
  if (items.length === 0) return null

  const labels = items.map((d) => truncateLabel(d.departmentName, 20))

  return (
    <CCard className="shadow-sm border-0 mb-4">
      <CCardHeader className="bg-white d-flex justify-content-between align-items-center">
        <strong>So sánh khối lượng & kết quả giữa các phòng ban</strong>
        <CBadge color="light" className="text-dark border">
          {items.length} phòng ban
        </CBadge>
      </CCardHeader>
      <CCardBody>
        <div
          className="chart-container-responsive"
          data-report-chart-title="So sánh hiệu suất giữa các phòng ban"
          style={{ position: 'relative', width: '100%', height: 320 }}
        >
          <CChartBar
            style={{ width: '100%', height: '100%' }}
            data={{
              labels,
              datasets: [
                {
                  label: 'Tổng công việc',
                  data: items.map((d) => d.totalTasks),
                  backgroundColor: '#2563eb',
                  borderRadius: 4,
                },
                {
                  label: 'Đã hoàn thành',
                  data: items.map((d) => d.completedTasks),
                  backgroundColor: '#16a34a',
                  borderRadius: 4,
                },
                {
                  label: 'Quá hạn',
                  data: items.map((d) => d.overdueTasks),
                  backgroundColor: '#dc2626',
                  borderRadius: 4,
                },
              ],
            }}
            options={{
              maintainAspectRatio: false,
              plugins: {
                legend: { position: 'top' },
              },
              scales: {
                y: {
                  beginAtZero: true,
                  ticks: { precision: 0 },
                },
              },
            }}
          />
        </div>
      </CCardBody>
    </CCard>
  )
}
