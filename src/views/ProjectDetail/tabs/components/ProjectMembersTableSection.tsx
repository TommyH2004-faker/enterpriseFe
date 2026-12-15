import React from 'react'
import {
  CAvatar,
  CBadge,
  CButton,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import {
  cilBriefcase,
  cilEnvelopeClosed,
  cilPlus,
  cilTrash,
  cilUser,
  cilUserFollow,
} from '@coreui/icons'
import { Building2, ShieldCheck, Trash2 } from 'lucide-react'
import AppPagination from 'src/components/common/AppPagination'
import { useClientPagination } from 'src/hooks/usePagination'
import { ProjectMemberResponse } from 'src/services/projectService'
import { ProjectDetail } from 'src/types/ProjectType/project'
import { getSystemOrMemberRoleLabel } from 'src/utils/projectPriority'

const getInitial = (name?: string) => {
  if (!name?.trim()) return '?'
  return name.trim().charAt(0).toUpperCase()
}

interface ProjectMembersTableSectionProps {
  project: ProjectDetail | null | undefined
  members: ProjectMemberResponse[]
  loading: boolean
  error: string
  removing: boolean
  selectedRemovingMemberId?: string
  canManageMembers: boolean
  canChangeProjectManager: boolean
  isMemberProjectManager: (member: ProjectMemberResponse) => boolean
  onRetry: () => void
  onOpenAddModal: () => void
  onOpenChangePmModal: () => void
  onOpenRemoveModal: (member: ProjectMemberResponse) => void
}

export const ProjectMembersTableSection: React.FC<ProjectMembersTableSectionProps> = ({
  project,
  members,
  loading,
  error,
  removing,
  selectedRemovingMemberId,
  canManageMembers,
  canChangeProjectManager,
  isMemberProjectManager,
  onRetry,
  onOpenAddModal,
  onOpenChangePmModal,
  onOpenRemoveModal,
}) => {
  const pagination = useClientPagination(members, 10)
  const pmMember = members.find((m) => isMemberProjectManager(m))
  const pmDisplayName =
    project?.manager?.fullName || project?.managerName || pmMember?.name || ''
  const pmDisplayEmail = project?.manager?.email || pmMember?.email || ''
  const showPmCard = Boolean(project?.manager || project?.managerId || pmMember || canChangeProjectManager)

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h5 className="mb-1 fw-bold">Thành viên dự án</h5>
          <div className="text-body-secondary">Danh sách người dùng đang tham gia dự án</div>
        </div>

        <div className="d-flex align-items-center gap-2">
          <CBadge color="info" className="px-3 py-2">
            <CIcon icon={cilUserFollow} size="sm" className="me-1" />
            {members.length} thành viên
          </CBadge>

          {canManageMembers && (
            <CButton
              color="primary"
              size="sm"
              onClick={onOpenAddModal}
              disabled={!project?.id}
            >
              <CIcon icon={cilPlus} size="sm" className="me-1" />
              Thêm thành viên
            </CButton>
          )}
        </div>
      </div>

      {showPmCard && (
        <div className="border rounded-3 p-3 mb-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div className="d-flex align-items-center gap-3">
              <CAvatar color="primary" textColor="white" size="lg">
                {getInitial(pmDisplayName)}
              </CAvatar>

              <div>
                <div className="fw-semibold">{pmDisplayName || 'Chưa phân công Quản lý dự án'}</div>
                <div className="small text-body-secondary d-flex align-items-center gap-1 mt-1">
                  <CIcon icon={cilEnvelopeClosed} size="sm" />
                  {pmDisplayEmail || '—'}
                </div>
              </div>
            </div>

            <div className="d-flex align-items-center gap-2">
              <CBadge color="primary" className="px-3 py-2">
                <CIcon icon={cilBriefcase} size="sm" className="me-1" />
                Quản lý dự án (PM)
              </CBadge>

              {canChangeProjectManager && (
                <CButton
                  color="warning"
                  variant="outline"
                  size="sm"
                  onClick={onOpenChangePmModal}
                >
                  Đổi Quản lý dự án
                </CButton>
              )}
            </div>
          </div>
        </div>
      )}

      {loading && (
        <div className="text-center py-5">
          <CSpinner color="primary" />
          <div className="text-body-secondary small mt-3">Đang tải danh sách thành viên...</div>
        </div>
      )}

      {!loading && error && (
        <div className="text-center py-5">
          <div className="text-danger mb-2">Không thể tải dữ liệu</div>
          <div className="text-body-secondary small">{error}</div>
          <CButton color="primary" variant="outline" size="sm" className="mt-3" onClick={onRetry}>
            Thử lại
          </CButton>
        </div>
      )}

      {!loading && !error && members.length === 0 && (
        <div className="text-center py-5">
          <CAvatar color="light" textColor="secondary" size="xl" className="mb-3">
            <CIcon icon={cilUser} />
          </CAvatar>
          <div className="fw-semibold">Chưa có thành viên</div>
          <div className="text-body-secondary small mt-1">
            Dự án hiện chưa có thành viên nào.
          </div>
          {canManageMembers && (
            <CButton color="primary" size="sm" className="mt-3" onClick={onOpenAddModal}>
              <CIcon icon={cilPlus} size="sm" className="me-1" />
              Thêm thành viên
            </CButton>
          )}
        </div>
      )}

      {!loading && !error && members.length > 0 && (
        <>
        <div className="small text-body-secondary bg-light border rounded px-3 py-2 mb-3">
          <strong>Chú thích vai trò:</strong> <strong>Trưởng phòng chủ quản</strong> giám sát chung các dự án của phòng ban và có quyền chỉ định/đổi người phụ trách; <strong>Quản lý dự án (PM)</strong> trực tiếp điều hành, phân công và nghiệm thu công việc trong dự án này.
        </div>
        <CTable align="middle" responsive hover className="mb-0">
          <CTableHead color="light">
            <CTableRow>
              <CTableHeaderCell className="py-3">Thành viên</CTableHeaderCell>
              <CTableHeaderCell className="py-3">Phòng ban</CTableHeaderCell>
              <CTableHeaderCell className="py-3">Email</CTableHeaderCell>
              <CTableHeaderCell className="py-3">Vai trò</CTableHeaderCell>
              <CTableHeaderCell className="py-3 text-end">Thao tác</CTableHeaderCell>
            </CTableRow>
          </CTableHead>

          <CTableBody>
            {pagination.pagedItems.map((member) => (
              <CTableRow key={member.id}>
                <CTableDataCell className="py-3">
                  <div className="d-flex align-items-center gap-3">
                    <CAvatar color="secondary" textColor="white" size="md">
                      {member.name ? getInitial(member.name) : <CIcon icon={cilUser} />}
                    </CAvatar>
                    <div>
                      <div className="fw-semibold">{member.name || 'Chưa có tên'}</div>
                      <div className="small text-body-secondary">
                        {isMemberProjectManager(member)
                          ? 'Người trực tiếp điều hành dự án'
                          : member.isDepartmentManager
                            ? 'Trưởng phòng giám sát dự án'
                            : 'Thành viên tham gia dự án'}
                      </div>
                    </div>
                  </div>
                </CTableDataCell>

                <CTableDataCell className="py-3">
                  <div className="d-flex align-items-center gap-2">
                    <CIcon icon={cilBriefcase} size="sm" className="text-body-secondary" />
                    <span>{member.department || '—'}</span>
                  </div>
                </CTableDataCell>

                <CTableDataCell className="py-3">
                  <div className="d-flex align-items-center gap-2 text-body-secondary">
                    <CIcon icon={cilEnvelopeClosed} size="sm" />
                    <span>{member.email || '—'}</span>
                  </div>
                </CTableDataCell>

                <CTableDataCell className="py-3">
                  {member.projectRole || member.role ? (
                    <CBadge color="light" textColor="dark" className="border px-3 py-2">
                      {getSystemOrMemberRoleLabel(member.projectRole || member.role)}
                    </CBadge>
                  ) : (
                    <span className="text-body-secondary">—</span>
                  )}
                </CTableDataCell>

                <CTableDataCell className="py-3 text-end">
                  {isMemberProjectManager(member) ? (
                    <CBadge
                      color="primary"
                      className="px-2 py-1 d-inline-flex align-items-center gap-1"
                      title="Thành viên bắt buộc — Muốn gỡ cần chuyển giao Quản lý dự án trước"
                    >
                      <ShieldCheck size={13} />
                      <span>Quản lý dự án</span>
                    </CBadge>
                  ) : member.isDepartmentManager ? (
                    <CBadge
                      color="info"
                      className="px-2 py-1 d-inline-flex align-items-center gap-1"
                      title="Thành viên bắt buộc — Trưởng phòng chủ quản của dự án"
                    >
                      <Building2 size={13} />
                      <span>Trưởng phòng chủ quản</span>
                    </CBadge>
                  ) : canManageMembers ? (
                    <CButton
                      color="danger"
                      variant="ghost"
                      size="sm"
                      disabled={removing && selectedRemovingMemberId === member.id}
                      onClick={() => onOpenRemoveModal(member)}
                      title="Xóa thành viên khỏi dự án"
                    >
                      {removing && selectedRemovingMemberId === member.id ? (
                        <CSpinner size="sm" />
                      ) : (
                        <Trash2 size={16} />
                      )}
                    </CButton>
                  ) : (
                    <span className="text-muted small">—</span>
                  )}
                </CTableDataCell>
              </CTableRow>
            ))}
          </CTableBody>
        </CTable>
        </>
      )}
      {!loading && !error && members.length > 0 && (
        <AppPagination
          page={pagination.page}
          pageSize={pagination.pageSize}
          totalCount={pagination.totalCount}
          totalPages={pagination.totalPages}
          unitLabel="thành viên"
          className="px-0 pb-0"
          onPageChange={pagination.setPage}
          onPageSizeChange={pagination.setPageSize}
        />
      )}
    </>
  )
}
