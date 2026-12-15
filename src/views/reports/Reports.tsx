import React, { useEffect, useState } from 'react'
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
import { reportService } from 'src/services/reportService'
import {
  ReportFilterOptionsDto,
  ReportFilterParams,
  ReportOverviewDto,
  ReportTabKey,
} from 'src/types/reports'

import DepartmentPerformanceCard from './components/DepartmentPerformanceCard'
import EmployeePerformanceCard from './components/EmployeePerformanceCard'
import ProjectProgressCard from './components/ProjectProgressCard'
import ReportsFilters from './components/ReportsFilters'
import ReportsHeader from './components/ReportsHeader'
import ReportsTabs from './components/ReportsTabs'

const EMPTY_OPTIONS: ReportFilterOptionsDto = {
  departments: [],
  projects: [],
  employees: [],
}

const Reports: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ReportTabKey>('projects')
  const [filters, setFilters] = useState<ReportFilterParams>({})
  const [reloadKey, setReloadKey] = useState(0)

  const [overview, setOverview] = useState<ReportOverviewDto | null>(null)
  const [filterOptions, setFilterOptions] =
    useState<ReportFilterOptionsDto>(EMPTY_OPTIONS)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [exporting, setExporting] = useState<boolean>(false)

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

  const handleRefresh = () => {
    setReloadKey((k) => k + 1)
  }

  const handleResetFilters = () => {
    setFilters({})
  }

  const handlePrint = () => {
    window.print()
  }

  const handleExportExcel = async () => {
    if (!overview) return
    setExporting(true)
    try {
      await reportService.exportExcel(filters, overview)
      toast.success('Đã xuất báo cáo Excel thành công!')
    } catch (err) {
      toast.error(
        (err instanceof Error && err.message) || 'Không thể xuất báo cáo Excel.',
      )
    } finally {
      setExporting(false)
    }
  }

  const handleExportPdf = () => {
    if (!overview) {
      window.print()
      return
    }
    reportService.exportPdfPrintView(overview)
  }

  return (
    <>
      <ReportsHeader
        loading={loading}
        exporting={exporting}
        onRefresh={handleRefresh}
        onPrint={handlePrint}
        onExportExcel={handleExportExcel}
        onExportPdf={handleExportPdf}
      />

      <ReportsTabs activeTab={activeTab} onTabChange={setActiveTab} />

      <ReportsFilters
        activeTab={activeTab}
        filters={filters}
        options={filterOptions}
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
        <CRow className="mb-4">
          <CCol xs={12}>
            {activeTab === 'projects' && (
              <ProjectProgressCard items={overview.projectProgress} expanded />
            )}

            {activeTab === 'employees' && (
              <EmployeePerformanceCard
                items={overview.employeePerformance}
                expanded
              />
            )}

            {activeTab === 'departments' && (
              <DepartmentPerformanceCard
                items={overview.departmentPerformance}
                expanded
              />
            )}
          </CCol>
        </CRow>
      )}
    </>
  )
}

export default Reports
