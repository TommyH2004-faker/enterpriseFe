import React, { useCallback, useEffect, useState } from 'react'
import {
  CAlert,
  CBadge,
  CButton,
  CCard,
  CCardBody,
  CCardHeader,
  CCol,
  CNav,
  CNavItem,
  CNavLink,
  CProgress,
  CRow,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react'
import { CChartLine } from '@coreui/react-chartjs'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  CloudCheck,
  Copy,
  Cpu,
  Database,
  ExternalLink,
  HardDrive,
  Mail,
  Radio,
  RefreshCw,
  Server,
  ShieldAlert,
  XCircle,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { getHttpErrorMessage } from 'src/api/authApi'
import {
  SystemHealthSummaryDto,
  systemMonitorService,
} from 'src/services/systemMonitorService'

interface LiveSample {
  timeLabel: string
  ramMb: number
  dbLatencyMs: number
}

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  if (days > 0) return `${days} ngày ${hours} giờ ${mins} phút`
  if (hours > 0) return `${hours} giờ ${mins} phút`
  return `${mins} phút`
}

function usageColor(pct: number): 'success' | 'warning' | 'danger' {
  if (pct >= 85) return 'danger'
  if (pct >= 70) return 'warning'
  return 'success'
}

const GRAFANA_URL = (import.meta.env.VITE_GRAFANA_URL || '').trim()

