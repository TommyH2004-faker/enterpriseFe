// src/views/project-detail/components/ProjectDetailHeader.tsx

import React from 'react'
import { CBadge, CButton } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilArrowLeft, cilCheckCircle, cilPencil, cilViewColumn } from '@coreui/icons'
import { ProjectDetail } from 'src/types/ProjectType/project'
import { getProjectPriorityBadge } from 'src/utils/projectPriority'

interface Props {
  project: ProjectDetail
  canEdit?: boolean
  canManageStatus?: boolean
  onBack: () => void
  onOpenKanban: () => void
  onEdit: () => void
  onStatus?: () => void
  onMenu?: () => void
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'Active':
      return 'success'
    case 'Planning':
      return 'secondary'
    case 'OnHold':
      return 'warning'
    case 'Completed':
      return 'info'
    case 'Cancelled':
      return 'danger'
    default:
      return 'secondary'
  }
}

const getStatusLabel = (status: string) => {
  switch (status) {
    case 'Active':
      return 'Đang hoạt động'
    case 'Planning':
      return 'Đang lên kế hoạch'
    case 'OnHold':
      return 'Tạm dừng'
    case 'Completed':
      return 'Đã hoàn thành'
    case 'Cancelled':
      return 'Đã hủy'
    default:
      return status
  }
}

const ProjectDetailHeader: React.FC<Props> = ({
  project,
  canEdit = true,
  canManageStatus = false,
  onBack,
  onOpenKanban,
  onEdit,
  onStatus,
  onMenu,
}) => {
  const priorityInfo = getProjectPriorityBadge(project.priority)

  return (
    <div className="mb-4 bg-white p-3 p-md-4 rounded shadow-sm border">
      <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap">
        <div>
          <CButton color="light" size="sm" className="mb-3 text-body-secondary fw-semibold" onClick={onBack}>
            <CIcon icon={cilArrowLeft} className="me-1" /> Danh sách dự án
          </CButton>

          <div className="d-flex align-items-center gap-2 mb-2 flex-wrap">
            <span className="badge bg-light text-dark border fw-bold px-2 py-1">
              Mã dự án: {project.code}
            </span>

            <CBadge color={getStatusColor(project.status)}>
              Trạng thái: {getStatusLabel(project.status)}
            </CBadge>

            {project.isOverdue && (
              <CBadge color="danger" className="px-2 py-1">
                Quá hạn {project.overdueDays && project.overdueDays > 0 ? `${project.overdueDays} ngày` : ''}
              </CBadge>
            )}

            {priorityInfo && (
              <CBadge color={priorityInfo.color}>
                Ưu tiên: {priorityInfo.label}
              </CBadge>
            )}
          </div>

          <h2 className="fw-bold mb-2 text-dark">{project.name}</h2>

          <div className="text-body-secondary" style={{ maxWidth: '750px' }}>
            {project.description || 'Chưa có mô tả cho dự án này.'}
          </div>
        </div>

        <div className="d-flex gap-2 align-items-center flex-wrap">
          <CButton color="primary" className="d-flex align-items-center gap-1 shadow-sm" onClick={onOpenKanban}>
            <CIcon icon={cilViewColumn} /> Bảng Kanban
          </CButton>

          {canManageStatus && onStatus && (
            <CButton
              color="success"
              variant="outline"
              className="d-flex align-items-center gap-1 fw-semibold"
              onClick={onStatus}
            >
              <CIcon icon={cilCheckCircle} /> Trạng thái dự án
            </CButton>
          )}

          {canEdit && (
            <CButton color="light" className="border d-flex align-items-center gap-1" onClick={onEdit}>
              <CIcon icon={cilPencil} /> Chỉnh sửa
            </CButton>
          )}

          {onMenu && (
            <CButton color="light" className="border" onClick={onMenu}>
              ⋮
            </CButton>
          )}
        </div>
      </div>
    </div>
  )
}

export default ProjectDetailHeader