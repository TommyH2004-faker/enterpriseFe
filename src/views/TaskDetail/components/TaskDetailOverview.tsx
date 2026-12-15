import React, { useState } from 'react'
import { CButton, CFormTextarea, CRow, CCol, CBadge } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilAlignLeft } from '@coreui/icons'
import { TaskDetailResponse, UpdateTaskRequest } from 'src/types/task'


interface TaskDetailOverviewProps {
  task: TaskDetailResponse
  draft: UpdateTaskRequest
  canEdit?: boolean
  onDraftChange: (patch: Partial<UpdateTaskRequest>) => void
  onSave: () => void
}

const getTaskTypeDisplay = (typeCode: string | number) => {
  const types: Record<number, { label: string; color: string }> = {
    1: { label: 'Công việc thường', color: 'primary' },
    2: { label: 'Vấn đề / Lỗi', color: 'danger' },
    3: { label: 'Đề xuất / Hạng mục mới', color: 'success' },
    4: { label: 'Cải tiến', color: 'info' },
    5: { label: 'Nhóm việc lớn', color: 'secondary' },
    6: { label: 'Yêu cầu nghiệp vụ', color: 'warning' },
    7: { label: 'Tìm hiểu / Nghiên cứu', color: 'dark' },
  }
  const typeName = String(typeCode).trim().toLowerCase()
  const namedTypes: Record<string, { label: string; color: string }> = {
    task: types[1],
    bug: types[2],
    feature: types[3],
    improvement: types[4],
    epic: types[5],
    story: types[6],
    spike: types[7],
  }

  return namedTypes[typeName] || types[Number(typeCode)] || { label: 'Công việc thường', color: 'light' }
}

export const TaskDetailOverview: React.FC<TaskDetailOverviewProps> = ({ task, draft, canEdit = true, onDraftChange, onSave }) => {
  const [isEditingDesc, setIsEditingDesc] = useState(false)

  const taskTypeDisplay = getTaskTypeDisplay(task.taskType)

  return (
    <div className="mb-4">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <h6 className="fw-bold mb-0 text-dark d-flex align-items-center">
          <CIcon icon={cilAlignLeft} className="me-2 text-primary" /> Mô tả công việc
        </h6>
        {canEdit && !isEditingDesc && (
          <CButton color="light" size="sm" className="border text-secondary py-0 px-2 small" onClick={() => setIsEditingDesc(true)}>
            Chỉnh sửa
          </CButton>
        )}
      </div>

      {canEdit && isEditingDesc ? (
        <div>
          <CFormTextarea
            rows={4}
            value={draft.description ?? ''}
            onChange={(e) => onDraftChange({ description: e.target.value })}
            placeholder="Thêm mô tả chi tiết hơn về yêu cầu, checklist kỹ thuật, v.v..."
            className="bg-light border-0 shadow-none mb-2"
            autoFocus
          />
          <div className="d-flex gap-2">
            <CButton color="primary" size="sm" onClick={() => { setIsEditingDesc(false); onSave(); }}>
              Lưu mô tả
            </CButton>
            <CButton color="light" size="sm" className="border" onClick={() => { setIsEditingDesc(false); onDraftChange({ description: task.description }) }}>
              Hủy
            </CButton>
          </div>
        </div>
      ) : (
        <div
          className={`p-3 rounded-3 bg-light bg-opacity-50 text-dark small transition-all border border-light mb-3 ${canEdit ? 'cursor-pointer hover-bg-light' : ''}`}
          style={{ minHeight: 70, whiteSpace: 'pre-wrap', lineHeight: 1.6 }}
          onClick={() => canEdit && setIsEditingDesc(true)}
          title={!canEdit ? 'Chỉ Quản lý dự án, Người giao việc hoặc Quản trị viên mới được sửa mô tả' : undefined}
        >
          {draft.description ? draft.description : (
            <span className="text-muted fst-italic">
              {canEdit ? 'Chưa có mô tả chi tiết. Bấm vào đây để thêm mô tả...' : 'Chưa có mô tả chi tiết.'}
            </span>
          )}
        </div>
      )}

      {/* Phụ trợ từ Real API */}
      <CRow className="g-2 pt-2 border-top border-light mt-1">
        <CCol xs={6}>
          <div className="text-uppercase text-muted fw-bold mb-1" style={{ fontSize: '10px' }}>Loại công việc</div>
          <CBadge color={taskTypeDisplay.color} shape="rounded-pill" className="small px-2 py-1">
            {taskTypeDisplay.label}
          </CBadge>
        </CCol>
        <CCol xs={6}>
          <div className="text-uppercase text-muted fw-bold mb-1" style={{ fontSize: '10px' }}>Tiến độ</div>
          <div className="small fw-semibold">{task.progress}%</div>
        </CCol>
      </CRow>
    </div>
  )
}