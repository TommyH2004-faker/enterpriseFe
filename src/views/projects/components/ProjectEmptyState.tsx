// src/views/projects/components/ProjectEmptyState.tsx

import React from 'react'

import {
  CCard,
  CCardBody,
  CButton,
} from '@coreui/react'

interface Props {
  hasFilter?: boolean
  canCreate?: boolean
  onCreate: () => void
}

const ProjectEmptyState: React.FC<Props> = ({
  hasFilter = false,
  canCreate = true,
  onCreate,
}) => {
  return (
    <CCard>
      <CCardBody className="text-center py-5">
        <h5>
          {hasFilter
            ? 'Không tìm thấy dự án'
            : 'Chưa có dự án'}
        </h5>

        <p className="text-body-secondary">
          {hasFilter
            ? 'Hãy thử thay đổi điều kiện tìm kiếm hoặc bộ lọc.'
            : canCreate
              ? 'Bắt đầu bằng cách tạo dự án đầu tiên.'
              : 'Bạn chưa được thêm vào dự án nào. Vui lòng liên hệ Trưởng phòng hoặc Quản lý dự án.'}
        </p>

        {!hasFilter && canCreate && (
          <CButton
            color="primary"
            onClick={onCreate}
          >
            Tạo dự án
          </CButton>
        )}
      </CCardBody>
    </CCard>
  )
}

export default ProjectEmptyState