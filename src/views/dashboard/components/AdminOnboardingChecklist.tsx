import React, { useState } from 'react'
import { CBadge, CButton, CCard, CCardBody } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilCheckCircle, cilChevronRight } from '@coreui/icons'
import { useNavigate } from 'react-router-dom'
import type { DashboardSummaryDto } from 'src/types/dashboard'

interface Props {
  summary: DashboardSummaryDto
}

const DISMISS_KEY = 'mhwork_admin_onboarding_dismissed'

const AdminOnboardingChecklist: React.FC<Props> = ({ summary }) => {
  const navigate = useNavigate()
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1'
    } catch {
      return false
    }
  })

  if (dismissed) return null

  const steps = [
    {
      title: '1. Thiết lập Phòng ban',
      done: summary.totalDepartments > 0,
      actionLabel: 'Quản lý phòng ban',
      to: '/departments',
    },
    {
      title: '2. Thêm Nhân viên & Trưởng phòng',
      done: summary.totalEmployees > 0,
      actionLabel: 'Quản lý nhân viên',
      to: '/employees',
    },
    {
      title: '3. Khởi tạo Dự án đầu tiên',
      done: summary.totalProjects > 0,
      actionLabel: 'Tạo dự án',
      to: '/projects',
    },
    {
      title: '4. Giao công việc trên Kanban',
      done: summary.totalTasks > 0,
      actionLabel: 'Xem công việc',
      to: '/tasks',
    },
  ]

  const completedCount = steps.filter((s) => s.done).length
  if (completedCount === steps.length) return null

  const handleDismiss = () => {
    setDismissed(true)
    try {
      localStorage.setItem(DISMISS_KEY, '1')
    } catch {
      // ignore storage quota errors
    }
  }

  return (
    <CCard className="mb-4 border-0 shadow-sm bg-primary bg-opacity-10">
      <CCardBody className="p-3 p-md-4">
        <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3">
          <div>
            <div className="d-flex align-items-center gap-2">
              <h6 className="mb-0 fw-bold text-primary">Hướng dẫn thiết lập nhanh cho Quản trị viên</h6>
              <CBadge color="primary">{completedCount}/{steps.length} bước</CBadge>
            </div>
            <div className="small text-body-secondary mt-1">
              Hoàn tất 4 bước dưới đây để đưa doanh nghiệp vào vận hành chuẩn trên MH Work.
            </div>
          </div>
          <CButton color="link" size="sm" className="text-decoration-none text-secondary p-0" onClick={handleDismiss}>
            Ẩn hướng dẫn
          </CButton>
        </div>

        <div className="row g-2">
          {steps.map((step) => (
            <div className="col-12 col-md-6 col-xl-3" key={step.title}>
              <div
                className={`p-3 rounded-3 bg-white border h-100 d-flex flex-column justify-content-between ${
                  step.done ? 'border-success border-opacity-50' : 'border-light'
                }`}
              >
                <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                  <span className={`small fw-semibold ${step.done ? 'text-success' : 'text-dark'}`}>
                    {step.title}
                  </span>
                  {step.done && <CIcon icon={cilCheckCircle} className="text-success flex-shrink-0" />}
                </div>
                <CButton
                  size="sm"
                  color={step.done ? 'light' : 'primary'}
                  variant={step.done ? 'ghost' : 'outline'}
                  className="w-100 d-flex align-items-center justify-content-between"
                  onClick={() => navigate(step.to)}
                >
                  <span>{step.actionLabel}</span>
                  <CIcon icon={cilChevronRight} size="sm" />
                </CButton>
              </div>
            </div>
          ))}
        </div>
      </CCardBody>
    </CCard>
  )
}

export default AdminOnboardingChecklist
