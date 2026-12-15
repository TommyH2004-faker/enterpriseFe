import React from 'react'
import { CFormInput, CFormLabel, CFormSelect } from '@coreui/react'

interface CreateTaskMetaFieldsProps {
  taskType: number
  onChangeTaskType: (value: number) => void
  priority: number
  onChangePriority: (value: number) => void
  startDate: string
  onChangeStartDate: (value: string) => void
  dueDate: string
  onChangeDueDate: (value: string) => void
  projectStartDate?: string | null
  projectEndDate?: string | null
  today: string
}

export const CreateTaskMetaFields: React.FC<CreateTaskMetaFieldsProps> = ({
  taskType,
  onChangeTaskType,
  priority,
  onChangePriority,
  startDate,
  onChangeStartDate,
  dueDate,
  onChangeDueDate,
  projectStartDate,
  projectEndDate,
  today,
}) => {
  const maxAllowedDate =
    projectEndDate && projectEndDate.slice(0, 10) >= today
      ? projectEndDate.slice(0, 10)
      : undefined

  return (
    <>
      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <CFormLabel className="fw-semibold text-dark">Loại công việc</CFormLabel>
          <CFormSelect
            value={taskType}
            onChange={(e) => onChangeTaskType(Number(e.target.value))}
            className="bg-light"
          >
            <option value={1}>Công việc thường</option>
            <option value={2}>Vấn đề / Lỗi cần xử lý</option>
            <option value={3}>Đề xuất / Hạng mục mới</option>
          </CFormSelect>
        </div>

        <div className="col-md-6">
          <CFormLabel className="fw-semibold text-dark">Mức độ ưu tiên</CFormLabel>
          <CFormSelect
            value={priority}
            onChange={(e) => onChangePriority(Number(e.target.value))}
            className="bg-light"
          >
            <option value={1}>Thấp</option>
            <option value={2}>Trung bình</option>
            <option value={3}>Cao</option>
          </CFormSelect>
        </div>
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <CFormLabel className="fw-semibold text-dark">Ngày bắt đầu</CFormLabel>
          <CFormInput
            type="date"
            value={startDate}
            min={projectStartDate ? projectStartDate.slice(0, 10) : today}
            max={maxAllowedDate}
            onChange={(e) => onChangeStartDate(e.target.value)}
            className="bg-light"
          />
          {projectStartDate && (
            <div className="text-muted small mt-1">
              Bắt đầu dự án:{' '}
              <strong>{new Date(projectStartDate).toLocaleDateString('vi-VN')}</strong>
            </div>
          )}
        </div>

        <div className="col-md-6">
          <CFormLabel className="fw-semibold text-dark">Hạn hoàn thành</CFormLabel>
          <CFormInput
            type="date"
            value={dueDate}
            min={startDate || (projectStartDate ? projectStartDate.slice(0, 10) : today)}
            max={maxAllowedDate}
            onChange={(e) => onChangeDueDate(e.target.value)}
            className="bg-light"
          />
          {projectEndDate && (
            <div className="text-muted small mt-1">
              Hạn chót dự án:{' '}
              <strong>{new Date(projectEndDate).toLocaleDateString('vi-VN')}</strong>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
