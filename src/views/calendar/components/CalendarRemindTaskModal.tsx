import React, { useEffect, useState } from 'react'
import {
  CAlert,
  CBadge,
  CButton,
  CFormCheck,
  CFormLabel,
  CFormTextarea,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilBell, cilClock, cilFolder, cilSend } from '@coreui/icons'
import toast from 'react-hot-toast'
import { calendarService } from 'src/services/calendarService'
import { CalendarRemindTargetScope, CalendarTaskDto } from 'src/types/calendar'
import {
  formatDisplayDate,
  getDeadlineCountdownInfo,
  getStatusLabelVi,
  renderPriorityBadge,
  renderStatusBadge,
} from '../calendarHelpers'

interface CalendarRemindTaskModalProps {
  task: CalendarTaskDto | null
  onClose: () => void
}

const QUICK_MESSAGES = [
  'Nhờ các thành viên bám sát tiến độ để hoàn thành đúng thời hạn nhé!',
  'Đầu việc này đang cần đẩy nhanh, anh/chị cập nhật kết quả sớm giúp PM nhé!',
  'Vui lòng kiểm tra và hoàn tất nghiệm thu công việc này đúng kế hoạch.',
]

export const CalendarRemindTaskModal: React.FC<CalendarRemindTaskModalProps> = ({
  task,
  onClose,
}) => {
  const [targetScope, setTargetScope] = useState<CalendarRemindTargetScope>('project')
  const [customMessage, setCustomMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!task) return
    setTargetScope('project')
    setCustomMessage('')
    setError(null)
  }, [task])

  if (!task || !task.canRemind) return null

  const countdown = getDeadlineCountdownInfo(task.dueDate)
  const statusVi = getStatusLabelVi(task.status)

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setSending(true)
      setError(null)
      const res = await calendarService.remindCalendarTask(task.id, {
        targetScope,
        customMessage: customMessage.trim() || undefined,
      })
      toast.success(
        `Đã gửi nhắc việc "${res.taskTitle}" (${countdown.badgeLabel}) tới ${res.recipientCount} thành viên!`,
      )
      onClose()
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Không thể gửi thông báo nhắc việc lúc này.',
      )
    } finally {
      setSending(false)
    }
  }

  return (
    <CModal visible={Boolean(task)} onClose={() => !sending && onClose()} alignment="center" size="lg">
      <form onSubmit={(e) => void handleSend(e)}>
        <CModalHeader className="border-bottom">
          <CModalTitle className="d-flex flex-wrap align-items-center gap-2 fw-bold text-dark fs-5">
            <span
              className="rounded-circle bg-warning bg-opacity-25 text-warning-emphasis d-inline-flex align-items-center justify-content-center"
              style={{ width: '36px', height: '36px' }}
            >
              <CIcon icon={cilBell} />
            </span>
            <span>Nhắc công việc cần làm & thời hạn (Dành cho PM / Admin)</span>
          </CModalTitle>
        </CModalHeader>

        <CModalBody className="p-4">
          {error && (
            <CAlert color="danger" className="py-2 small">
              {error}
            </CAlert>
          )}

          {/* Thông tin công việc cần làm + Số ngày còn đến hạn */}
          <div className="p-3 rounded-3 bg-light border mb-3">
            <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
              <div className="fw-bold text-dark fs-6">{task.title}</div>
              <div className="d-flex align-items-center gap-1 flex-wrap">
                <CBadge
                  color={countdown.badgeColor}
                  className={countdown.badgeColor === 'warning' ? 'text-dark px-2 py-1' : 'px-2 py-1'}
                >
                  <CIcon icon={cilClock} size="sm" className="me-1" />
                  {countdown.badgeLabel}
                </CBadge>
                {renderStatusBadge(task.status)}
                {renderPriorityBadge(task.priority)}
              </div>
            </div>

            <div className="d-flex flex-wrap align-items-center gap-3 small text-secondary">
              <span className="d-inline-flex align-items-center gap-1 text-dark fw-semibold">
                <CIcon icon={cilFolder} size="sm" className="text-primary" />
                {task.projectName}
              </span>
              <span>
                Hạn hoàn thành: <strong className="text-dark">{formatDisplayDate(task.dueDate)}</strong>
              </span>
              <span>
                Người thực hiện:{' '}
                <strong className="text-dark">
                  {task.assignees?.length
                    ? task.assignees.map((a) => a.name).join(', ')
                    : 'Chưa gán người nhận'}
                </strong>
              </span>
            </div>
          </div>

          {/* Xem trước nội dung thông báo sẽ gửi */}
          <div className="p-3 rounded-3 border border-info-subtle bg-info bg-opacity-10 mb-4">
            <div className="small fw-bold text-dark mb-1">
              Nội dung thông báo Realtime sẽ gửi đến thành viên:
            </div>
           <div className="text-dark" style={{ fontSize: '13.5px' }}>
            Bạn cần thực hiện công việc{' '}
            <strong>'{task.title}'</strong>
            {task.projectName && (
              <> trong dự án <strong>'{task.projectName}'</strong></>
            )}.
            {customMessage.trim() && (
              <> Ghi chú: {customMessage.trim()}</>
            )}
          </div>
          </div>

          {/* Chọn đối tượng nhận thông báo realtime */}
          <div className="mb-3">
            <CFormLabel className="fw-bold text-dark mb-2">
              Gửi thông báo tới ai?
            </CFormLabel>
            <div className="d-flex flex-column gap-2">
              <label
                className={`p-3 rounded-3 border d-flex align-items-start gap-2 ${
                  targetScope === 'project'
                    ? 'border-primary bg-primary bg-opacity-10'
                    : 'border-secondary-subtle bg-white'
                }`}
                style={{ cursor: 'pointer' }}
              >
                <CFormCheck
                  type="radio"
                  name="remindTargetScope"
                  checked={targetScope === 'project'}
                  onChange={() => setTargetScope('project')}
                  className="mt-1"
                />
                <div>
                  <div className="fw-bold text-dark">
                    Toàn bộ thành viên trong dự án "{task.projectName}"
                    <CBadge color="primary" className="ms-2">Mặc định</CBadge>
                  </div>
                  <div className="small text-secondary">
                    Đẩy thông báo tới toàn bộ thành viên đang hoạt động trong dự án.
                  </div>
                </div>
              </label>

              <label
                className={`p-3 rounded-3 border d-flex align-items-start gap-2 ${
                  targetScope === 'task'
                    ? 'border-primary bg-primary bg-opacity-10'
                    : 'border-secondary-subtle bg-white'
                }`}
                style={{ cursor: 'pointer' }}
              >
                <CFormCheck
                  type="radio"
                  name="remindTargetScope"
                  checked={targetScope === 'task'}
                  onChange={() => setTargetScope('task')}
                  className="mt-1"
                />
                <div>
                  <div className="fw-bold text-dark">
                    Nhóm liên quan trực tiếp (Người thực hiện, Người giao & Người theo dõi)
                  </div>
                  <div className="small text-secondary">
                    Chỉ gửi cho những thành viên đang trực tiếp tham gia hoặc theo dõi đầu việc này.
                  </div>
                </div>
              </label>

              {task.assignees && task.assignees.length > 0 && (
                <label
                  className={`p-3 rounded-3 border d-flex align-items-start gap-2 ${
                    targetScope === 'assignees'
                      ? 'border-primary bg-primary bg-opacity-10'
                      : 'border-secondary-subtle bg-white'
                  }`}
                  style={{ cursor: 'pointer' }}
                >
                  <CFormCheck
                    type="radio"
                    name="remindTargetScope"
                    checked={targetScope === 'assignees'}
                    onChange={() => setTargetScope('assignees')}
                    className="mt-1"
                  />
                  <div>
                    <div className="fw-bold text-dark">
                      Chỉ người được giao ({task.assignees.map((a) => a.name).join(', ')})
                    </div>
                    <div className="small text-secondary">
                      Nhắc riêng người đang chịu trách nhiệm thực hiện chính.
                    </div>
                  </div>
                </label>
              )}
            </div>
          </div>

          {/* Ghi chú thêm của PM / Admin */}
          <div>
            <CFormLabel className="fw-bold text-dark mb-2">
              Ghi chú chỉ đạo thêm (tùy chọn)
            </CFormLabel>
            <div className="d-flex flex-wrap gap-2 mb-2">
              {QUICK_MESSAGES.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCustomMessage(preset)}
                  className="btn btn-sm btn-light border text-dark text-start"
                  style={{ fontSize: '12.5px' }}
                >
                  + {preset}
                </button>
              ))}
            </div>
            <CFormTextarea
              rows={2}
              maxLength={300}
              placeholder="Nhập ghi chú thêm từ Quản lý dự án / Admin (nếu có)..."
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
            />
            <div className="text-end small text-secondary mt-1">
              {customMessage.length}/300 ký tự
            </div>
          </div>
        </CModalBody>

        <CModalFooter>
          <CButton
            color="secondary"
            variant="outline"
            onClick={onClose}
            disabled={sending}
            style={{ minHeight: '40px' }}
          >
            Hủy
          </CButton>
          <CButton
            type="submit"
            color="warning"
            className="fw-bold text-dark px-4"
            disabled={sending}
            style={{ minHeight: '40px' }}
          >
            {sending ? (
              <>
                <CSpinner size="sm" className="me-2" />
                Đang gửi realtime...
              </>
            ) : (
              <>
                <CIcon icon={cilSend} className="me-2" />
                Gửi thông báo nhắc ngay
              </>
            )}
          </CButton>
        </CModalFooter>
      </form>
    </CModal>
  )
}
