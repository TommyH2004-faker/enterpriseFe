import React from 'react'
import {
  CBadge,
  CButton,
  CDropdown,
  CDropdownItem,
  CDropdownMenu,
  CDropdownToggle,
  CSpinner,
} from '@coreui/react'
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import { ReportPrintScope } from 'src/types/reports'

interface ReportsHeaderProps {
  loading: boolean
  exporting: boolean
  canExport: boolean
  showCharts: boolean
  scopeLabel?: string
  generatedAt?: string
  onToggleCharts: () => void
  onRefresh: () => void
  onExportExcel: () => void
  onExportCsv: () => void
  onPrintPdf: (scope: ReportPrintScope) => void
}

const ReportsHeader: React.FC<ReportsHeaderProps> = ({
  loading,
  exporting,
  canExport,
  showCharts,
  scopeLabel,
  generatedAt,
  onToggleCharts,
  onRefresh,
  onExportExcel,
  onExportCsv,
  onPrintPdf,
}) => {
  const formattedUpdated = generatedAt
    ? new Date(generatedAt).toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : null

  return (
    <div className="d-flex justify-content-between align-items-start mb-4 flex-wrap gap-3">
      <div className="flex-grow-1 min-w-0">
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <h1 className="h3 fw-bold mb-0 text-dark">Báo cáo</h1>
          {scopeLabel && (
            <CBadge
              color="info"
              className="d-inline-flex align-items-center gap-1 fw-medium px-2 py-1"
            >
              <ShieldCheck size={13} />
              <span>Phạm vi: {scopeLabel}</span>
            </CBadge>
          )}
        </div>
        <div className="text-muted small mt-1">
          Theo dõi xu hướng công việc, tiến độ dự án, hiệu suất nhân viên và tổng hợp phòng ban
          {formattedUpdated ? ` · Cập nhật: ${formattedUpdated}` : ''}
        </div>
      </div>

      <div className="d-flex gap-2 flex-wrap align-items-center flex-shrink-0">
        <CButton
          color={showCharts ? 'primary' : 'secondary'}
          variant="outline"
          size="sm"
          onClick={onToggleCharts}
          className="d-inline-flex align-items-center justify-content-center text-nowrap"
          style={{ minWidth: '176px' }}
          title={showCharts ? 'Ẩn biểu đồ, chỉ xem bảng' : 'Hiện biểu đồ trực quan'}
        >
          <BarChart3 size={15} className="me-1 flex-shrink-0" />
          <span>{showCharts ? 'Đang hiện biểu đồ' : 'Hiện biểu đồ'}</span>
        </CButton>

        <CButton
          color="secondary"
          variant="outline"
          size="sm"
          disabled={loading}
          onClick={onRefresh}
          className="d-inline-flex align-items-center justify-content-center text-nowrap"
          title="Làm mới dữ liệu"
        >
          {loading ? (
            <CSpinner size="sm" className="me-1" />
          ) : (
            <RefreshCw size={15} className="me-1" />
          )}
          Làm mới
        </CButton>

        {canExport && (
          <>
            <CDropdown>
              <CDropdownToggle
                color="primary"
                variant="outline"
                size="sm"
                disabled={loading || exporting}
              >
                {exporting ? (
                  <CSpinner size="sm" className="me-1" />
                ) : (
                  <Download size={15} className="me-1" />
                )}
                Xuất dữ liệu
              </CDropdownToggle>
              <CDropdownMenu>
                <CDropdownItem onClick={onExportExcel}>
                  <FileSpreadsheet size={15} className="me-2 text-success" />
                  Xuất Excel (.xlsx)
                </CDropdownItem>
                <CDropdownItem onClick={onExportCsv}>
                  <FileText size={15} className="me-2 text-secondary" />
                  Xuất CSV (.csv)
                </CDropdownItem>
              </CDropdownMenu>
            </CDropdown>

            <CDropdown>
              <CDropdownToggle
                color="danger"
                variant="outline"
                size="sm"
                disabled={loading}
              >
                <Printer size={15} className="me-1" />
                In / Xuất PDF
              </CDropdownToggle>
              <CDropdownMenu>
                <CDropdownItem onClick={() => onPrintPdf('all')}>
                  <FileText size={15} className="me-2 text-danger" />
                  In / PDF toàn bộ báo cáo (A4 ngang)
                </CDropdownItem>
                <CDropdownItem onClick={() => onPrintPdf('current')}>
                  <Printer size={15} className="me-2 text-primary" />
                  In / PDF chỉ tab đang xem
                </CDropdownItem>
              </CDropdownMenu>
            </CDropdown>
          </>
        )}
      </div>
    </div>
  )
}

export default ReportsHeader
