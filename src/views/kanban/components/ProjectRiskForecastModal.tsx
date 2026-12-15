import React, { useEffect, useState } from 'react'
import {
  CBadge,
  CButton,
  CCol,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CProgress,
  CProgressBar,
  CRow,
  CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilCheckCircle, cilSpeedometer, cilReload } from '@coreui/icons'
import { Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'
import aiAssistantService, { ProjectRiskForecastDto } from 'src/services/aiAssistantService'
import { aiResultCache, formatCachedTime } from 'src/utils/aiResultCache'

interface ProjectRiskForecastModalProps {
  visible: boolean
  projectId: string
  onClose: () => void
}

export const ProjectRiskForecastModal: React.FC<ProjectRiskForecastModalProps> = ({
  visible,
  projectId,
  onClose,
}) => {
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<ProjectRiskForecastDto | null>(null)
  const [cachedAt, setCachedAt] = useState<number | null>(null)

  const loadForecast = async (forceRefresh = false) => {
    if (!projectId) return
    const cacheKey = `project-risk:${projectId}`

    if (!forceRefresh) {
      const cached = aiResultCache.get<ProjectRiskForecastDto>(cacheKey)
      if (cached) {
        setData(cached.data)
        setCachedAt(cached.savedAt)
        setLoading(false)
        return
      }
    }

    try {
      setLoading(true)
      const res = await aiAssistantService.forecastProjectRisk(projectId)
      const saved = aiResultCache.set(cacheKey, res)
      setData(res)
      setCachedAt(saved.savedAt)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể tải dự báo rủi ro dự án.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (visible && projectId) {
      void loadForecast(false)
    }
  }, [visible, projectId])

  const getRiskColor = (level: string) => {
    if (level === 'Cao') return 'danger'
    if (level === 'Trung bình') return 'warning'
    return 'success'
  }

  return (
    <CModal visible={visible} onClose={onClose} size="lg" alignment="center">
      <CModalHeader>
        <CModalTitle className="d-flex align-items-center gap-2">
          <span className="p-1.5 rounded-2 bg-warning bg-opacity-10 text-warning d-inline-flex align-items-center justify-content-center">
            <Sparkles size={18} />
          </span>
          <span>Dự báo Rủi ro &amp; Tiến độ Dự án</span>
        </CModalTitle>
      </CModalHeader>

      <CModalBody>
        {loading && (
          <div className="text-center py-5">
            <CSpinner color="primary" />
            <div className="small text-muted mt-2">AI đang phân tích số liệu và mô phỏng rủi ro...</div>
          </div>
        )}

        {!loading && data && (
          <div>
            {/* Top Score Banner */}
            <div className="p-3 mb-4 rounded-3 bg-light border d-flex justify-content-between align-items-center flex-wrap gap-2">
              <div>
                <h5 className="fw-bold mb-1 text-dark">{data.projectName}</h5>
                <div className="text-muted small">Thời gian còn lại: <strong>{data.remainingDays} ngày</strong></div>
              </div>
              <div className="d-flex align-items-center gap-2">
                <span className="small text-muted">Mức độ rủi ro:</span>
                <CBadge color={getRiskColor(data.riskLevel)} shape="rounded-pill" className="px-3 py-2 fs-6">
                  {data.riskLevel} ({data.riskScore}/100)
                </CBadge>
              </div>
            </div>

            {/* Metrics Grid */}
            <CRow className="g-3 mb-4">
              <CCol xs={6} md={3}>
                <div className="p-3 bg-white border rounded-3 text-center shadow-sm">
                  <div className="text-muted small mb-1">Tiến độ thực tế</div>
                  <h4 className="fw-bold text-primary mb-0">{data.progressPercentage.toFixed(1)}%</h4>
                </div>
              </CCol>
              <CCol xs={6} md={3}>
                <div className="p-3 bg-white border rounded-3 text-center shadow-sm">
                  <div className="text-muted small mb-1">Đã hoàn thành</div>
                  <h4 className="fw-bold text-success mb-0">{data.completedTasks} / {data.totalTasks}</h4>
                </div>
              </CCol>
              <CCol xs={6} md={3}>
                <div className="p-3 bg-white border rounded-3 text-center shadow-sm">
                  <div className="text-muted small mb-1">Công việc quá hạn</div>
                  <h4 className={`fw-bold mb-0 ${data.overdueTasks > 0 ? 'text-danger' : 'text-secondary'}`}>
                    {data.overdueTasks}
                  </h4>
                </div>
              </CCol>
              <CCol xs={6} md={3}>
                <div className="p-3 bg-white border rounded-3 text-center shadow-sm">
                  <div className="text-muted small mb-1">Thời gian còn lại</div>
                  <h4 className="fw-bold text-info mb-0">{data.remainingDays} ngày</h4>
                </div>
              </CCol>
            </CRow>

            <div className="mb-4">
              <div className="d-flex justify-content-between small text-muted mb-1">
                <span>Tiến độ hoàn thành công việc</span>
                <span>{data.completedTasks}/{data.totalTasks} ({data.progressPercentage.toFixed(1)}%)</span>
              </div>
              <CProgress height={8} className="rounded-pill">
                <CProgressBar color="success" value={data.progressPercentage} />
              </CProgress>
            </div>

            {/* Diagnosis */}
            <div className="mb-4 p-3 bg-white border-start border-4 border-primary rounded-end shadow-sm">
              <h6 className="fw-bold text-dark mb-2 d-flex align-items-center gap-2">
                <CIcon icon={cilSpeedometer} className="text-primary" />
                Chẩn đoán từ AI:
              </h6>
              <p className="text-secondary small mb-0" style={{ lineHeight: '1.6' }}>
                {data.diagnosis}
              </p>
            </div>

            {/* Recommendations */}
            <div className="p-3 bg-light rounded-3 border">
              <h6 className="fw-bold text-dark mb-2 d-flex align-items-center gap-2">
                <CIcon icon={cilCheckCircle} className="text-success" />
                Khuyến nghị hành động giảm thiểu rủi ro:
              </h6>
              <ul className="list-unstyled mb-0 small">
                {data.recommendations.map((rec, idx) => (
                  <li key={idx} className="mb-2 d-flex align-items-start gap-2">
                    <span className="badge bg-primary rounded-circle p-1 mt-1" style={{ width: 6, height: 6 }} />
                    <span className="text-dark">{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </CModalBody>

      <CModalFooter className="d-flex justify-content-between align-items-center flex-wrap gap-2">
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <CButton
            color="dark"
            variant="ghost"
            size="sm"
            className="d-flex align-items-center gap-1 border"
            onClick={() => void loadForecast(true)}
            disabled={loading}
          >
            <CIcon icon={cilReload} /> Phân tích lại
          </CButton>
          {cachedAt && !loading && (
            <span className="small text-body-secondary">
              Đã lưu kết quả lúc {formatCachedTime(cachedAt)}
            </span>
          )}
        </div>
        <CButton color="secondary" onClick={onClose}>
          Đóng
        </CButton>
      </CModalFooter>
    </CModal>
  )
}
export default ProjectRiskForecastModal
