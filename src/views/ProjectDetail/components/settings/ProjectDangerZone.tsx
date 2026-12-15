// src/views/project-detail/components/settings/ProjectDangerZone.tsx

import React from 'react'
import { CButton, CCard, CCardBody, CCardHeader } from '@coreui/react'

interface Props {
  onDelete?: () => void
}

const ProjectDangerZone: React.FC<Props> = ({ onDelete }) => {
  return (
    <CCard className="border-danger">
      <CCardHeader className="bg-danger bg-opacity-10 text-danger fw-semibold">
        Vùng nguy hiểm
      </CCardHeader>

      <CCardBody>
        <div className="d-flex justify-content-between align-items-center gap-3 flex-wrap">
          <div>
            <div className="fw-semibold text-danger">Xóa dự án này</div>
            <div className="small text-body-secondary">
              Dự án sẽ được chuyển vào Thùng rác (chỉ áp dụng khi dự án ở trạng thái Đang lên kế
              hoạch hoặc Đã hủy) và có thể được Quản trị viên khôi phục sau đó.
            </div>
          </div>

          {onDelete && (
            <CButton color="danger" variant="outline" size="sm" onClick={onDelete}>
              Xóa dự án
            </CButton>
          )}
        </div>
      </CCardBody>
    </CCard>
  )
}

export default ProjectDangerZone
