import React, { useCallback, useEffect, useState } from 'react'
import {
  CAlert,
  CBadge,
  CButton,
  CCard,
  CCardBody,
  CCardHeader,
  CCol,
  CRow,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Database,
  ExternalLink,
  Mail,
  Radio,
  RefreshCw,
  Server,
  XCircle,
} from 'lucide-react'
import { getHttpErrorMessage } from 'src/api/authApi'
import {
  SystemHealthSummaryDto,
  systemMonitorService,
} from 'src/services/systemMonitorService'

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  if (days > 0) return `${days} ngày ${hours} giờ ${mins} phút`
  if (hours > 0) return `${hours} giờ ${mins} phút`
  return `${mins} phút`
}

const GRAFANA_URL = (import.meta.env.VITE_GRAFANA_URL || '').trim()

const SystemMonitorPage: React.FC = () => {
  const [data, setData] = useState<SystemHealthSummaryDto | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const summary = await systemMonitorService.getHealthSummary()
      setData(summary)
    } catch (err) {
      setError(
        getHttpErrorMessage(err, '') ||
          (err instanceof Error && err.message) ||
          'Không thể tải trạng thái hệ thống.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  useEffect(() => {
    if (!autoRefresh) return
    const id = window.setInterval(() => {
      void loadData()
    }, 30_000)
    return () => window.clearInterval(id)
  }, [autoRefresh, loadData])

  const statusMeta = (() => {
    if (!data) return { color: 'secondary', label: 'Đang kiểm tra' }
    if (data.overallStatus === 'Healthy') return { color: 'success', label: 'Ổn định (Healthy)' }
    if (data.overallStatus === 'Degraded') return { color: 'warning', label: 'Cần chú ý (Degraded)' }
    return { color: 'danger', label: 'Sự cố (Unhealthy)' }
  })()

  return (
    <>
      <div className="d-flex justify-content-between align-items-start mb-4 flex-wrap gap-3">
        <div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <h1 className="h3 fw-bold mb-0 text-dark">Giám sát hệ thống</h1>
            <CBadge color={statusMeta.color} className="px-2 py-1">
              {statusMeta.label}
            </CBadge>
          </div>
          <div className="text-muted small mt-1">
            Theo dõi sức khỏe Database, tiến trình Backend .NET, kết nối SignalR và hàng đợi xử lý nền (Outbox)
            {data?.checkedAtVn ? ` · Kiểm tra lúc: ${data.checkedAtVn}` : ''}
          </div>
        </div>

        <div className="d-flex gap-2 flex-wrap align-items-center">
          <CButton
            color={autoRefresh ? 'success' : 'secondary'}
            variant="outline"
            size="sm"
            onClick={() => setAutoRefresh((v) => !v)}
          >
            <Activity size={15} className="me-1" />
            {autoRefresh ? 'Tự làm mới: 30s' : 'Tự làm mới: Tắt'}
          </CButton>

          <CButton
            color="primary"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => void loadData()}
          >
            {loading ? (
              <CSpinner size="sm" className="me-1" />
            ) : (
              <RefreshCw size={15} className="me-1" />
            )}
            Làm mới
          </CButton>

          {GRAFANA_URL && (
            <a
              href={GRAFANA_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-sm btn-dark d-inline-flex align-items-center gap-1"
            >
              <ExternalLink size={14} />
              <span>Mở Grafana Cloud</span>
            </a>
          )}
        </div>
      </div>

      {error && (
        <CAlert color="danger" className="mb-4">
          {error}
        </CAlert>
      )}

      {loading && !data && (
        <CCard className="shadow-sm border-0 mb-4">
          <CCardBody className="py-5 text-center">
            <CSpinner color="primary" />
            <div className="text-muted mt-3">Đang kiểm tra sức khỏe hệ thống...</div>
          </CCardBody>
        </CCard>
      )}

      {data && (
        <>
          <CRow className="g-3 mb-4">
            <CCol xs={12} sm={6} xl={3}>
              <CCard className="shadow-sm border-0 h-100">
                <CCardBody className="p-3 d-flex justify-content-between align-items-start">
                  <div>
                    <div className="text-uppercase text-muted small fw-semibold">
                      PostgreSQL Database
                    </div>
                    <div className="fw-bold fs-4 mt-1">
                      {data.database.healthy ? (
                        <span className="text-success">Đang kết nối</span>
                      ) : (
                        <span className="text-danger">Mất kết nối</span>
                      )}
                    </div>
                    <div className="text-muted small mt-1">
                      Độ trễ: <strong>{data.database.latencyMs} ms</strong>
                      {data.database.sizeMb > 0 ? ` · Dung lượng: ${data.database.sizeMb} MB` : ''}
                    </div>
                  </div>
                  <div className="p-2 rounded-3 bg-primary bg-opacity-10 text-primary">
                    <Database size={20} />
                  </div>
                </CCardBody>
              </CCard>
            </CCol>

            <CCol xs={12} sm={6} xl={3}>
              <CCard className="shadow-sm border-0 h-100">
                <CCardBody className="p-3 d-flex justify-content-between align-items-start">
                  <div>
                    <div className="text-uppercase text-muted small fw-semibold">
                      Backend .NET ({data.runtime.environment})
                    </div>
                    <div className="fw-bold fs-4 mt-1 text-dark">
                      {data.runtime.workingSetMb} MB RAM
                    </div>
                    <div className="text-muted small mt-1">
                      GC Heap: {data.runtime.gcHeapMb} MB · Uptime: {formatUptime(data.runtime.uptimeSeconds)}
                    </div>
                  </div>
                  <div className="p-2 rounded-3 bg-info bg-opacity-10 text-info">
                    <Cpu size={20} />
                  </div>
                </CCardBody>
              </CCard>
            </CCol>

            <CCol xs={12} sm={6} xl={3}>
              <CCard className="shadow-sm border-0 h-100">
                <CCardBody className="p-3 d-flex justify-content-between align-items-start">
                  <div>
                    <div className="text-uppercase text-muted small fw-semibold">
                      SignalR Realtime
                    </div>
                    <div className="fw-bold fs-4 mt-1 text-dark">
                      {data.realtime.onlineUsersCount} người dùng
                    </div>
                    <div className="text-muted small mt-1">
                      Phiên bản: <code>{data.runtime.appVersion}</code> (.NET {data.runtime.dotNetVersion})
                    </div>
                  </div>
                  <div className="p-2 rounded-3 bg-success bg-opacity-10 text-success">
                    <Radio size={20} />
                  </div>
                </CCardBody>
              </CCard>
            </CCol>

            <CCol xs={12} sm={6} xl={3}>
              <CCard className="shadow-sm border-0 h-100">
                <CCardBody className="p-3 d-flex justify-content-between align-items-start">
                  <div>
                    <div className="text-uppercase text-muted small fw-semibold">
                      Hàng đợi Outbox
                    </div>
                    <div
                      className={`fw-bold fs-4 mt-1 ${
                        data.outbox.deadLetter > 0 || data.outbox.failed > 0
                          ? 'text-danger'
                          : 'text-success'
                      }`}
                    >
                      {data.outbox.deadLetter} DeadLetter
                    </div>
                    <div className="text-muted small mt-1">
                      Chờ: {data.outbox.pending} · Đang chạy: {data.outbox.processing} · Lỗi: {data.outbox.failed}
                    </div>
                  </div>
                  <div
                    className={`p-2 rounded-3 ${
                      data.outbox.deadLetter > 0
                        ? 'bg-danger bg-opacity-10 text-danger'
                        : 'bg-success bg-opacity-10 text-success'
                    }`}
                  >
                    <Mail size={20} />
                  </div>
                </CCardBody>
              </CCard>
            </CCol>
          </CRow>

          <CRow className="g-4 mb-4">
            <CCol xs={12} lg={5}>
              <CCard className="shadow-sm border-0 h-100">
                <CCardHeader className="bg-white d-flex align-items-center gap-2">
                  <Server size={16} className="text-primary" />
                  <strong>Trạng thái tích hợp & cấu hình</strong>
                </CCardHeader>
                <CCardBody>
                  <div className="d-grid gap-3">
                    {[
                      {
                        label: 'OpenTelemetry → Grafana Cloud (OTLP)',
                        ok: data.integrations.openTelemetryEnabled,
                        okText: 'Đang đẩy dữ liệu',
                        offText: 'Chưa cấu hình biến OTEL',
                      },
                      {
                        label: 'Email SMTP (Gửi mail xác thực / thông báo)',
                        ok: data.integrations.emailSmtpConfigured,
                        okText: 'Đã cấu hình',
                        offText: 'Chưa cấu hình',
                      },
                      {
                        label: 'Cloudinary (Lưu trữ ảnh & tệp)',
                        ok: data.integrations.cloudinaryConfigured,
                        okText: 'Đã cấu hình',
                        offText: 'Chưa cấu hình',
                      },
                      {
                        label: 'Google Gemini AI (Trợ lý AI)',
                        ok: data.integrations.geminiAiConfigured,
                        okText: 'Đã cấu hình',
                        offText: 'Chưa cấu hình',
                      },
                      {
                        label: 'Web Push (Thông báo trình duyệt)',
                        ok: data.integrations.webPushEnabled,
                        okText: 'Đang bật',
                        offText: 'Đang tắt',
                      },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="d-flex justify-content-between align-items-center border-bottom pb-2"
                      >
                        <span className="small fw-medium text-dark">{row.label}</span>
                        <CBadge
                          color={row.ok ? 'success' : 'secondary'}
                          className="d-inline-flex align-items-center gap-1"
                        >
                          {row.ok ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                          <span>{row.ok ? row.okText : row.offText}</span>
                        </CBadge>
                      </div>
                    ))}
                  </div>
                  <div className="text-muted small mt-3">
                    Khởi động container lúc: <strong>{data.runtime.startedAtVn}</strong> (UTC+7)
                  </div>
                </CCardBody>
              </CCard>
            </CCol>

            <CCol xs={12} lg={7}>
              <CCard className="shadow-sm border-0 h-100 overflow-hidden">
                <CCardHeader className="bg-white d-flex justify-content-between align-items-center">
                  <div className="d-flex align-items-center gap-2">
                    <AlertTriangle size={16} className="text-warning" />
                    <strong>Sự kiện Outbox lỗi / DeadLetter gần nhất</strong>
                  </div>
                  <CBadge color="light" className="text-dark border">
                    Đã xử lý thành công: {data.outbox.completed}
                  </CBadge>
                </CCardHeader>
                <CCardBody className="p-0">
                  {data.outbox.recentIssues.length === 0 ? (
                    <div className="p-4 text-center text-muted">
                      <CheckCircle2 size={28} className="text-success mb-2" />
                      <div>Không có sự kiện Outbox nào bị lỗi hoặc kẹt DeadLetter.</div>
                    </div>
                  ) : (
                    <CTable hover responsive className="mb-0 align-middle small">
                      <CTableHead color="light">
                        <CTableRow>
                          <CTableHeaderCell>Sự kiện</CTableHeaderCell>
                          <CTableHeaderCell className="text-center">Trạng thái</CTableHeaderCell>
                          <CTableHeaderCell className="text-center">Thử lại</CTableHeaderCell>
                          <CTableHeaderCell>Thời điểm</CTableHeaderCell>
                          <CTableHeaderCell>Chi tiết lỗi</CTableHeaderCell>
                        </CTableRow>
                      </CTableHead>
                      <CTableBody>
                        {data.outbox.recentIssues.map((issue) => (
                          <CTableRow key={issue.id}>
                            <CTableDataCell className="fw-semibold">
                              {issue.eventName}
                            </CTableDataCell>
                            <CTableDataCell className="text-center">
                              <CBadge
                                color={issue.status === 'DeadLetter' ? 'danger' : 'warning'}
                              >
                                {issue.status}
                              </CBadge>
                            </CTableDataCell>
                            <CTableDataCell className="text-center">
                              {issue.retryCount}
                            </CTableDataCell>
                            <CTableDataCell className="text-nowrap">
                              {issue.occurredAtVn}
                            </CTableDataCell>
                            <CTableDataCell className="text-danger">
                              {issue.error || '—'}
                            </CTableDataCell>
                          </CTableRow>
                        ))}
                      </CTableBody>
                    </CTable>
                  )}
                </CCardBody>
              </CCard>
            </CCol>
          </CRow>
        </>
      )}
    </>
  )
}

export default SystemMonitorPage
