import React from 'react'
import { Link } from 'react-router-dom'
import {
  CButton,
  CCard,
  CCardBody,
  CFormInput,
  CFormSelect,
  CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilArrowLeft, cilCloudUpload, cilPlus, cilSearch } from '@coreui/icons'
import { ProjectDetail } from 'src/types/ProjectType/project'
import { KanbanBoardSummary } from 'src/types/KanbanType/kanban'
import { ProjectViewerDto } from 'src/hooks/useNotificationConnection'

interface KanbanHeaderProps {
  project: ProjectDetail | null
  boards: KanbanBoardSummary[]
  activeBoardId?: string
  boardLoading: boolean
  search: string
  priority: string
  isProjectExpired?: boolean
  isProjectReadOnly?: boolean
  viewers?: ProjectViewerDto[]
  onSelectBoard: (boardId: string) => void
  onOpenCreateBoard: () => void
  onOpenCreateTask: () => void
  onOpenImportTask?: () => void
  onOpenRiskForecast?: () => void
  onSearchChange: (value: string) => void
  onPriorityChange: (value: string) => void
}

const getInitials = (fullName: string) => {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase()
}

export const KanbanHeader: React.FC<KanbanHeaderProps> = ({
  project,
  boards,
  activeBoardId,
  boardLoading,
  search,
  priority,
  isProjectExpired = false,
  isProjectReadOnly = false,
  viewers = [],
  onSelectBoard,
  onOpenCreateBoard,
  onOpenCreateTask,
  onOpenImportTask,
  onOpenRiskForecast,
  onSearchChange,
  onPriorityChange,
}) => {
  if (!project) return null

  return (
    <>
      {/* Top Title & Actions */}
      <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap mb-4">
        <div>
          <Link
            to={`/projects/${project.id}`}
            className="text-decoration-none small text-muted d-inline-flex align-items-center mb-2"
          >
            <CIcon icon={cilArrowLeft} className="me-1" /> Chi tiết dự án
          </Link>
          <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
            <span className="badge bg-light text-secondary border px-2 py-1 fw-semibold">
              {project.code}
            </span>
            <h1 className="h3 fw-bold text-dark mb-0">{project.name}</h1>
            <span
              className="badge rounded-pill d-inline-flex align-items-center gap-1 px-2 py-1"
              style={{
                backgroundColor: '#ecfdf5',
                color: '#059669',
                border: '1px solid #a7f3d0',
                fontSize: '0.75rem',
              }}
              title="Mọi thay đổi trên bảng được đồng bộ trực tiếp không cần tải lại trang"
            >
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  backgroundColor: '#10b981',
                  display: 'inline-block',
                }}
              />
              Realtime
            </span>
          </div>
          <p className="text-muted mb-0 small">
            Bảng Kanban quy trình quản lý công việc của dự án
          </p>
        </div>

        <div className="d-flex align-items-center gap-3 flex-wrap">
          {viewers.length > 0 && (
            <div
              className="d-flex align-items-center gap-2 bg-white border rounded-pill px-3 py-1 shadow-sm"
              title={`Đang mở xem bảng này: ${viewers.map((v) => v.fullName).join(', ')}`}
            >
              <span className="small text-muted d-none d-sm-inline">Đang xem:</span>
              <div className="d-flex align-items-center">
                {viewers.slice(0, 5).map((viewer, index) => (
                  <div
                    key={viewer.userId}
                    title={viewer.fullName}
                    className="d-flex align-items-center justify-content-center fw-bold text-white position-relative"
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      fontSize: '0.72rem',
                      backgroundColor: ['#2563eb', '#059669', '#7c3aed', '#d97706', '#dc2626'][
                        index % 5
                      ],
                      border: '2px solid #ffffff',
                      marginLeft: index === 0 ? 0 : -8,
                    }}
                  >
                    {getInitials(viewer.fullName)}
                    <span
                      style={{
                        position: 'absolute',
                        bottom: -1,
                        right: -1,
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        backgroundColor: '#10b981',
                        border: '1.5px solid #ffffff',
                      }}
                    />
                  </div>
                ))}
                {viewers.length > 5 && (
                  <span className="small text-secondary fw-semibold ms-1">
                    +{viewers.length - 5}
                  </span>
                )}
              </div>
            </div>
          )}

          {onOpenRiskForecast && (
            <CButton
              color="warning"
              variant="outline"
              className="d-flex align-items-center shadow-sm px-3 py-2 fw-semibold text-dark"
              onClick={onOpenRiskForecast}
            >
              <span className="me-2">✨</span> Dự báo rủi ro AI
            </CButton>
          )}

          {onOpenImportTask && (
            <CButton
              color="success"
              variant="outline"
              className="d-flex align-items-center shadow-sm px-3 py-2 fw-semibold"
              disabled={isProjectExpired || isProjectReadOnly}
              title={
                isProjectReadOnly
                  ? 'Dự án đang ở chế độ chỉ đọc — Khóa nhập công việc'
                  : isProjectExpired
                    ? 'Dự án đã quá hạn kết thúc — Tạm khóa chức năng nhập công việc'
                    : undefined
              }
              onClick={!isProjectExpired && !isProjectReadOnly ? onOpenImportTask : undefined}
            >
              <CIcon icon={cilCloudUpload} className="me-2" /> Nhập Excel / CSV
            </CButton>
          )}

          <CButton
            color="primary"
            className="d-flex align-items-center shadow-sm px-3 py-2 fw-semibold"
            disabled={isProjectExpired || isProjectReadOnly}
            title={
              isProjectReadOnly
                ? 'Dự án đang ở chế độ chỉ đọc — Khóa tạo công việc'
                : isProjectExpired
                  ? 'Dự án đã quá hạn kết thúc — Tạm khóa chức năng tạo mới'
                  : undefined
            }
            onClick={!isProjectExpired && !isProjectReadOnly ? onOpenCreateTask : undefined}
          >
            <CIcon icon={cilPlus} className="me-2" /> Thêm công việc
          </CButton>
        </div>
      </div>

      {/* Toolbar: Board switcher, Search, Filter */}
      <CCard className="border-0 shadow-sm mb-4 bg-white">
        <CCardBody className="p-3 d-flex gap-3 flex-wrap align-items-center justify-content-between">
          <div className="d-flex align-items-center gap-2 flex-wrap">
            {boards.length > 0 && (
              <div className="d-flex align-items-center gap-2">
                <span className="text-muted small fw-medium">Bảng:</span>
                <CFormSelect
                  className="w-auto bg-light fw-medium"
                  value={activeBoardId || ''}
                  onChange={(event) => onSelectBoard(event.target.value)}
                >
                  {boards.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </CFormSelect>
              </div>
            )}

            <CButton
              color="light"
              variant="outline"
              className="border text-secondary small d-flex align-items-center"
              disabled={isProjectReadOnly}
              onClick={!isProjectReadOnly ? onOpenCreateBoard : undefined}
            >
              <CIcon icon={cilPlus} className="me-1" /> Tạo board mới
            </CButton>
          </div>

          <div
            className="d-flex align-items-center gap-2 flex-grow-1 justify-content-end"
            style={{ maxWidth: 500 }}
          >
            {/* Search Input */}
            <div className="input-group" style={{ maxWidth: 280 }}>
              <span className="input-group-text bg-light border-end-0">
                <CIcon icon={cilSearch} className="text-muted" />
              </span>
              <CFormInput
                className="bg-light border-start-0 ps-0"
                placeholder="Tìm việc theo tên..."
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
              />
            </div>

            {/* Priority Select */}
            <CFormSelect
              className="bg-light"
              style={{ maxWidth: 180 }}
              value={priority}
              onChange={(event) => onPriorityChange(event.target.value)}
            >
              <option value="">Mọi độ ưu tiên</option>
              <option value="3">Cao (High)</option>
              <option value="2">Trung bình (Medium)</option>
              <option value="1">Thấp (Low)</option>
            </CFormSelect>

            {boardLoading && <CSpinner size="sm" color="primary" className="ms-2" />}
          </div>
        </CCardBody>
      </CCard>
    </>
  )
}
