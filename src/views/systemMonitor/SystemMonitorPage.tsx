import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CAlert,
  CBadge,
  CButton,
  CCard,
  CCardBody,
  CCardHeader,
  CCol,
  CFormInput,
  CInputGroup,
  CInputGroupText,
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
  Search,
  Server,
  ShieldAlert,
  XCircle,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { getHttpErrorMessage } from 'src/api/authApi'
import AppPagination from 'src/components/common/AppPagination'
import { useClientPagination } from 'src/hooks/usePagination'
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

function usageLabel(pct: number): string {
  if (pct >= 85) return 'Sắp đầy — nên kiểm tra'
  if (pct >= 70) return 'Đang dùng khá nhiều'
  return 'Mức dùng an toàn'
}

function formatEnvironmentName(env: string): string {
  const lower = (env || '').toLowerCase()
  if (lower === 'production') return 'Vận hành chính thức'
  if (lower === 'staging') return 'Thử nghiệm (Staging)'
  return 'Môi trường phát triển'
}

function formatFriendlyError(raw?: string | null): string {
  if (!raw) return 'Không có mô tả chi tiết.'
  const trimmed = raw.trim()
  if (trimmed.includes('BadCredentials') || trimmed.includes('5.7.8')) {
    return 'Sai thông tin đăng nhập máy chủ gửi Email (kiểm tra lại Mật khẩu ứng dụng Gmail).'
  }
  if (trimmed.includes('401') || trimmed.includes('Unauthorized')) {
    return 'Phiên xác thực hết hạn hoặc thiếu quyền truy cập dịch vụ liên kết.'
  }
  if (trimmed.includes('timed out') || trimmed.includes('Timeout')) {
    return 'Kết nối bị quá thời gian chờ, hệ thống không nhận được phản hồi kịp thời.'
  }
  return trimmed
}

const GRAFANA_URL = (import.meta.env.VITE_GRAFANA_URL || '').trim()

