import React from 'react'
import { CBadge, CCard, CCardBody, CCol, CRow } from '@coreui/react'
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Clock3,
} from 'lucide-react'
import { ReportKpiSummaryDto } from 'src/types/reports'

interface ReportsKpiCardsProps {
  kpi: ReportKpiSummaryDto
}

const ReportsKpiCards: React.FC<ReportsKpiCardsProps> = ({ kpi }) => {
  const cards = [
    {
      label: 'Tổng số dự án',
      value: String(kpi.totalProjects),
      sub: `${kpi.onTrackProjects} đúng tiến độ · ${kpi.atRiskProjects} nguy cơ · ${kpi.behindProjects} trễ`,
      color: 'primary',
      icon: Briefcase,
      accentBg: 'rgba(59, 130, 246, 0.12)',
      accentColor: '#2563eb',
    },
    {
      label: 'Tỷ lệ hoàn thành chung',
      value: `${kpi.overallCompletionRate}%`,
      sub: `${kpi.completedTasks} / ${kpi.totalTasks} công việc đã hoàn thành`,
      color: kpi.overallCompletionRate >= 70 ? 'success' : 'info',
      icon: CheckCircle2,
      accentBg: 'rgba(22, 163, 74, 0.12)',
      accentColor: '#16a34a',
    },
    {
      label: 'Đang thực hiện & chờ duyệt',
      value: String(kpi.inProgressTasks),
      sub: `${Math.max(0, kpi.totalTasks - kpi.completedTasks - kpi.inProgressTasks)} công việc chờ làm`,
      color: 'info',
      icon: Clock3,
      accentBg: 'rgba(14, 165, 233, 0.12)',
      accentColor: '#0284c7',
    },
    {
      label: 'Công việc quá hạn',
      value: String(kpi.overdueTasks),
      sub:
        kpi.overdueTasks > 0
          ? `${kpi.behindProjects} dự án đang trễ tiến độ`
          : 'Không có công việc quá hạn',
      color: kpi.overdueTasks > 0 ? 'danger' : 'success',
      icon: AlertTriangle,
      accentBg:
        kpi.overdueTasks > 0
          ? 'rgba(220, 38, 38, 0.12)'
          : 'rgba(22, 163, 74, 0.12)',
      accentColor: kpi.overdueTasks > 0 ? '#dc2626' : '#16a34a',
    },
  ]

  return (
    <CRow className="g-3 mb-4">
      {cards.map((item) => {
        const Icon = item.icon
        return (
          <CCol xs={12} sm={6} xl={3} key={item.label}>
            <CCard className="shadow-sm border-0 h-100">
              <CCardBody className="p-3 d-flex justify-content-between align-items-start gap-2">
                <div className="min-w-0">
                  <div className="text-uppercase text-muted small fw-semibold">
                    {item.label}
                  </div>
                  <div
                    className="fw-bold mt-1"
                    style={{
                      fontSize: '28px',
                      lineHeight: 1.15,
                      color:
                        item.label === 'Công việc quá hạn' && kpi.overdueTasks > 0
                          ? '#dc2626'
                          : '#0f172a',
                    }}
                  >
                    {item.value}
                  </div>
                  <div className="text-muted small mt-1">{item.sub}</div>
                </div>
                <div
                  className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                  style={{
                    width: 40,
                    height: 40,
                    backgroundColor: item.accentBg,
                    color: item.accentColor,
                  }}
                >
                  <Icon size={20} />
                </div>
              </CCardBody>
            </CCard>
          </CCol>
        )
      })}
    </CRow>
  )
}

export default ReportsKpiCards
