import React, { useEffect, useRef, useState } from 'react'
import {
  CAlert,
  CButton,
  CCard,
  CCardBody,
  CCol,
  CRow,
  CSpinner,
} from '@coreui/react'
import toast from 'react-hot-toast'
import { getHttpErrorMessage } from 'src/api/authApi'
import { authStorage } from 'src/services/authStorage'
import { reportService } from 'src/services/reportService'
import {
  ReportChartSnapshot,
  ReportFilterOptionsDto,
  ReportFilterParams,
  ReportOverviewDto,
  ReportPrintScope,
  ReportTabKey,
} from 'src/types/reports'

import DepartmentPerformanceCard from './components/DepartmentPerformanceCard'
import EmployeePerformanceCard from './components/EmployeePerformanceCard'
import ProjectProgressCard from './components/ProjectProgressCard'
import {
  DepartmentChartsSection,
  EmployeeChartsSection,
  OverviewChartsSection,
  ProjectChartsSection,
} from './components/ReportsCharts'
import ReportsFilters from './components/ReportsFilters'
import ReportsHeader from './components/ReportsHeader'
import ReportsKpiCards from './components/ReportsKpiCards'
import ReportsTabs from './components/ReportsTabs'

const EMPTY_OPTIONS: ReportFilterOptionsDto = {
  departments: [],
  projects: [],
  employees: [],
}

