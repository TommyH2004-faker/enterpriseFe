import React from 'react'
import { CButton, CFormInput, CFormLabel, CFormSelect } from '@coreui/react'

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

const formatLocalYmd = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const addDaysYmd = (baseYmd: string, days: number): string => {
  const [y, m, d] = baseYmd.split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1, (d || 1) + days)
  return formatLocalYmd(dt)
}

const endOfWeekSundayYmd = (baseYmd: string): string => {
  const [y, m, d] = baseYmd.split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1, d || 1)
  const dayOfWeek = dt.getDay() // 0 = CN, 1..6 = T2..T7
  const diffToSunday = dayOfWeek === 0 ? 0 : 7 - dayOfWeek
  dt.setDate(dt.getDate() + diffToSunday)
  return formatLocalYmd(dt)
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
  const projStartKey = projectStartDate ? projectStartDate.slice(0, 10) : undefined
  const projEndKey = projectEndDate ? projectEndDate.slice(0, 10) : undefined

  const maxAllowedDate = projEndKey || undefined
  const isProjectExpired = Boolean(projEndKey && projEndKey < today)

  const clampPresetRange = (rawStart: string, rawDue: string) => {
    if (isProjectExpired) return
    let s = rawStart
    let e = rawDue
    if (projStartKey && s < projStartKey) s = projStartKey
    if (e < today) e = today
    if (projStartKey && e < projStartKey) e = projStartKey
    if (maxAllowedDate && e > maxAllowedDate) e = maxAllowedDate
    if (maxAllowedDate && s > maxAllowedDate) s = maxAllowedDate
    if (e < s) e = s
    onChangeStartDate(s)
    onChangeDueDate(e)
  }

  const baseAnchor = projStartKey && projStartKey > today ? projStartKey : today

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

      {/* Thanh chọn nhanh lịch thực hiện (đồng bộ trực tiếp sang Lịch công việc) */}
      {isProjectExpired && projEndKey && (
        <div className="alert alert-warning py-2 px-3 small mb-2">
          Dự án đã quá hạn kết thúc ({projEndKey.split('-').reverse().join('/')}). Quản lý dự án
          cần gia hạn dự án trước khi tạo công việc mới hoặc đặt hạn muộn hơn.
        </div>
      )}
      <div className="mb-2 d-flex flex-wrap align-items-center gap-1">
        <span className="small fw-semibold text-secondary me-1">Đặt lịch nhanh:</span>
        <CButton
          type="button"
          size="sm"
          disabled={isProjectExpired}
          color={dueDate === baseAnchor ? 'primary' : 'light'}
          className="border py-0 px-2"
          style={{ fontSize: '12px', minHeight: '26px' }}
          onClick={() => clampPresetRange(baseAnchor, baseAnchor)}
        >
          {projStartKey && projStartKey > today ? 'Ngày mở dự án' : 'Hôm nay'}
        </CButton>
        <CButton
          type="button"
          size="sm"
          disabled={isProjectExpired}
          color={dueDate === addDaysYmd(baseAnchor, 1) ? 'primary' : 'light'}
          className="border py-0 px-2"
          style={{ fontSize: '12px', minHeight: '26px' }}
          onClick={() => clampPresetRange(baseAnchor, addDaysYmd(baseAnchor, 1))}
        >
          Ngày mai
        </CButton>
        <CButton
          type="button"
          size="sm"
          disabled={isProjectExpired}
          color={dueDate === endOfWeekSundayYmd(baseAnchor) ? 'primary' : 'light'}
          className="border py-0 px-2"
          style={{ fontSize: '12px', minHeight: '26px' }}
          onClick={() => clampPresetRange(baseAnchor, endOfWeekSundayYmd(baseAnchor))}
        >
          Cuối tuần này
        </CButton>
        <CButton
          type="button"
          size="sm"
          disabled={isProjectExpired}
          color={dueDate === addDaysYmd(baseAnchor, 7) ? 'primary' : 'light'}
          className="border py-0 px-2"
          style={{ fontSize: '12px', minHeight: '26px' }}
          onClick={() => clampPresetRange(baseAnchor, addDaysYmd(baseAnchor, 7))}
        >
          +7 ngày
        </CButton>
        {(startDate || dueDate) && (
          <CButton
            type="button"
            size="sm"
            color="light"
            className="border text-secondary py-0 px-2"
            style={{ fontSize: '12px', minHeight: '26px' }}
            onClick={() => {
              onChangeStartDate('')
              onChangeDueDate('')
            }}
          >
            Bỏ ngày (Chưa xếp lịch)
          </CButton>
        )}
      </div>

      <div className="row g-3 mb-3">
        <div className="col-md-6">
          <CFormLabel className="fw-semibold text-dark">Ngày bắt đầu</CFormLabel>
          <CFormInput
            type="date"
            value={startDate}
            min={projStartKey}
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
            min={startDate && startDate > today ? startDate : projStartKey && projStartKey > today ? projStartKey : today}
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