const SystemMonitorPage: React.FC = () => {
  const [data, setData] = useState<SystemHealthSummaryDto | null>(null)
  const [samples, setSamples] = useState<LiveSample[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true)
  const [activeLogTab, setActiveLogTab] = useState<'outbox' | 'errors'>('outbox')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [expandedRowKeys, setExpandedRowKeys] = useState<Record<string, boolean>>({})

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
          'Không thể tải thông tin tình trạng hệ thống.',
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

  const filteredOutboxIssues = useMemo(() => {
    const items = data?.outbox.recentIssues ?? []
    const q = searchQuery.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (i) =>
        (i.displayName || i.eventName || '').toLowerCase().includes(q) ||
        (i.statusLabel || i.status || '').toLowerCase().includes(q) ||
        (i.error || '').toLowerCase().includes(q),
    )
  }, [data?.outbox.recentIssues, searchQuery])

  const filteredErrors = useMemo(() => {
    const items = data?.logs?.recentErrors ?? []
    const q = searchQuery.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (e) =>
        (e.message || '').toLowerCase().includes(q) ||
        (e.traceId || '').toLowerCase().includes(q) ||
        (e.timestampVn || '').toLowerCase().includes(q),
    )
  }, [data?.logs?.recentErrors, searchQuery])

  const outboxPagination = useClientPagination(filteredOutboxIssues, 5)
  const errorPagination = useClientPagination(filteredErrors, 5)

  const handleSearchChange = (value: string) => {
    setSearchQuery(value)
    outboxPagination.setPage(1)
    errorPagination.setPage(1)
  }

  const toggleExpand = (key: string) => {
    setExpandedRowKeys((prev) => ({ ...prev, [key]: !prev[key] }))
  }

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
      }
    }
    if (data.overallStatus === 'Degraded') {
      return {
        bg: '#fffbeb',
        border: '#fde68a',
        dot: '#d97706',
        text: '#92400e',
      }
    }
    return {
      bg: '#fef2f2',
      border: '#fecaca',
      dot: '#dc2626',
      text: '#991b1b',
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
      {/* VÙNG 1: TIÊU ĐỀ & THANH TÌNH TRẠNG TỔNG QUÁT */}
      <div className="d-flex justify-content-between align-items-start mb-3 flex-wrap gap-3">
        <div>
          <h1 className="h3 fw-bold mb-1 text-dark">Giám sát hệ thống</h1>
          <div className="text-muted small">
            Theo dõi tình trạng hoạt động, dung lượng lưu trữ, sao lưu tự động và các sự cố cần xử lý
            {data?.checkedAtVn ? ` · Cập nhật lúc ${data.checkedAtVn}` : ''}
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
            {autoRefresh ? 'Tự cập nhật: 30s' : 'Tự cập nhật: Tắt'}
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
            <div className="text-muted mt-3">Đang kiểm tra tình trạng hệ thống...</div>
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
                Hoạt động liên tục:{' '}
                <strong className="text-dark">{formatUptime(data.runtime.uptimeSeconds)}</strong>
              </div>
              <div>
                Chế độ:{' '}
                <strong className="text-dark">
                  {formatEnvironmentName(data.runtime.environment)}
                </strong>
              </div>
            </div>
          </div>

          {/* VÙNG 2: 4 CHỈ SỐ CHÍNH DỄ ĐỌC */}
          <CRow className="g-3 mb-4">
            <CCol xs={12} sm={6} xl={3}>
              <CCard className="shadow-sm border-0 h-100">
                <CCardBody className="p-3 d-flex flex-column justify-content-between">
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <div className="text-muted small fw-semibold">
                        Bộ nhớ đang dùng (RAM)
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
                          <span>{usageLabel(ramPct)}</span>
                          <strong className={`text-${usageColor(ramPct)}`}>{ramPct}%</strong>
                        </div>
                        <CProgress value={ramPct} color={usageColor(ramPct)} height={6} />
                      </>
                    ) : (
                      <div className="text-muted small">Hệ thống đang vận hành bình thường</div>
                    )}
                  </div>
                </CCardBody>
              </CCard>
            </CCol>

            <CCol xs={12} sm={6} xl={3}>
              <CCard className="shadow-sm border-0 h-100">
                <CCardBody className="p-3 d-flex flex-column justify-content-between">
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <div className="text-muted small fw-semibold">
                        Dung lượng lưu trữ máy chủ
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
                          'Đang ổn định'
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
                  </div>
                </CCardBody>
              </CCard>
            </CCol>

            <CCol xs={12} sm={6} xl={3}>
              <CCard className="shadow-sm border-0 h-100">
                <CCardBody className="p-3 d-flex flex-column justify-content-between">
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <div className="text-muted small fw-semibold">
                        Kho dữ liệu hệ thống
                      </div>
                      <div className="fw-bold fs-4 mt-1 d-flex align-items-center gap-2 flex-wrap">
                        <span className={data.database.healthy ? 'text-dark' : 'text-danger'}>
                          {data.database.latencyLabel || (data.database.healthy ? 'Ổn định' : 'Mất kết nối')}
                        </span>
                        {data.database.healthy && (
                          <CBadge
                            color={
                              data.database.latencyLevel === 'fast'
                                ? 'success'
                                : data.database.latencyLevel === 'normal'
                                  ? 'info'
                                  : 'danger'
                            }
                            className="fw-normal"
                            style={{ fontSize: 11 }}
                          >
                            {data.database.latencyMs} ms
                          </CBadge>
                        )}
                      </div>
                    </div>
                    <div className="p-2 rounded-3 bg-primary bg-opacity-10 text-primary">
                      <Database size={19} />
                    </div>
                  </div>
                  <div className="text-muted small mt-3">
                    <div>
                      Dung lượng dữ liệu:{' '}
                      <strong className="text-dark">{data.database.sizeMb} MB</strong>
                    </div>
                    <div>
                      Lượt kết nối hiện tại:{' '}
                      <strong className="text-dark">
                        {data.database.activeConnections ?? 0}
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
                      <div className="text-muted small fw-semibold">
                        Người đang truy cập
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
                      Thiết bị đang đăng nhập:{' '}
                      <strong className="text-dark">{data.realtime.activeSessionsCount ?? 0}</strong>
                    </div>
                    <div>
                      Sự cố ghi nhận hôm nay:{' '}
                      <strong
                        className={
                          (data.logs?.errorCountToday ?? 0) > 0 ? 'text-danger' : 'text-success'
                        }
                      >
                        {data.logs?.errorCountToday ?? 0} sự cố
                      </strong>
                    </div>
                  </div>
                </CCardBody>
              </CCard>
            </CCol>
          </CRow>

          {/* VÙNG 3: BIỂU ĐỒ & AN TOÀN DỮ LIỆU */}
          <CRow className="g-4 mb-4">
            <CCol xs={12} lg={7}>
              <CCard className="shadow-sm border-0 mb-4">
                <CCardHeader className="bg-white d-flex justify-content-between align-items-center">
                  <strong>Biểu đồ hoạt động theo thời gian thực</strong>
                  <CBadge color="light" className="text-dark border">
                    {samples.length} lần đo gần nhất
                  </CBadge>
                </CCardHeader>
                <CCardBody>
                  <div
                    className="chart-container-responsive"
                    style={{ position: 'relative', width: '100%', height: 220 }}
                  >
                    <CChartLine
                      style={{ width: '100%', height: '100%' }}
                      data={{
                        labels: samples.map((s) => s.timeLabel),
                        datasets: [
                          {
                            label: 'Bộ nhớ đang dùng (MB)',
                            borderColor: '#2563eb',
                            backgroundColor: 'rgba(37, 99, 235, 0.08)',
                            fill: true,
                            tension: 0.3,
                            yAxisID: 'y',
                            data: samples.map((s) => s.ramMb),
                          },
                          {
                            label: 'Thời gian phản hồi dữ liệu (ms)',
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
                  {samples.length <= 1 && (
                    <div className="text-muted small text-center mt-2">
                      Biểu đồ sẽ tự động vẽ thêm các điểm mới sau mỗi 30 giây.
                    </div>
                  )}
                </CCardBody>
              </CCard>

              <CCard className="shadow-sm border-0">
                <CCardHeader className="bg-white d-flex justify-content-between align-items-center">
                  <div className="d-flex align-items-center gap-2">
                    <Mail size={16} className="text-primary" />
                    <strong>Tiến trình gửi Email & Thông báo</strong>
                  </div>
                  <CBadge color={outboxIssuesCount > 0 ? 'danger' : 'success'}>
                    Thành công: {outboxSuccessRate}%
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
                        <div className="text-muted small">Gửi bị lỗi</div>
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
                    {data.backup?.lastStatus === 'Success'
                      ? 'Thành công'
                      : data.backup?.lastStatus === 'Failed'
                        ? 'Thất bại'
                        : 'Chưa có dữ liệu'}
                  </CBadge>
                </CCardHeader>
                <CCardBody className="small">
                  {!data.backup?.hasBackupLog ? (
                    <div className="text-muted">
                      Chưa ghi nhận lượt chạy sao lưu tự động nào trên máy chủ này.
                    </div>
                  ) : (
                    <div className="d-grid gap-2">
                      <div className="d-flex justify-content-between border-bottom pb-2">
                        <span className="text-muted">Lần sao lưu gần nhất</span>
                        <strong className="text-dark">{data.backup.lastRunAtVn || '—'}</strong>
                      </div>
                      {data.backup.lastFileSize && (
                        <div className="d-flex justify-content-between border-bottom pb-2">
                          <span className="text-muted">Dung lượng bản sao lưu</span>
                          <strong className="text-dark">{data.backup.lastFileSize}</strong>
                        </div>
                      )}
                      <div className="text-muted pt-1">
                        {data.backup.lastStatus === 'Success'
                          ? 'Dữ liệu đã được mã hóa và lưu trữ an toàn trên đám mây (lưu giữ 30 ngày).'
                          : data.backup.cloudStatus || 'Vui lòng kiểm tra lại cấu hình sao lưu.'}
                      </div>
                    </div>
                  )}
                </CCardBody>
              </CCard>

              <CCard className="shadow-sm border-0">
                <CCardHeader className="bg-white d-flex align-items-center gap-2">
                  <Server size={16} className="text-primary" />
                  <strong>Các dịch vụ liên kết</strong>
                </CCardHeader>
                <CCardBody>
                  <div className="d-grid gap-2">
                    {[
                      {
                        label: 'Gửi Email tự động (Gmail)',
                        ok: data.integrations.emailSmtpConfigured,
                        okText: 'Sẵn sàng',
                        offText: 'Chưa bật',
                      },
                      {
                        label: 'Lưu trữ ảnh & tệp đính kèm',
                        ok: data.integrations.cloudinaryConfigured,
                        okText: 'Sẵn sàng',
                        offText: 'Chưa bật',
                      },
                      {
                        label: 'Trợ lý AI (Google Gemini)',
                        ok: data.integrations.geminiAiConfigured,
                        okText: 'Sẵn sàng',
                        offText: 'Chưa bật',
                      },
                      {
                        label: 'Thông báo đẩy trên trình duyệt',
                        ok: data.integrations.webPushEnabled,
                        okText: 'Đang bật',
                        offText: 'Đang tắt',
                      },
                      {
                        label: 'Giám sát chuyên sâu (Grafana Cloud)',
                        ok: data.integrations.openTelemetryEnabled,
                        okText: 'Đang kết nối',
                        offText: 'Chưa bật',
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
                    Máy chủ khởi động lúc: <strong>{data.runtime.startedAtVn}</strong>
                  </div>
                </CCardBody>
              </CCard>
            </CCol>
          </CRow>

          {/* VÙNG 4: BẢNG THEO DÕI SỰ CỐ CÓ PHÂN TRANG & TÌM KIẾM */}
          <CCard className="shadow-sm border-0 overflow-hidden mb-4">
            <CCardHeader className="bg-white pb-2">
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                <CNav variant="tabs" className="border-bottom-0">
                  <CNavItem>
                    <CNavLink
                      role="button"
                      active={activeLogTab === 'outbox'}
                      onClick={() => setActiveLogTab('outbox')}
                      style={{ cursor: 'pointer' }}
                    >
                      <AlertTriangle size={14} className="me-1 text-warning" />
                      Email & tác vụ bị lỗi
                      <CBadge
                        color={outboxIssuesCount > 0 ? 'danger' : 'secondary'}
                        className="ms-2"
                      >
                        {filteredOutboxIssues.length}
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
                      Sự cố hệ thống hôm nay
                      <CBadge
                        color={(data.logs?.errorCountToday ?? 0) > 0 ? 'danger' : 'secondary'}
                        className="ms-2"
                      >
                        {data.logs?.errorCountToday ?? 0}
                      </CBadge>
                    </CNavLink>
                  </CNavItem>
                </CNav>

                <CInputGroup size="sm" style={{ maxWidth: 280 }}>
                  <CInputGroupText className="bg-light">
                    <Search size={14} />
                  </CInputGroupText>
                  <CFormInput
                    placeholder="Tìm theo nội dung hoặc mã..."
                    value={searchQuery}
                    onChange={(e) => handleSearchChange(e.target.value)}
                  />
                </CInputGroup>
              </div>
            </CCardHeader>

            <CCardBody className="p-0">
              {activeLogTab === 'outbox' && (
                <>
                  {filteredOutboxIssues.length === 0 ? (
                    <div className="p-4 text-center text-muted">
                      <CheckCircle2 size={26} className="text-success mb-2" />
                      <div>
                        {searchQuery.trim()
                          ? 'Không tìm thấy email hoặc tác vụ nào khớp từ khóa.'
                          : 'Tất cả email và tác vụ nền đều gửi thành công, không có mục bị lỗi.'}
                      </div>
                    </div>
                  ) : (
                    <>
                      <CTable hover responsive className="mb-0 align-middle small">
                        <CTableHead color="light">
                          <CTableRow>
                            <CTableHeaderCell>Công việc</CTableHeaderCell>
                            <CTableHeaderCell className="text-center">Tình trạng</CTableHeaderCell>
                            <CTableHeaderCell className="text-center">Thử lại</CTableHeaderCell>
                            <CTableHeaderCell>Thời điểm</CTableHeaderCell>
                            <CTableHeaderCell>Lý do</CTableHeaderCell>
                          </CTableRow>
                        </CTableHead>
                        <CTableBody>
                          {outboxPagination.pagedItems.map((issue) => {
                            const rowKey = `outbox-${issue.id}`
                            const msg = formatFriendlyError(issue.error)
                            const isLong = msg.length > 110
                            const expanded = Boolean(expandedRowKeys[rowKey])
                            return (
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
                                  {issue.retryCount} lần
                                </CTableDataCell>
                                <CTableDataCell className="text-nowrap">
                                  {issue.occurredAtVn}
                                </CTableDataCell>
                                <CTableDataCell className="text-danger">
                                  {isLong && !expanded ? `${msg.slice(0, 110)}… ` : `${msg} `}
                                  {isLong && (
                                    <button
                                      type="button"
                                      className="btn btn-link btn-sm p-0 text-decoration-none"
                                      onClick={() => toggleExpand(rowKey)}
                                    >
                                      {expanded ? 'Thu gọn' : 'Xem thêm'}
                                    </button>
                                  )}
                                </CTableDataCell>
                              </CTableRow>
                            )
                          })}
                        </CTableBody>
                      </CTable>

                      <div className="px-3 pb-2">
                        <AppPagination
                          page={outboxPagination.page}
                          pageSize={outboxPagination.pageSize}
                          totalCount={outboxPagination.totalCount}
                          totalPages={outboxPagination.totalPages}
                          pageSizeOptions={[5, 10, 20]}
                          unitLabel="mục lỗi"
                          compact
                          onPageChange={outboxPagination.setPage}
                          onPageSizeChange={outboxPagination.setPageSize}
                        />
                      </div>
                    </>
                  )}
                </>
              )}

              {activeLogTab === 'errors' && (
                <>
                  {filteredErrors.length === 0 ? (
                    <div className="p-4 text-center text-muted">
                      <CheckCircle2 size={26} className="text-success mb-2" />
                      <div>
                        {searchQuery.trim()
                          ? 'Không tìm thấy sự cố nào khớp từ khóa.'
                          : 'Hôm nay chưa ghi nhận sự cố nào trên máy chủ.'}
                      </div>
                    </div>
                  ) : (
                    <>
                      <CTable hover responsive className="mb-0 align-middle small">
                        <CTableHead color="light">
                          <CTableRow>
                            <CTableHeaderCell>Thời điểm</CTableHeaderCell>
                            <CTableHeaderCell>Mã tra cứu</CTableHeaderCell>
                            <CTableHeaderCell>Mô tả sự cố</CTableHeaderCell>
                          </CTableRow>
                        </CTableHead>
                        <CTableBody>
                          {errorPagination.pagedItems.map((errItem, idx) => {
                            const rowKey = `err-${errItem.traceId}-${errItem.timestampVn}-${idx}`
                            const msg = formatFriendlyError(errItem.message)
                            const isLong = msg.length > 130
                            const expanded = Boolean(expandedRowKeys[rowKey])
                            return (
                              <CTableRow key={rowKey}>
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
                                  {isLong && !expanded ? `${msg.slice(0, 130)}… ` : `${msg} `}
                                  {isLong && (
                                    <button
                                      type="button"
                                      className="btn btn-link btn-sm p-0 text-decoration-none"
                                      onClick={() => toggleExpand(rowKey)}
                                    >
                                      {expanded ? 'Thu gọn' : 'Xem thêm'}
                                    </button>
                                  )}
                                </CTableDataCell>
                              </CTableRow>
                            )
                          })}
                        </CTableBody>
                      </CTable>

                      <div className="px-3 pb-2">
                        <AppPagination
                          page={errorPagination.page}
                          pageSize={errorPagination.pageSize}
                          totalCount={errorPagination.totalCount}
                          totalPages={errorPagination.totalPages}
                          pageSizeOptions={[5, 10, 20]}
                          unitLabel="sự cố"
                          compact
                          onPageChange={errorPagination.setPage}
                          onPageSizeChange={errorPagination.setPageSize}
                        />
                      </div>
                    </>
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