const Reports: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ReportTabKey>('overview')
  const [filters, setFilters] = useState<ReportFilterParams>({})
  const [reloadKey, setReloadKey] = useState(0)
  const [showCharts, setShowCharts] = useState<boolean>(true)

  const [overview, setOverview] = useState<ReportOverviewDto | null>(null)
  const [filterOptions, setFilterOptions] =
    useState<ReportFilterOptionsDto>(EMPTY_OPTIONS)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [exporting, setExporting] = useState<boolean>(false)

  const contentRef = useRef<HTMLDivElement | null>(null)
  const canExport = authStorage.hasPermission('REPORT.EXPORT')

  useEffect(() => {
    let ignore = false

    const loadOverview = async () => {
      if (
        filters.fromDate &&
        filters.toDate &&
        filters.fromDate > filters.toDate
      ) {
        setError('Ngày bắt đầu không được lớn hơn ngày kết thúc.')
        setLoading(false)
        return
      }

      setLoading(true)
      setError(null)

      try {
        const data = await reportService.getOverview(filters)
        if (ignore) return

        setOverview(data)
        if (data.filterOptions) {
          setFilterOptions(data.filterOptions)
        }
        if (data.canViewDepartmentSummary === false && activeTab === 'departments') {
          setActiveTab('overview')
        }
      } catch (err) {
        if (ignore) return
        setError(
          getHttpErrorMessage(err, '') ||
            (err instanceof Error && err.message) ||
            'Không thể tải dữ liệu báo cáo. Vui lòng thử lại.',
        )
      } finally {
        if (!ignore) setLoading(false)
      }
    }

    void loadOverview()

    return () => {
      ignore = true
    }
  }, [filters, reloadKey])

  const captureVisibleChartSnapshots = (): ReportChartSnapshot[] => {
    if (!contentRef.current) return []
    const boxes = contentRef.current.querySelectorAll<HTMLElement>(
      '[data-report-chart-title]',
    )
    const snapshots: ReportChartSnapshot[] = []
    boxes.forEach((box) => {
      const title = box.getAttribute('data-report-chart-title') || 'Biểu đồ'
      const canvas = box.querySelector('canvas')
      if (!canvas) return
      try {
        const dataUrl = canvas.toDataURL('image/png')
        if (dataUrl && dataUrl.startsWith('data:image/png')) {
          snapshots.push({ title, dataUrl })
        }
      } catch {
        // Ignore tainted canvas errors
      }
    })
    return snapshots
  }

  const handleRefresh = () => {
    setReloadKey((k) => k + 1)
  }

  const handleResetFilters = () => {
    setFilters({})
  }

  const handleExportExcel = async () => {
    if (!overview) return
    setExporting(true)
    try {
      await reportService.exportExcel(filters)
      toast.success('Đã xuất báo cáo Excel (.xlsx) thành công!')
    } catch (err) {
      toast.error(
        getHttpErrorMessage(err, '') ||
          (err instanceof Error && err.message) ||
          'Không thể xuất báo cáo Excel.',
      )
    } finally {
      setExporting(false)
    }
  }

  const handleExportCsv = async () => {
    if (!overview) return
    setExporting(true)
    try {
      await reportService.exportCsv(filters)
      toast.success('Đã xuất báo cáo CSV thành công!')
    } catch (err) {
      toast.error(
        getHttpErrorMessage(err, '') ||
          (err instanceof Error && err.message) ||
          'Không thể xuất báo cáo CSV.',
      )
    } finally {
      setExporting(false)
    }
  }

  const handlePrintPdf = (printScope: ReportPrintScope) => {
    if (!overview) return
    try {
      const chartSnapshots = showCharts ? captureVisibleChartSnapshots() : []
      reportService.exportPdfPrintView(overview, {
        filters,
        filterOptions,
        activeTab,
        printScope,
        chartSnapshots,
      })
    } catch (err) {
      toast.error(
        (err instanceof Error && err.message) || 'Không thể mở bản in PDF.',
      )
    }
  }

  const canViewDepartmentSummary = overview?.canViewDepartmentSummary !== false

  return (
    <>
      <ReportsHeader
        loading={loading}
        exporting={exporting}
        canExport={canExport}
        showCharts={showCharts}
        scopeLabel={overview?.scopeLabel}
        generatedAt={overview?.generatedAt}
        onToggleCharts={() => setShowCharts((prev) => !prev)}
        onRefresh={handleRefresh}
        onExportExcel={handleExportExcel}
        onExportCsv={handleExportCsv}
        onPrintPdf={handlePrintPdf}
      />

      {overview && <ReportsKpiCards kpi={overview.kpiSummary} />}

      <ReportsTabs
        activeTab={activeTab}
        canViewDepartmentSummary={canViewDepartmentSummary}
        onTabChange={setActiveTab}
      />

      <ReportsFilters
        activeTab={activeTab}
        filters={filters}
        options={filterOptions}
        canViewDepartmentSummary={canViewDepartmentSummary}
        onChange={setFilters}
        onReset={handleResetFilters}
      />

      {error && (
        <CAlert
          color="danger"
          className="d-flex justify-content-between align-items-center mb-4"
        >
          <span>{error}</span>
          <CButton
            color="danger"
            variant="outline"
            size="sm"
            onClick={handleRefresh}
          >
            Thử lại
          </CButton>
        </CAlert>
      )}

      {loading && !overview && (
        <CCard className="shadow-sm border-0 mb-4">
          <CCardBody className="py-5 text-center">
            <CSpinner color="primary" />
            <div className="text-muted mt-3">
              Đang tổng hợp số liệu báo cáo...
            </div>
          </CCardBody>
        </CCard>
      )}

      {overview && (
        <div ref={contentRef}>
          {activeTab === 'overview' && (
            <OverviewChartsSection
              overview={overview}
              showCharts={showCharts}
            />
          )}

          {activeTab === 'projects' && (
            <>
              {showCharts && (
                <ProjectChartsSection items={overview.projectProgress} />
              )}
              <CRow className="mb-4">
                <CCol xs={12}>
                  <ProjectProgressCard items={overview.projectProgress} expanded />
                </CCol>
              </CRow>
            </>
          )}

          {activeTab === 'employees' && (
            <>
              {showCharts && (
                <EmployeeChartsSection items={overview.employeePerformance} />
              )}
              <CRow className="mb-4">
                <CCol xs={12}>
                  <EmployeePerformanceCard
                    items={overview.employeePerformance}
                    expanded
                  />
                </CCol>
              </CRow>
            </>
          )}

          {activeTab === 'departments' && canViewDepartmentSummary && (
            <>
              {showCharts && (
                <DepartmentChartsSection items={overview.departmentPerformance} />
              )}
              <CRow className="mb-4">
                <CCol xs={12}>
                  <DepartmentPerformanceCard
                    items={overview.departmentPerformance}
                    expanded
                  />
                </CCol>
              </CRow>
            </>
          )}
        </div>
      )}
    </>
  )
}

export default Reports