const SystemMonitorPage: React.FC = () => {
  const [data, setData] = useState<SystemHealthSummaryDto | null>(null)
  const [samples, setSamples] = useState<LiveSample[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true)
  const [activeLogTab, setActiveLogTab] = useState<'outbox' | 'errors'>('outbox')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const summary = await systemMonitorService.getHealthSummary()
      setData(summary)
      const shortTime =
        summary.checkedAtVn.split(' ')[1] ||
        new Date().toLocaleTimeString('vi-VN')
      setSamples((prev) => [
        ...prev.slice(-19),
        {
          timeLabel: shortTime,
          ramMb: summary.runtime.workingSetMb,
          dbLatencyMs: summary.database.latencyMs,
        },
      ])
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

  const copyTraceId = async (traceId: string) => {
    if (!traceId || traceId === '—') return
    try {
      await navigator.clipboard.writeText(traceId)
      toast.success(`Đã sao chép mã tra cứu: ${traceId}`)
    } catch {
      toast.error('Không thể sao chép mã tra cứu.')
    }
  }

  const bannerStyle = (() => {
    if (!data || data.overallStatus === 'Healthy') {
      return {
        bg: '#f0fdf4',
        border: '#bbf7d0',
        dot: '#16a34a',
        text: '#166534',
        badgeColor: 'success' as const,
      }
    }
    if (data.overallStatus === 'Degraded') {
      return {
        bg: '#fffbeb',
        border: '#fde68a',
        dot: '#d97706',
        text: '#92400e',
        badgeColor: 'warning' as const,
      }
    }
    return {
      bg: '#fef2f2',
      border: '#fecaca',
      dot: '#dc2626',
      text: '#991b1b',
      badgeColor: 'danger' as const,
    }
  })()

  const ramPct = data?.runtime.memoryUsagePercent ?? 0
  const diskPct = data?.disk?.usagePercent ?? 0
  const outboxIssuesCount = (data?.outbox.failed ?? 0) + (data?.outbox.deadLetter ?? 0)
  const outboxTotal = data?.outbox.total ?? 0
  const outboxSuccessRate =
    outboxTotal > 0 ? Math.round(((data?.outbox.completed ?? 0) * 100) / outboxTotal) : 100

  return (
    <>
      {/* VÙNG 1: TIÊU ĐỀ & THANH KẾT LUẬN SỨC KHỎE TỔNG THỂ */}
      <div className="d-flex justify-content-between align-items-start mb-3 flex-wrap gap-3">
        <div>
          <h1 className="h3 fw-bold mb-1 text-dark">Giám sát hệ thống</h1>
          <div className="text-muted small">
            Quan sát trực tiếp tài nguyên máy chủ, tốc độ cơ sở dữ liệu, sao lưu tự động và nhật ký lỗi
            {data?.checkedAtVn ? ` · Cập nhật lúc: ${data.checkedAtVn}` : ''}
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
            Làm mới ngay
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
          <div
            className="rounded-3 p-3 mb-4 d-flex justify-content-between align-items-start flex-wrap gap-3"
            style={{
              backgroundColor: bannerStyle.bg,
              border: `1px solid ${bannerStyle.border}`,
            }}
          >
            <div className="d-flex align-items-start gap-3">
              <span
                className="rounded-circle flex-shrink-0 mt-1"
                style={{
                  width: 12,
                  height: 12,
                  backgroundColor: bannerStyle.dot,
                  boxShadow: `0 0 0 4px ${bannerStyle.border}`,
                }}
              />
              <div>
                <div className="fw-bold" style={{ color: bannerStyle.text, fontSize: 16 }}>
                  {data.statusTitle || 'Hệ thống đang vận hành ổn định'}
                </div>
                <div className="small mt-1" style={{ color: bannerStyle.text }}>
                  {data.statusSummary}
                </div>
                {data.alerts && data.alerts.length > 1 && (
                  <ul className="small mb-0 mt-2 ps-3" style={{ color: bannerStyle.text }}>
                    {data.alerts.map((al) => (
                      <li key={al}>{al}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="text-end small text-muted">
              <div>
                Chạy liên tục: <strong className="text-dark">{formatUptime(data.runtime.uptimeSeconds)}</strong>
              </div>
              <div>
                Phiên bản: <code>{data.runtime.appVersion}</code> ({data.runtime.environment})
              </div>
            </div>
          </div>

          {/* VÙNG 2: 4 THẺ TÀI NGUYÊN CÓ THANH TIẾN ĐỘ & NGƯỠNG MÀU */}
          <CRow className="g-3 mb-4">
            <CCol xs={12} sm={6} xl={3}>
              <CCard className="shadow-sm border-0 h-100">
                <CCardBody className="p-3 d-flex flex-column justify-content-between">
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <div className="text-uppercase text-muted small fw-semibold">
                        Bộ nhớ RAM ứng dụng
                      </div>
                      <div className="fw-bold fs-4 mt-1 text-dark">
                        {data.runtime.workingSetMb} MB
                        {data.runtime.totalMemoryMb ? (
                          <span className="fs-6 fw-normal text-muted">
                            {' '}/ {data.runtime.totalMemoryMb} MB
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <div className="p-2 rounded-3 bg-info bg-opacity-10 text-info">
                      <Cpu size={19} />
                    </div>
                  </div>
                  <div className="mt-2">
                    {data.runtime.totalMemoryMb ? (
                      <>
                        <div className="d-flex justify-content-between small text-muted mb-1">
                          <span>Mức sử dụng</span>
                          <strong className={`text-${usageColor(ramPct)}`}>{ramPct}%</strong>
                        </div>
                        <CProgress value={ramPct} color={usageColor(ramPct)} height={6} />
                      </>
                    ) : null}
                    <div className="text-muted small mt-2">
                      Bộ nhớ rác .NET: {data.runtime.gcHeapMb} MB · {data.runtime.processorCount ?? 1} vCPU
                    </div>
                  </div>
                </CCardBody>
              </CCard>
            </CCol>

            <CCol xs={12} sm={6} xl={3}>
              <CCard className="shadow-sm border-0 h-100">
                <CCardBody className="p-3 d-flex flex-column justify-content-between">
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <div className="text-uppercase text-muted small fw-semibold">
                        Ổ cứng máy chủ VPS
                      </div>
                      <div className="fw-bold fs-4 mt-1 text-dark">
                        {data.disk && data.disk.totalGb > 0 ? (
                          <>
                            Còn {data.disk.freeGb} GB
                            <span className="fs-6 fw-normal text-muted">
                              {' '}/ {data.disk.totalGb} GB
                            </span>
                          </>
                        ) : (
                          'Không xác định'
                        )}
                      </div>
                    </div>
                    <div className="p-2 rounded-3 bg-secondary bg-opacity-10 text-secondary">
                      <HardDrive size={19} />
                    </div>
                  </div>
                  <div className="mt-2">
                    {data.disk && data.disk.totalGb > 0 ? (
                      <>
                        <div className="d-flex justify-content-between small text-muted mb-1">
                          <span>Đã dùng {data.disk.usedGb} GB</span>
                          <strong className={`text-${usageColor(diskPct)}`}>{diskPct}%</strong>
                        </div>
                        <CProgress value={diskPct} color={usageColor(diskPct)} height={6} />
                      </>
                    ) : null}
                    <div className="text-muted small mt-2">
                      Cảnh báo tự động khi dung lượng dùng vượt 85%
                    </div>
                  </div>
                </CCardBody>
              </CCard>
            </CCol>

            <CCol xs={12} sm={6} xl={3}>
              <CCard className="shadow-sm border-0 h-100">
                <CCardBody className="p-3 d-flex flex-column justify-content-between">
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <div className="text-uppercase text-muted small fw-semibold">
                        Cơ sở dữ liệu PostgreSQL
                      </div>
                      <div className="fw-bold fs-4 mt-1 d-flex align-items-center gap-2">
                        <span className={data.database.healthy ? 'text-dark' : 'text-danger'}>
                          {data.database.healthy ? `${data.database.latencyMs} ms` : 'Mất kết nối'}
                        </span>
                        <CBadge
                          color={
                            data.database.latencyLevel === 'fast'
                              ? 'success'
                              : data.database.latencyLevel === 'normal'
                                ? 'info'
                                : 'danger'
                          }
                          className="fs-6 fw-normal"
                          style={{ fontSize: 11 }}
                        >
                          {data.database.latencyLabel || (data.database.healthy ? 'Ổn định' : 'Lỗi')}
                        </CBadge>
                      </div>
                    </div>
                    <div className="p-2 rounded-3 bg-primary bg-opacity-10 text-primary">
                      <Database size={19} />
                    </div>
                  </div>
                  <div className="text-muted small mt-3">
                    <div>
                      Dung lượng DB: <strong className="text-dark">{data.database.sizeMb} MB</strong>
                    </div>
                    <div>
                      Kết nối đang mở:{' '}
                      <strong className="text-dark">
                        {data.database.activeConnections ?? 0}
                        {data.database.maxConnections ? ` / ${data.database.maxConnections}` : ''}
                      </strong>
                    </div>
                  </div>
                </CCardBody>
              </CCard>
            </CCol>

            <CCol xs={12} sm={6} xl={3}>
              <CCard className="shadow-sm border-0 h-100">
                <CCardBody className="p-3 d-flex flex-column justify-content-between">
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <div className="text-uppercase text-muted small fw-semibold">
                        Người dùng trực tuyến
                      </div>
                      <div className="fw-bold fs-4 mt-1 text-dark">
                        {data.realtime.onlineUsersCount} người
                      </div>
                    </div>
                    <div className="p-2 rounded-3 bg-success bg-opacity-10 text-success">
                      <Radio size={19} />
                    </div>
                  </div>
                  <div className="text-muted small mt-3">
                    <div>
                      Phiên đăng nhập còn hạn:{' '}
                      <strong className="text-dark">{data.realtime.activeSessionsCount ?? 0} phiên</strong>
                    </div>
                    <div>
                      Lỗi kỹ thuật hôm nay:{' '}
                      <strong
                        className={
                          (data.logs?.errorCountToday ?? 0) > 0 ? 'text-danger' : 'text-success'
                        }
                      >
                        {data.logs?.errorCountToday ?? 0} lỗi
                      </strong>{' '}
                      · {data.logs?.warningCountToday ?? 0} cảnh báo
                    </div>
                  </div>
                </CCardBody>
              </CCard>
            </CCol>
          </CRow>

          {/* VÙNG 3: BIỂU ĐỒ TRỰC TIẾP + HÀNG ĐỢI EMAIL | SAO LƯU & DỊCH VỤ TÍCH HỢP */}
          <CRow className="g-4 mb-4">
            <CCol xs={12} lg={7}>
              <CCard className="shadow-sm border-0 mb-4">
                <CCardHeader className="bg-white d-flex justify-content-between align-items-center">
                  <strong>Biến thiên trực tiếp: RAM (MB) & Độ trễ Database (ms)</strong>
                  <CBadge color="light" className="text-dark border">
                    {samples.length} mốc gần nhất
                  </CBadge>
                </CCardHeader>
                <CCardBody>
                  <div style={{ height: 220 }}>
                    <CChartLine
                      style={{ height: '220px' }}
                      data={{
                        labels: samples.map((s) => s.timeLabel),
                        datasets: [
                          {
                            label: 'RAM ứng dụng (MB)',
                            borderColor: '#2563eb',
                            backgroundColor: 'rgba(37, 99, 235, 0.08)',
                            fill: true,
                            tension: 0.3,
                            yAxisID: 'y',
                            data: samples.map((s) => s.ramMb),
                          },
                          {
                            label: 'Độ trễ Database (ms)',
                            borderColor: '#16a34a',
                            backgroundColor: 'transparent',
                            borderDash: [4, 4],
                            tension: 0.3,
                            yAxisID: 'y1',
                            data: samples.map((s) => s.dbLatencyMs),
                          },
                        ],
                      }}
                      options={{
                        maintainAspectRatio: false,
                        plugins: { legend: { position: 'top' } },
                        scales: {
                          y: {
                            type: 'linear',
                            position: 'left',
                            beginAtZero: true,
                            title: { display: true, text: 'MB' },
                          },
                          y1: {
                            type: 'linear',
                            position: 'right',
                            beginAtZero: true,
                            grid: { drawOnChartArea: false },
                            title: { display: true, text: 'ms' },
                          },
                        },
                      }}
                    />
                  </div>
                </CCardBody>
              </CCard>

              <CCard className="shadow-sm border-0">
                <CCardHeader className="bg-white d-flex justify-content-between align-items-center">
                  <div className="d-flex align-items-center gap-2">
                    <Mail size={16} className="text-primary" />
                    <strong>Hàng đợi gửi Email & Tác vụ nền</strong>
                  </div>
                  <CBadge color={outboxIssuesCount > 0 ? 'danger' : 'success'}>
                    Tỷ lệ thành công: {outboxSuccessRate}%
                  </CBadge>
                </CCardHeader>
                <CCardBody>
                  <CRow className="g-2 text-center mb-3">
                    <CCol xs={6} sm={3}>
                      <div className="p-2 rounded bg-light">
                        <div className="text-muted small">Đã gửi xong</div>
                        <div className="fw-bold fs-5 text-success">{data.outbox.completed}</div>
                      </div>
                    </CCol>
                    <CCol xs={6} sm={3}>
                      <div className="p-2 rounded bg-light">
                        <div className="text-muted small">Đang chờ gửi</div>
                        <div className="fw-bold fs-5 text-primary">{data.outbox.pending}</div>
                      </div>
                    </CCol>
                    <CCol xs={6} sm={3}>
                      <div className="p-2 rounded bg-light">
                        <div className="text-muted small">Đang xử lý</div>
                        <div className="fw-bold fs-5 text-info">{data.outbox.processing}</div>
                      </div>
                    </CCol>
                    <CCol xs={6} sm={3}>
                      <div className="p-2 rounded bg-light">
                        <div className="text-muted small">Gửi lỗi</div>
                        <div
                          className={`fw-bold fs-5 ${
                            outboxIssuesCount > 0 ? 'text-danger' : 'text-muted'
                          }`}
                        >
                          {outboxIssuesCount}
                        </div>
                      </div>
                    </CCol>
                  </CRow>
                  <CProgress
                    value={outboxSuccessRate}
                    color={outboxIssuesCount > 0 ? 'warning' : 'success'}
                    height={6}
                  />
                </CCardBody>
              </CCard>
            </CCol>

            <CCol xs={12} lg={5}>
              <CCard className="shadow-sm border-0 mb-4">
                <CCardHeader className="bg-white d-flex justify-content-between align-items-center">
                  <div className="d-flex align-items-center gap-2">
                    <CloudCheck size={16} className="text-success" />
                    <strong>Sao lưu dữ liệu tự động (02:00 sáng)</strong>
                  </div>
                  <CBadge
                    color={
                      data.backup?.lastStatus === 'Success'
                        ? 'success'
                        : data.backup?.lastStatus === 'Failed'
                          ? 'danger'
                          : 'secondary'
                    }
                  >
                    {data.backup?.lastStatusLabel || 'Chưa có lịch sử'}
                  </CBadge>
                </CCardHeader>
                <CCardBody className="small">
                  {!data.backup?.hasBackupLog ? (
                    <div className="text-muted">
                      Chưa ghi nhận lượt chạy sao lưu tự động trên máy chủ này.
                    </div>
                  ) : (
                    <div className="d-grid gap-2">
                      <div className="d-flex justify-content-between border-bottom pb-2">
                        <span className="text-muted">Lần chạy gần nhất</span>
                        <strong className="text-dark">{data.backup.lastRunAtVn || '—'}</strong>
                      </div>
                      {data.backup.lastFileSize && (
                        <div className="d-flex justify-content-between border-bottom pb-2">
                          <span className="text-muted">Kích thước & kiểm chứng</span>
                          <strong className="text-dark">{data.backup.lastFileSize}</strong>
                        </div>
                      )}
                      {data.backup.cloudStatus && (
                        <div className="text-muted pt-1">{data.backup.cloudStatus}</div>
                      )}
                    </div>
                  )}
                </CCardBody>
              </CCard>

              <CCard className="shadow-sm border-0">
                <CCardHeader className="bg-white d-flex align-items-center gap-2">
                  <Server size={16} className="text-primary" />
                  <strong>Dịch vụ kết nối bên ngoài</strong>
                </CCardHeader>
                <CCardBody>
                  <div className="d-grid gap-2">
                    {[
                      {
                        label: 'Giám sát chuyên sâu (Grafana Cloud)',
                        ok: data.integrations.openTelemetryEnabled,
                        okText: 'Đang kết nối',
                        offText: 'Chưa bật',
                      },
                      {
                        label: 'Gửi Email tự động (Gmail SMTP)',
                        ok: data.integrations.emailSmtpConfigured,
                        okText: 'Sẵn sàng',
                        offText: 'Chưa cấu hình',
                      },
                      {
                        label: 'Lưu trữ ảnh & tệp (Cloudinary)',
                        ok: data.integrations.cloudinaryConfigured,
                        okText: 'Sẵn sàng',
                        offText: 'Chưa cấu hình',
                      },
                      {
                        label: 'Trợ lý AI (Google Gemini)',
                        ok: data.integrations.geminiAiConfigured,
                        okText: 'Sẵn sàng',
                        offText: 'Chưa cấu hình',
                      },
                      {
                        label: 'Thông báo đẩy trình duyệt (Web Push)',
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
                    Máy chủ khởi động lúc: <strong>{data.runtime.startedAtVn}</strong> (.NET {data.runtime.dotNetVersion})
                  </div>
                </CCardBody>
              </CCard>
            </CCol>
          </CRow>

          {/* VÙNG 4: TRA CỨU SỰ CỐ NHANH (2 TAB) */}
          <CCard className="shadow-sm border-0 overflow-hidden mb-4">
            <CCardHeader className="bg-white pb-0">
              <CNav variant="tabs" className="border-bottom-0">
                <CNavItem>
                  <CNavLink
                    role="button"
                    active={activeLogTab === 'outbox'}
                    onClick={() => setActiveLogTab('outbox')}
                    style={{ cursor: 'pointer' }}
                  >
                    <AlertTriangle size={14} className="me-1 text-warning" />
                    Email & Tác vụ nền lỗi
                    <CBadge
                      color={outboxIssuesCount > 0 ? 'danger' : 'secondary'}
                      className="ms-2"
                    >
                      {outboxIssuesCount}
                    </CBadge>
                  </CNavLink>
                </CNavItem>
                <CNavItem>
                  <CNavLink
                    role="button"
                    active={activeLogTab === 'errors'}
                    onClick={() => setActiveLogTab('errors')}
                    style={{ cursor: 'pointer' }}
                  >
                    <ShieldAlert size={14} className="me-1 text-danger" />
                    Lỗi hệ thống hôm nay
                    <CBadge
                      color={(data.logs?.errorCountToday ?? 0) > 0 ? 'danger' : 'secondary'}
                      className="ms-2"
                    >
                      {data.logs?.errorCountToday ?? 0}
                    </CBadge>
                  </CNavLink>
                </CNavItem>
              </CNav>
            </CCardHeader>
            <CCardBody className="p-0">
              {activeLogTab === 'outbox' && (
                <>
                  {data.outbox.recentIssues.length === 0 ? (
                    <div className="p-4 text-center text-muted">
                      <CheckCircle2 size={26} className="text-success mb-2" />
                      <div>Tất cả email và tác vụ nền đều đã gửi thành công, không có mục bị lỗi.</div>
                    </div>
                  ) : (
                    <CTable hover responsive className="mb-0 align-middle small">
                      <CTableHead color="light">
                        <CTableRow>
                          <CTableHeaderCell>Tác vụ</CTableHeaderCell>
                          <CTableHeaderCell className="text-center">Trạng thái</CTableHeaderCell>
                          <CTableHeaderCell className="text-center">Số lần thử</CTableHeaderCell>
                          <CTableHeaderCell>Thời điểm</CTableHeaderCell>
                          <CTableHeaderCell>Nguyên nhân</CTableHeaderCell>
                        </CTableRow>
                      </CTableHead>
                      <CTableBody>
                        {data.outbox.recentIssues.map((issue) => (
                          <CTableRow key={issue.id}>
                            <CTableDataCell className="fw-semibold text-dark">
                              {issue.displayName || issue.eventName}
                            </CTableDataCell>
                            <CTableDataCell className="text-center">
                              <CBadge
                                color={issue.status === 'DeadLetter' ? 'danger' : 'warning'}
                              >
                                {issue.statusLabel || issue.status}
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
                </>
              )}

              {activeLogTab === 'errors' && (
                <>
                  {!data.logs || data.logs.recentErrors.length === 0 ? (
                    <div className="p-4 text-center text-muted">
                      <CheckCircle2 size={26} className="text-success mb-2" />
                      <div>Hôm nay chưa ghi nhận lỗi kỹ thuật nào trong nhật ký máy chủ.</div>
                    </div>
                  ) : (
                    <CTable hover responsive className="mb-0 align-middle small">
                      <CTableHead color="light">
                        <CTableRow>
                          <CTableHeaderCell>Thời điểm</CTableHeaderCell>
                          <CTableHeaderCell>Mã tra cứu</CTableHeaderCell>
                          <CTableHeaderCell>Nội dung lỗi</CTableHeaderCell>
                        </CTableRow>
                      </CTableHead>
                      <CTableBody>
                        {data.logs.recentErrors.map((errItem, idx) => (
                          <CTableRow key={`${errItem.timestampVn}-${idx}`}>
                            <CTableDataCell className="text-nowrap">
                              {errItem.timestampVn}
                            </CTableDataCell>
                            <CTableDataCell className="text-nowrap">
                              {errItem.traceId && errItem.traceId !== '—' ? (
                                <button
                                  type="button"
                                  className="btn btn-link btn-sm p-0 text-decoration-none d-inline-flex align-items-center gap-1"
                                  onClick={() => void copyTraceId(errItem.traceId)}
                                  title="Sao chép mã tra cứu"
                                >
                                  <code>{errItem.traceId.slice(0, 12)}…</code>
                                  <Copy size={12} />
                                </button>
                              ) : (
                                <span className="text-muted">—</span>
                              )}
                            </CTableDataCell>
                            <CTableDataCell className="text-danger">
                              {errItem.message}
                            </CTableDataCell>
                          </CTableRow>
                        ))}
                      </CTableBody>
                    </CTable>
                  )}
                </>
              )}
            </CCardBody>
          </CCard>
        </>
      )}
    </>
  )
}

export default SystemMonitorPage
