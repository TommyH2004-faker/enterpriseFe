import React from 'react'
import {
  CAlert,
  CBadge,
  CButton,
  CCol,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CProgress,
  CRow,
  CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import {
  cilBell,
  cilCheckCircle,
  cilClock,
  cilFolder,
  cilReload,
  cilWarning,
} from '@coreui/icons'
import { Lightbulb, Sparkles } from 'lucide-react'
import { CalendarAiSummaryResponseDto, CalendarTaskDto } from 'src/types/calendar'
import { formatCachedTime } from 'src/utils/aiResultCache'
import {
  formatDisplayDate,
  renderPriorityBadge,
  renderStatusBadge,
} from '../calendarHelpers'

interface CalendarAiSummaryModalProps {
  visible: boolean
  loading: boolean
  error: string | null
  data: CalendarAiSummaryResponseDto | null
  cachedAt?: number | null
  onClose: () => void
  onRefresh: () => void
  onSelectTask: (task: CalendarTaskDto) => void
  onRemindTask: (task: CalendarTaskDto) => void
}

export const CalendarAiSummaryModal: React.FC<CalendarAiSummaryModalProps> = ({
  visible,
  loading,
  error,
  data,
  cachedAt,
  onClose,
  onRefresh,
  onSelectTask,
  onRemindTask,
}) => {
  return (
    <CModal visible={visible} onClose={onClose} alignment="center" size="xl" scrollable>
      <CModalHeader className="border-bottom bg-light">
        <CModalTitle className="d-flex flex-wrap align-items-center gap-2 fw-bold text-dark fs-5">
          <Sparkles size={20} className="text-primary" />
          <span>Trợ lý AI Tổng hợp Lịch công việc</span>
          {data && (
            <>
              <CBadge color="primary" className="px-2 py-1">
                {data.scopeLabel}
              </CBadge>
              <CBadge color="secondary" className="px-2 py-1">
                {data.periodLabel}
              </CBadge>
            </>
          )}
        </CModalTitle>
      </CModalHeader>

      <CModalBody className="p-4">
        {loading && (
          <div className="text-center py-5">
            <CSpinner color="primary" />
            <div className="fw-semibold text-dark mt-3">
              Đang đối chiếu số liệu chuẩn 100% từ cơ sở dữ liệu và tổng hợp báo cáo...
            </div>
          </div>
        )}

        {!loading && error && (
          <CAlert color="danger" className="d-flex justify-content-between align-items-center">
            <span>{error}</span>
            <CButton color="danger" variant="outline" size="sm" onClick={onRefresh}>
              Thử lại
            </CButton>
          </CAlert>
        )}

        {!loading && !error && data && (
          <div className="d-flex flex-column gap-4">
            {/* 6 chỉ số chuẩn xác 100% từ hệ thống */}
            <CRow className="g-3">
              <CCol xs={6} md={4} xl={2}>
                <div className="p-3 rounded-3 border bg-white h-100 text-center">
                  <div className="small text-secondary fw-semibold">Tổng việc trong kỳ</div>
                  <div className="fs-3 fw-bold text-dark my-1">{data.totalScheduledTasks}</div>
                  <div className="small text-secondary">Có ngày trên lịch</div>
                </div>
              </CCol>

              <CCol xs={6} md={4} xl={2}>
                <div className="p-3 rounded-3 border border-success-subtle bg-success bg-opacity-10 h-100 text-center">
                  <div className="small text-success fw-semibold">Đã hoàn thành</div>
                  <div className="fs-3 fw-bold text-success my-1">{data.doneCount}</div>
                  <div className="small text-success fw-semibold">
                    Tỷ lệ: {data.completionRatePercent}%
                  </div>
                </div>
              </CCol>

              <CCol xs={6} md={4} xl={2}>
                <div className="p-3 rounded-3 border bg-light h-100 text-center">
                  <div className="small text-secondary fw-semibold">Cần làm (Todo)</div>
                  <div className="fs-3 fw-bold text-dark my-1">{data.todoCount}</div>
                  <div className="small text-secondary">Chưa bắt đầu</div>
                </div>
              </CCol>

              <CCol xs={6} md={4} xl={2}>
                <div className="p-3 rounded-3 border border-info-subtle bg-info bg-opacity-10 h-100 text-center">
                  <div className="small text-dark fw-semibold">Đang thực hiện</div>
                  <div className="fs-3 fw-bold text-primary my-1">{data.inProgressCount}</div>
                  <div className="small text-secondary">Đang triển khai</div>
                </div>
              </CCol>

              <CCol xs={6} md={4} xl={2}>
                <div className="p-3 rounded-3 border border-warning-subtle bg-warning bg-opacity-10 h-100 text-center">
                  <div className="small text-dark fw-semibold">Chờ duyệt</div>
                  <div className="fs-3 fw-bold text-warning-emphasis my-1">{data.reviewCount}</div>
                  <div className="small text-secondary">Cần nghiệm thu</div>
                </div>
              </CCol>

              <CCol xs={6} md={4} xl={2}>
                <div className="p-3 rounded-3 border border-danger-subtle bg-danger bg-opacity-10 h-100 text-center">
                  <div className="small text-danger fw-semibold">Quá hạn</div>
                  <div className="fs-3 fw-bold text-danger my-1">{data.overdueCount}</div>
                  <div className="small text-secondary">
                    +{data.unscheduledCount} chưa xếp lịch
                  </div>
                </div>
              </CCol>
            </CRow>

            {/* Khối nhận định tổng hợp AI + Đề xuất hành động */}
            <div className="p-4 rounded-3 border border-info bg-info bg-opacity-10">
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
                <h6 className="mb-0 fw-bold text-dark d-flex align-items-center gap-2">
                  <Lightbulb size={18} className="text-info flex-shrink-0" />
                  <span>Đánh giá tổng quan &amp; Đề xuất điều phối</span>
                </h6>
                <span className="badge bg-white text-secondary border">
                  Chuẩn xác 100% theo quyền hiện tại
                </span>
              </div>

              <p className="text-dark mb-3" style={{ fontSize: '14.5px', lineHeight: 1.6 }}>
                {data.executiveSummary}
              </p>

              {data.actionRecommendations.length > 0 && (
                <div className="bg-white rounded-3 p-3 border">
                  <div className="fw-bold text-dark small text-uppercase mb-2">
                    Khuyến nghị hành động tiếp theo:
                  </div>
                  <ul className="mb-0 ps-3 d-flex flex-column gap-1">
                    {data.actionRecommendations.map((rec, idx) => (
                      <li key={idx} className="text-dark" style={{ fontSize: '14px' }}>
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* 2 cột đối chiếu: Công việc đang cần xử lý vs Công việc đã hoàn thành */}
            <CRow className="g-4">
              <CCol xs={12} lg={7}>
                <div className="border rounded-3 h-100 overflow-hidden bg-white">
                  <div className="px-3 py-3 bg-light border-bottom d-flex justify-content-between align-items-center">
                    <span className="fw-bold text-dark d-flex align-items-center gap-2">
                      <CIcon icon={cilClock} className="text-primary" />
                      Công việc đang cần làm ({data.needActionTasks.length})
                    </span>
                    {data.needActionTasks.some((x) => x.canRemind) && (
                      <span className="small text-secondary">PM / Admin bấm chuông để nhắc hạn</span>
                    )}
                  </div>

                  <div className="p-3 d-flex flex-column gap-2" style={{ maxHeight: '380px', overflowY: 'auto' }}>
                    {data.needActionTasks.length === 0 ? (
                      <div className="text-center py-4 text-secondary">
                        <CIcon icon={cilCheckCircle} size="xl" className="text-success mb-2" />
                        <div>Tất cả công việc có lịch trong kỳ đã hoàn thành!</div>
                      </div>
                    ) : (
                      data.needActionTasks.map((t) => (
                        <div
                          key={t.id}
                          className={`p-3 rounded-3 border d-flex justify-content-between align-items-start gap-2 ${
                            t.isOverdue
                              ? 'border-danger bg-danger bg-opacity-10'
                              : 'border-light-subtle bg-light bg-opacity-50'
                          }`}
                        >
                          <div
                            className="min-w-0 flex-grow-1"
                            style={{ cursor: 'pointer' }}
                            onClick={() => {
                              onSelectTask(t)
                            }}
                          >
                            <div className="d-flex align-items-center gap-2 mb-1">
                              {t.isOverdue && (
                                <CIcon icon={cilWarning} size="sm" className="text-danger flex-shrink-0" />
                              )}
                              <span className="fw-bold text-dark text-truncate">{t.title}</span>
                            </div>
                            <div className="small text-secondary d-flex flex-wrap gap-2 align-items-center">
                              <span className="text-dark fw-medium">{t.projectName}</span>
                              <span>• Hạn: {formatDisplayDate(t.dueDate)}</span>
                              <span>
                                • Người nhận:{' '}
                                {t.assignees?.length
                                  ? t.assignees.map((a) => a.name).join(', ')
                                  : 'Chưa giao'}
                              </span>
                            </div>
                            <div className="d-flex align-items-center gap-1 mt-2">
                              {renderStatusBadge(t.status)}
                              {renderPriorityBadge(t.priority)}
                            </div>
                          </div>

                          {t.canRemind && (
                            <CButton
                              color="warning"
                              size="sm"
                              className="fw-semibold text-dark flex-shrink-0"
                              style={{ minHeight: '36px' }}
                              title="Nhắc công việc cần làm & số ngày còn đến hạn (Chỉ PM / Admin)"
                              onClick={() => onRemindTask(t)}
                            >
                              <CIcon icon={cilBell} size="sm" className="me-1" />
                              Nhắc
                            </CButton>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </CCol>

              <CCol xs={12} lg={5}>
                <div className="border rounded-3 h-100 overflow-hidden bg-white">
                  <div className="px-3 py-3 bg-light border-bottom d-flex justify-content-between align-items-center">
                    <span className="fw-bold text-dark d-flex align-items-center gap-2">
                      <CIcon icon={cilCheckCircle} className="text-success" />
                      Công việc đã hoàn thành ({data.completedTasks.length})
                    </span>
                  </div>

                  <div className="p-3 d-flex flex-column gap-2" style={{ maxHeight: '380px', overflowY: 'auto' }}>
                    {data.completedTasks.length === 0 ? (
                      <div className="text-center py-4 text-secondary small">
                        Chưa có công việc nào hoàn thành trong khoảng thời gian này.
                      </div>
                    ) : (
                      data.completedTasks.map((t) => (
                        <div
                          key={t.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => {
                            onSelectTask(t)
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault()
                              onSelectTask(t)
                            }
                          }}
                          className="p-3 rounded-3 border border-success-subtle bg-success bg-opacity-10"
                          style={{ cursor: 'pointer' }}
                        >
                          <div className="fw-semibold text-dark">{t.title}</div>
                          <div className="small text-secondary mt-1">
                            Dự án: <strong className="text-dark">{t.projectName}</strong> • Hạn:{' '}
                            {formatDisplayDate(t.dueDate)}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </CCol>
            </CRow>

            {/* Thống kê theo từng dự án */}
            {data.projectBreakdown.length > 0 && (
              <div className="border rounded-3 overflow-hidden bg-white">
                <div className="px-3 py-2 bg-light border-bottom fw-bold text-dark d-flex align-items-center gap-2">
                  <CIcon icon={cilFolder} className="text-primary" />
                  Phân bổ tiến độ theo từng dự án trong kỳ
                </div>
                <div className="p-3 d-flex flex-column gap-3">
                  {data.projectBreakdown.map((proj) => {
                    const pct =
                      proj.totalTasks > 0
                        ? Math.round((proj.doneCount / proj.totalTasks) * 100)
                        : 0
                    return (
                      <div key={proj.projectId}>
                        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
                          <span className="fw-bold text-dark">{proj.projectName}</span>
                          <div className="d-flex align-items-center gap-2 small">
                            <span className="text-success fw-semibold">
                              Xong: {proj.doneCount}/{proj.totalTasks} ({pct}%)
                            </span>
                            <span className="text-primary fw-semibold">
                              Cần làm: {proj.needActionCount}
                            </span>
                            {proj.overdueCount > 0 && (
                              <CBadge color="danger">Quá hạn: {proj.overdueCount}</CBadge>
                            )}
                          </div>
                        </div>
                        <CProgress
                          value={pct}
                          color={proj.overdueCount > 0 ? 'danger' : pct === 100 ? 'success' : 'primary'}
                          height={8}
                        />
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </CModalBody>

      <CModalFooter className="d-flex justify-content-between align-items-center flex-wrap gap-2">
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <CButton
            color="primary"
            variant="outline"
            onClick={onRefresh}
            disabled={loading}
            style={{ minHeight: '40px' }}
          >
            <CIcon icon={cilReload} className="me-1" />
            Phân tích lại
          </CButton>
          {cachedAt && !loading && (
            <span className="small text-body-secondary">
              Đã lưu kết quả lúc {formatCachedTime(cachedAt)}
            </span>
          )}
        </div>
        <CButton color="secondary" onClick={onClose} style={{ minHeight: '40px' }}>
          Đóng
        </CButton>
      </CModalFooter>
    </CModal>
  )
}
