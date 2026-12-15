import { useState, type ReactNode } from 'react'
import {
  CButton,
  CCol,
  CModal,
  CModalBody,
  CModalHeader,
  CModalTitle,
  CRow,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react'

import auditLogService from 'src/services/auditLogService'
import {
  formatDateTime,
  humanize,
  prettyJson,
} from 'src/views/activities/utils/logHelpers'
import { useAsync } from 'src/views/activities/hooks/useAsync'
import { ActionBadge } from 'src/views/activities/common/Badges'
import { parseUserAgent } from 'src/views/pages/SessionManagement/components/sessionUtils'
import ToastAlert from 'src/components/ToastAlert'

interface Props {
  logId: string
  onClose: () => void
}

const AUDIT_FIELD_LABELS: Record<string, string> = {
  title: 'Tiêu đề',
  name: 'Tên',
  code: 'Mã',
  description: 'Mô tả',
  status: 'Trạng thái',
  priority: 'Mức độ ưu tiên',
  startdate: 'Ngày bắt đầu',
  enddate: 'Ngày kết thúc',
  duedate: 'Hạn chót',
  completeddate: 'Ngày hoàn thành',
  progress: 'Tiến độ (%)',
  columnid: 'Cột trạng thái',
  columnname: 'Tên cột',
  boardid: 'Bảng công việc',
  projectid: 'Mã dự án',
  departmentid: 'Phòng ban',
  managerid: 'Quản lý dự án',
  oldmanagerid: 'Quản lý cũ',
  newmanagerid: 'Quản lý mới',
  assigneeid: 'Người thực hiện',
  assigneeids: 'Danh sách người thực hiện',
  employeeid: 'Nhân viên',
  userid: 'Tài khoản',
  role: 'Vai trò',
  isactive: 'Đang hoạt động',
  isdeleted: 'Đã xóa',
  iscompleted: 'Đã hoàn thành',
  email: 'Email',
  fullname: 'Họ và tên',
  username: 'Tên đăng nhập',
  phonenumber: 'Số điện thoại',
  positionid: 'Chức vụ',
  content: 'Nội dung',
  orderindex: 'Thứ tự',
  reason: 'Lý do',
  statusreason: 'Lý do đổi trạng thái',
  checklistid: 'Danh sách kiểm tra',
  checklistitemid: 'Mục kiểm tra',
  taskid: 'Công việc',
  labelid: 'Nhãn',
  color: 'Màu sắc',
}

const AUDIT_VALUE_LABELS: Record<string, string> = {
  todo: 'Cần làm',
  inprogress: 'Đang thực hiện',
  review: 'Chờ duyệt',
  done: 'Hoàn thành',
  planning: 'Đang lên kế hoạch',
  active: 'Đang hoạt động',
  onhold: 'Tạm dừng',
  completed: 'Đã hoàn thành',
  cancelled: 'Đã hủy',
  incomplete: 'Chưa hoàn thành',
  low: 'Thấp',
  medium: 'Trung bình',
  high: 'Cao',
  critical: 'Khẩn cấp',
  true: 'Có',
  false: 'Không',
}

function parseJsonObject(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>
    }
    return null
  } catch {
    return null
  }
}

function formatAuditFieldLabel(key: string): string {
  const normalized = key.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()
  return AUDIT_FIELD_LABELS[normalized] ?? humanize(key)
}

function formatAuditFieldValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'Có' : 'Không'
  if (typeof value === 'number') return String(value)
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return '—'
    const lower = trimmed.toLowerCase()
    if (AUDIT_VALUE_LABELS[lower]) return AUDIT_VALUE_LABELS[lower]
    // Định dạng ISO DateTime sang dd/MM/yyyy HH:mm
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(trimmed)) {
      return formatDateTime(trimmed, false)
    }
    // Định dạng GUID gọn hơn
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) {
      return `Mã #${trimmed.slice(0, 8).toUpperCase()}`
    }
    return trimmed
  }
  if (Array.isArray(value)) {
    if (value.length === 0) return 'Không có'
    return value.map((item) => formatAuditFieldValue(item)).join(', ')
  }
  return JSON.stringify(value)
}

function InfoRow({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="d-flex gap-2 py-2 small border-bottom">
      <span
        className="text-body-secondary flex-shrink-0"
        style={{ width: 155 }}
      >
        {label}
      </span>
      <span className="text-break">{children}</span>
    </div>
  )
}

function ValueBox({
  title,
  json,
}: {
  title: string
  json: string | null
}) {
  const text = prettyJson(json)

  return (
    <div
      className="bg-body-tertiary rounded p-3 h-100"
      style={{ minHeight: 150 }}
    >
      <div className="small fw-semibold mb-2">{title}</div>

      {text ? (
        <pre
          className="small mb-0"
          style={{
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            maxHeight: 280,
            overflowY: 'auto',
          }}
        >
          {text}
        </pre>
      ) : (
        <div className="small text-body-secondary">
          Không có dữ liệu
        </div>
      )}
    </div>
  )
}

