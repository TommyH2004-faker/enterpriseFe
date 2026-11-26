import React, { useEffect, useState } from 'react'
import {
  CBadge,
  CButton,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CNav,
  CNavItem,
  CNavLink,
  CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilList, cilCommentSquare, cilCheckCircle, cilLockLocked } from '@coreui/icons'
import toast from 'react-hot-toast'
import aiAssistantService, { TaskBreakdownDto, TaskSummaryDto } from 'src/services/aiAssistantService'

interface TaskAIAssistantModalProps {
  visible: boolean
  taskId: string
  taskTitle: string
  isTaskDone?: boolean
  onClose: () => void
  onChecklistApplied?: () => void
}

export const TaskAIAssistantModal: React.FC<TaskAIAssistantModalProps> = ({
  visible,
  taskId,
  taskTitle,
  isTaskDone = false,
  onClose,
  onChecklistApplied,
}) => {
  const [activeTab, setActiveTab] = useState<'breakdown' | 'summary'>('breakdown')
  const [loading, setLoading] = useState(false)
  const [breakdownResult, setBreakdownResult] = useState<TaskBreakdownDto | null>(null)
  const [summaryResult, setSummaryResult] = useState<TaskSummaryDto | null>(null)

  useEffect(() => {
    if (visible && isTaskDone) {
      setBreakdownResult(null)
    }
  }, [visible, isTaskDone])

  const extractErrorMessage = (err: any, fallback: string) =>
    err?.response?.data?.message ||
    err?.response?.data?.error?.description ||
    err?.response?.data?.detail ||
    fallback

  const handleGenerateBreakdown = async (autoApply = false) => {
    if (isTaskDone) {
      toast.error('Công việc đã hoàn thành. Vui lòng mở lại công việc trước khi chỉnh sửa Checklist.')
      return
    }
    try {
      setLoading(true)
      const res = await aiAssistantService.breakdownTask(taskId, autoApply)
      setBreakdownResult(res)
      if (autoApply) {
        toast.success(`Đã tự động tạo Checklist với ${res.items.length} đầu việc con!`)
        onChecklistApplied?.()
      } else {
        toast.success('AI đã phân tích xong đề xuất đầu việc.')
      }
    } catch (err: any) {
      toast.error(extractErrorMessage(err, 'Không thể tạo phân rã công việc bằng AI.'))
    } finally {
      setLoading(false)
    }
  }

  const handleGenerateSummary = async () => {
    try {
      setLoading(true)
      const res = await aiAssistantService.summarizeTask(taskId)
      setSummaryResult(res)
      toast.success('AI đã tóm tắt xong thảo luận.')
    } catch (err: any) {
      toast.error(extractErrorMessage(err, 'Không thể tóm tắt thảo luận bằng AI.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <CModal visible={visible} onClose={onClose} size="lg" alignment="center">
      <CModalHeader>
        <CModalTitle className="d-flex align-items-center gap-2">
          <span className="p-1 rounded-2 bg-primary bg-opacity-10 text-primary">
            ✨
          </span>
          <span>Trợ lý AI Công việc: <strong>{taskTitle}</strong></span>
        </CModalTitle>
      </CModalHeader>

      <CModalBody>
        <CNav variant="tabs" className="mb-3">
          <CNavItem>
            <CNavLink
              active={activeTab === 'breakdown'}
              onClick={() => setActiveTab('breakdown')}
              style={{ cursor: 'pointer' }}
              className="d-flex align-items-center gap-1"
            >
              <CIcon icon={cilList} /> Phân rã công việc (Breakdown)
            </CNavLink>
          </CNavItem>
          <CNavItem>
            <CNavLink
              active={activeTab === 'summary'}
              onClick={() => {
                setActiveTab('summary')
                if (!summaryResult) void handleGenerateSummary()
              }}
              style={{ cursor: 'pointer' }}
              className="d-flex align-items-center gap-1"
            >
              <CIcon icon={cilCommentSquare} /> Tóm tắt thảo luận (Summarizer)
            </CNavLink>
          </CNavItem>
        </CNav>

        {activeTab === 'breakdown' && (
          <div>
            {isTaskDone ? (
              <div className="alert alert-warning py-3 px-3 small d-flex align-items-center gap-2 mb-0">
                <CIcon icon={cilLockLocked} className="text-warning-emphasis flex-shrink-0" />
                <div>
                  <strong>Công việc đã hoàn thành.</strong> Vui lòng mở lại công việc trước khi dùng Trợ lý AI phân rã hoặc thêm Checklist. Bạn vẫn có thể sử dụng tab <strong>Tóm tắt thảo luận</strong>.
                </div>
              </div>
            ) : (
              <>
                <div className="alert alert-info py-2 px-3 small d-flex justify-content-between align-items-center mb-3">
                  <div>
                    AI sẽ phân tích tiêu đề và mô tả công việc để tự động đề xuất từ 3-6 bước thực hiện chuẩn Agile.
                  </div>
                  <CButton
                    color="primary"
                    size="sm"
                    className="text-nowrap ms-2"
                    onClick={() => void handleGenerateBreakdown(false)}
                    disabled={loading || isTaskDone}
                  >
                    {loading ? <CSpinner size="sm" className="me-1" /> : '⚡'} Phân tích lại
                  </CButton>
                </div>

                {loading && !breakdownResult && (
                  <div className="text-center py-4">
                    <CSpinner color="primary" />
                    <div className="small text-muted mt-2">AI đang phân rã các bước thực hiện...</div>
                  </div>
                )}

                {breakdownResult && (
                  <div className="mt-2">
                    <h6 className="fw-bold mb-2">Đề xuất các bước thực hiện ({breakdownResult.items.length}):</h6>
                    <ul className="list-group mb-3">
                      {breakdownResult.items.map((item, idx) => (
                        <li key={idx} className="list-group-item d-flex align-items-center gap-2">
                          <CIcon icon={cilCheckCircle} className="text-success" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="d-flex justify-content-end">
                      <CButton
                        color="success"
                        className="text-white fw-semibold"
                        onClick={() => void handleGenerateBreakdown(true)}
                        disabled={loading || isTaskDone}
                      >
                        {loading && <CSpinner size="sm" className="me-1" />}
                        Áp dụng danh sách này vào Checklist
                      </CButton>
                    </div>
                  </div>
                )}

                {!loading && !breakdownResult && (
                  <div className="text-center py-4 text-muted">
                    Bấm nút <strong>Phân tích lại</strong> để AI bắt đầu sinh các đầu việc con đề xuất.
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === 'summary' && (
          <div>
            <div className="alert alert-light border py-2 px-3 small d-flex justify-content-between align-items-center mb-3">
              <div>
                Tự động trích xuất các ý kiến, thống nhất quan trọng và danh sách hành động (Action Items) từ bình luận.
              </div>
              <CButton
                color="secondary"
                size="sm"
                variant="outline"
                className="text-nowrap ms-2"
                onClick={() => void handleGenerateSummary()}
                disabled={loading}
              >
                {loading ? <CSpinner size="sm" className="me-1" /> : 'Làm mới'}
              </CButton>
            </div>

            {loading && (
              <div className="text-center py-4">
                <CSpinner color="primary" />
                <div className="small text-muted mt-2">AI đang đọc và tổng hợp bình luận...</div>
              </div>
            )}

            {!loading && summaryResult && (
              <div className="bg-light p-3 rounded-3 border">
                <div className="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                  <CBadge color="info">Đã phân tích {summaryResult.commentCount} bình luận</CBadge>
                  <span className="small text-muted">
                    {new Date(summaryResult.generatedAt).toLocaleTimeString('vi-VN')}
                  </span>
                </div>
                <div
                  className="small text-dark"
                  style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }}
                >
                  {summaryResult.summary}
                </div>
              </div>
            )}
          </div>
        )}
      </CModalBody>

      <CModalFooter>
        <CButton color="secondary" variant="ghost" onClick={onClose}>
          Đóng
        </CButton>
      </CModalFooter>
    </CModal>
  )
}
export default TaskAIAssistantModal
