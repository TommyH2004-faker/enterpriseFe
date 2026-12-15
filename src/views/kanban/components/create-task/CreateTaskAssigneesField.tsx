import React, { useMemo } from 'react'
import { CFormCheck, CFormLabel } from '@coreui/react'
import { authStorage } from 'src/services/authStorage'
import { canAssignMember } from 'src/utils/taskAssigneePermissions'
import type { TaskMemberOption } from '../CreateTaskModal'

interface CreateTaskAssigneesFieldProps {
  members: TaskMemberOption[]
  selectedIds: string[]
  isCurrentUserManager?: boolean
  onToggleMember: (memberId: string) => void
}

export const CreateTaskAssigneesField: React.FC<CreateTaskAssigneesFieldProps> = ({
  members,
  selectedIds,
  isCurrentUserManager = false,
  onToggleMember,
}) => {
  const currentUserId = authStorage.getCurrentUserId()
  const isCurrentUserAdmin = authStorage.isAdmin()

  const assignableMembers = useMemo(
    () =>
      members.filter((m) =>
        canAssignMember(m, {
          currentUserId,
          isCurrentUserAdmin,
          isCurrentUserManager,
        }),
      ),
    [members, currentUserId, isCurrentUserAdmin, isCurrentUserManager],
  )

  return (
    <div className="mb-3">
      <CFormLabel className="fw-semibold text-dark">Giao cho</CFormLabel>

      <div className="border rounded p-3 bg-light">
        {assignableMembers.length === 0 ? (
          <div className="text-muted small">
            {members.length === 0
              ? 'Chưa có thành viên trong dự án.'
              : 'Không có thành viên nào trong phạm vi được phép phân công.'}
          </div>
        ) : (
          <div className="row g-2" style={{ maxHeight: 180, overflowY: 'auto' }}>
            {assignableMembers.map((member) => (
              <div className="col-md-6" key={member.id}>
                <CFormCheck
                  id={`assignee-${member.id}`}
                  label={
                    <span>
                      <span className="fw-semibold">{member.name}</span>
                      <span className="text-muted small ms-1">({member.email})</span>
                    </span>
                  }
                  checked={selectedIds.includes(member.id)}
                  onChange={() => onToggleMember(member.id)}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="text-muted small mt-1">
        {isCurrentUserAdmin || isCurrentUserManager
          ? 'Có thể giao một công việc cho nhiều thành viên thực hiện (không bao gồm người Chỉ xem).'
          : 'Không hiển thị người Chỉ xem; nhân viên chỉ giao cho chính mình, đồng nghiệp ngang cấp hoặc để Chưa phân công.'}
      </div>
    </div>
  )
}