export default function AuditDetailPanel({ logId, onClose }: Props) {
  const [showRawJson, setShowRawJson] = useState(false)
  const {
    data: log,
    loading,
    error,
  } = useAsync(
    () => auditLogService.getAuditLogDetail(logId),
    [logId],
  )

  const oldObj = log ? parseJsonObject(log.oldValues) : null
  const newObj = log ? parseJsonObject(log.newValues) : null
  const allKeys = Array.from(
    new Set([
      ...(oldObj ? Object.keys(oldObj) : []),
      ...(newObj ? Object.keys(newObj) : []),
    ]),
  )

  return (
    <CModal
      visible
      onClose={onClose}
      alignment="center"
      size="xl"
      scrollable
      backdrop="static"
      aria-labelledby="audit-detail-modal-title"
    >
      <CModalHeader>
        <CModalTitle id="audit-detail-modal-title">
          Chi tiết nhật ký kiểm toán
        </CModalTitle>
      </CModalHeader>

      <CModalBody>
        {loading && (
          <div className="text-center py-5">
            <CSpinner />
            <div className="small text-body-secondary mt-2">
              Đang tải chi tiết nhật ký...
            </div>
          </div>
        )}

        <ToastAlert message={error} />

        {!loading && !error && log && (
          <>
            <div className="d-flex flex-wrap align-items-center gap-2 text-body-secondary mb-4">
              <ActionBadge action={log.action} />

              <span className="small">
                Thời gian: {formatDateTime(log.createdAt)}
              </span>

              <span className="small">·</span>

              <span className="small">
                Người thực hiện: {log.actorName || 'Hệ thống'}
              </span>
            </div>

            <h6 className="fw-semibold mb-3">
              Thông tin chung
            </h6>

            <div className="mb-4">
              <InfoRow label="Hành động">
                {humanize(log.action)}
              </InfoRow>

              <InfoRow label="Phân hệ">
                {humanize(log.module)}
              </InfoRow>

              <InfoRow label="Đối tượng">
                {humanize(log.entityType)}
              </InfoRow>

              <InfoRow label="Mã tham chiếu">
                {log.entityId ? `#${log.entityId.slice(0, 8).toUpperCase()}` : '—'}
              </InfoRow>

              <InfoRow label="Người thực hiện">
                {log.actorName || 'Hệ thống'}
                {log.actorCode ? ` (Mã NV: ${log.actorCode})` : ''}
              </InfoRow>

              <InfoRow label="Thiết bị / Trình duyệt">
                <span title={log.userAgent || undefined}>
                  {log.userAgent ? parseUserAgent(log.userAgent) : 'Không xác định'}
                </span>
              </InfoRow>

              <InfoRow label="Địa chỉ mạng (IP)">
                {log.ipAddress || 'Không ghi nhận'}
              </InfoRow>
            </div>

            <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
              <h6 className="fw-semibold mb-0">
                Chi tiết dữ liệu thay đổi
              </h6>
              {(log.oldValues || log.newValues) && (
                <CButton
                  color="secondary"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowRawJson((prev) => !prev)}
                >
                  {showRawJson ? 'Ẩn dữ liệu kỹ thuật (JSON)' : 'Xem dữ liệu kỹ thuật (JSON)'}
                </CButton>
              )}
            </div>

            {allKeys.length > 0 ? (
              <div className="table-responsive border rounded mb-4">
                <CTable small hover align="middle" className="mb-0">
                  <CTableHead color="light">
                    <CTableRow>
                      <CTableHeaderCell style={{ width: '26%' }}>Thông tin</CTableHeaderCell>
                      <CTableHeaderCell style={{ width: '37%' }}>Trước thay đổi</CTableHeaderCell>
                      <CTableHeaderCell style={{ width: '37%' }}>Sau thay đổi</CTableHeaderCell>
                    </CTableRow>
                  </CTableHead>
                  <CTableBody>
                    {allKeys.map((key) => {
                      const beforeText = formatAuditFieldValue(oldObj?.[key])
                      const afterText = formatAuditFieldValue(newObj?.[key])
                      const isChanged = beforeText !== afterText
                      return (
                        <CTableRow key={key}>
                          <CTableDataCell className="fw-semibold text-dark">
                            {formatAuditFieldLabel(key)}
                          </CTableDataCell>
                          <CTableDataCell className="text-body-secondary text-break">
                            {beforeText}
                          </CTableDataCell>
                          <CTableDataCell
                            className={`text-break ${isChanged ? 'fw-semibold text-primary' : 'text-body-secondary'}`}
                          >
                            {afterText}
                          </CTableDataCell>
                        </CTableRow>
                      )
                    })}
                  </CTableBody>
                </CTable>
              </div>
            ) : (
              <div className="small text-body-secondary bg-body-tertiary rounded p-3 mb-4">
                Không có dữ liệu chi tiết thay đổi nào được ghi nhận cho thao tác này.
              </div>
            )}

            {showRawJson && (log.oldValues || log.newValues) && (
              <CRow className="g-3 mb-4">
                <CCol xs={12} md={6}>
                  <ValueBox
                    title="Dữ liệu cũ (JSON)"
                    json={log.oldValues}
                  />
                </CCol>

                <CCol xs={12} md={6}>
                  <ValueBox
                    title="Dữ liệu mới (JSON)"
                    json={log.newValues}
                  />
                </CCol>
              </CRow>
            )}

            <h6 className="fw-semibold mb-2">Mô tả thao tác</h6>

            <p className="small mb-0 text-body-secondary text-break">
              {log.description || 'Không có mô tả.'}
            </p>
          </>
        )}
      </CModalBody>
    </CModal>
  )
}
