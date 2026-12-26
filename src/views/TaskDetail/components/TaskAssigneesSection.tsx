import React, { useMemo, useState } from 'react'
import { CButton, CDropdown, CDropdownMenu, CDropdownToggle, CFormCheck, CFormInput } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilLockLocked, cilUser, cilUserPlus, cilX } from '@coreui/icons'
import { ChevronDown, Lock } from 'lucide-react'
import { authStorage } from 'src/services/authStorage'
import { canAssignMember } from 'src/utils/taskAssigneePermissions'
import { TaskListAssignee } from 'src/types/task'

export interface TaskAssigneeOption {
  id: string
  userId?: string
  employeeId?: string
  name: string
  email?: string
  role?: string
  projectRole?: string
  isProjectManager?: boolean
  isDepartmentManager?: boolean
}

interface TaskAssigneesSectionProps {
  members: TaskAssigneeOption[]
  taskAssignees?: TaskListAssignee[]
  selectedIds: string[]
  initialized: boolean
  saving: boolean
  canEdit?: boolean
  isCurrentUserManager?: boolean
  hasChanges?: boolean
  onChange: (ids: string[]) => void
  onSave: () => void
}

export const TaskAssigneesSection: React.FC<TaskAssigneesSectionProps> = ({
  members,
  taskAssignees = [],
  selectedIds,
  initialized,
  saving,
  canEdit = true,
  isCurrentUserManager = false,
  hasChanges,
  onChange,
  onSave,
}) => {
  const [search, setSearch] = useState('')
  const currentUserId = authStorage.getCurrentUserId()
  const isCurrentUserAdmin = authStorage.isAdmin()

  const selectedSet = useMemo(
    () => new Set(selectedIds.map((id) => id.toLowerCase())),
    [selectedIds],
  )

  const memberMatchesId = (member: TaskAssigneeOption, targetLower: string) =>
    member.id.toLowerCase() === targetLower ||
    (member.userId ? member.userId.toLowerCase() === targetLower : false) ||
    (member.employeeId ? member.employeeId.toLowerCase() === targetLower : false)

  const isMemberSelected = (member: TaskAssigneeOption) =>
    selectedSet.has(member.id.toLowerCase()) ||
    (member.userId ? selectedSet.has(member.userId.toLowerCase()) : false) ||
    (member.employeeId ? selectedSet.has(member.employeeId.toLowerCase()) : false)

  const toggle = (member: TaskAssigneeOption, checked: boolean) => {
    const aliases = [member.id, member.userId, member.employeeId]
      .filter((v): v is string => Boolean(v))
      .map((v) => v.toLowerCase())

    const next = new Set(selectedSet)
    for (const alias of aliases) {
      next.delete(alias)
    }
    if (checked) {
      next.add(member.id.toLowerCase())
    }
    // Match back original IDs from members or selectedIds
    const updated = Array.from(next).map((lowId) => {
      const foundMember = members.find((m) => memberMatchesId(m, lowId))
      if (foundMember) return foundMember.id
      const foundSelected = selectedIds.find((sid) => sid.toLowerCase() === lowId)
      return foundSelected || lowId
    })
    onChange(updated)
  }

  const removeAssignee = (idToRemove: string) => {
    const next = selectedIds.filter(
      (id) => id.toLowerCase() !== idToRemove.toLowerCase(),
    )
    onChange(next)
  }

  const filteredMembers = useMemo(() => {
    const assignable = members.filter((m) =>
      canAssignMember(m, {
        currentUserId,
        isCurrentUserAdmin,
        isCurrentUserManager,
      }),
    )
    if (!search.trim()) return assignable
    const term = search.toLowerCase()
    return assignable.filter(
      (m) =>
        m.name?.toLowerCase().includes(term) ||
        m.email?.toLowerCase().includes(term),
    )
  }, [members, search, currentUserId, isCurrentUserAdmin, isCurrentUserManager])

  const canRemoveAssigneeId = (id: string) => {
    if (isCurrentUserAdmin || isCurrentUserManager) return true
    const historicalAssignee = taskAssignees.find(
      (item) => item.id.toLowerCase() === id.toLowerCase(),
    )
    if (historicalAssignee) {
      return historicalAssignee.canRemove !== false
    }
    return true
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-1">
        <label
          className="text-uppercase text-muted fw-bold small d-block mb-0"
          style={{ fontSize: '11px' }}
        >
          Người thực hiện
        </label>
        {canEdit && (hasChanges ?? selectedIds.length > 0) && (
          <CButton
            color="primary"
            variant="ghost"
            size="sm"
            className="py-0 px-1 text-decoration-none fw-semibold"
            disabled={saving}
            onClick={onSave}
          >
            Lưu
          </CButton>
        )}
      </div>

      <div className="bg-white p-2 rounded-3 border shadow-none">
        {/* Danh sách người thực hiện đã gán */}
        {selectedIds.length > 0 ? (
          <div
            className="d-flex flex-column gap-1 mb-2"
            style={{ maxHeight: 100, overflowY: 'auto' }}
          >
            {selectedIds.map((id) => {
              const idLower = id.toLowerCase()
              const member = members.find((item) => memberMatchesId(item, idLower))
              const historicalAssignee = taskAssignees.find(
                (item) => item.id.toLowerCase() === id.toLowerCase(),
              )
              const displayName =
                member?.name ||
                historicalAssignee?.fullName ||
                historicalAssignee?.username ||
                `Thành viên (${id.slice(0, 8)})`
              const isFormerMember = Boolean(
                historicalAssignee?.isFormerMember || (!member && historicalAssignee),
              )
              const canRemoveThis = canRemoveAssigneeId(id)
              const initial = displayName.trim().charAt(0).toUpperCase()

              return (
                <div
                  key={id}
                  className="d-flex align-items-center justify-content-between px-2 py-1 bg-light rounded-2 border border-light"
                >
                  <div className="d-flex align-items-center gap-2 min-w-0 flex-wrap">
                    <div
                      className={`rounded-circle ${
                        isFormerMember ? 'bg-secondary' : 'bg-primary'
                      } text-white d-flex align-items-center justify-content-center fw-bold flex-shrink-0`}
                      style={{ width: 24, height: 24, fontSize: '11px' }}
                    >
                      {initial}
                    </div>
                    <span className="small fw-semibold text-dark text-truncate">
                      {displayName}
                    </span>
                    {isFormerMember && (
                      <span
                        className="badge bg-secondary text-white fw-normal"
                        style={{ fontSize: '10px' }}
                      >
                        Đã rời dự án
                      </span>
                    )}
                  </div>
                  {canEdit && (canRemoveThis ? (
                    <CIcon
                      icon={cilX}
                      size="sm"
                      className="text-muted hover-text-danger cursor-pointer ms-2 flex-shrink-0"
                      onClick={() => removeAssignee(id)}
                      title={`Bỏ gán ${displayName}`}
                    />
                  ) : (
                    <CIcon
                      icon={cilLockLocked}
                      size="sm"
                      className="text-muted ms-2 flex-shrink-0"
                      title="Chỉ Quản lý dự án hoặc người đã phân công mới có quyền gỡ thành viên này"
                    />
                  ))}
                </div>
              )
            })}
          </div>
        ) : (
          <div className="small text-muted fst-italic mb-2 px-1">
            Chưa có người thực hiện nào.
          </div>
        )}

        {/* Nút dropdown thêm thành viên hoặc thông báo chỉ đọc */}
        {canEdit ? (
          <CDropdown placement="bottom-start" className="w-100">
            <CDropdownToggle
              color="light"
              size="sm"
              caret={false}
              className="border w-100 text-start text-secondary d-flex align-items-center justify-content-between py-1 px-2 shadow-none"
            >
              <span className="d-flex align-items-center gap-2 small fw-semibold">
                <CIcon icon={cilUserPlus} size="sm" className="text-primary" />
                {selectedIds.length === 0
                  ? 'Gán người thực hiện...'
                  : '+ Thêm / Đổi người thực hiện'}
              </span>
              <ChevronDown size={14} className="text-muted" />
            </CDropdownToggle>
            <CDropdownMenu
              className="p-3 shadow border-0"
              style={{ width: 'min(280px, calc(100vw - 32px))', maxHeight: 320, overflowY: 'auto' }}
            >
              <div className="fw-bold mb-2 small text-dark">Danh sách thành viên</div>
              {members.length > 5 && (
                <CFormInput
                  size="sm"
                  placeholder="Tìm thành viên..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="mb-2 bg-light border-0"
                />
              )}
              {filteredMembers.length === 0 ? (
                <div className="small text-muted py-2 text-center">
                  Không tìm thấy thành viên.
                </div>
              ) : (
                filteredMembers.map((member) => {
                  const isChecked = isMemberSelected(member)
                  const lockUncheck = isChecked && !canRemoveAssigneeId(member.id)
                  const initial = (member.name || 'U').trim().charAt(0).toUpperCase()
                  return (
                    <div
                      key={member.id}
                      className={`d-flex align-items-center justify-content-between py-1 px-1 rounded ${
                        lockUncheck ? 'opacity-75' : 'hover-bg-light cursor-pointer'
                      }`}
                      onClick={() => !lockUncheck && toggle(member, !isChecked)}
                      title={
                        lockUncheck
                          ? 'Chỉ Quản lý dự án hoặc người đã phân công mới có quyền gỡ'
                          : undefined
                      }
                    >
                      <div className="d-flex align-items-center gap-2 min-w-0">
                        <div
                          className="rounded-circle bg-secondary bg-opacity-25 text-primary d-flex align-items-center justify-content-center fw-bold flex-shrink-0"
                          style={{ width: 22, height: 22, fontSize: '10px' }}
                        >
                          {initial}
                        </div>
                        <span className="small text-dark text-truncate fw-medium">
                          {member.name}
                        </span>
                      </div>
                      <CFormCheck
                        id={`assignee-check-${member.id}`}
                        checked={isChecked}
                        disabled={lockUncheck}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          e.stopPropagation()
                          if (!lockUncheck) toggle(member, e.target.checked)
                        }}
                        className="m-0 cursor-pointer"
                      />
                    </div>
                  )
                })
              )}
              {!isCurrentUserAdmin && !isCurrentUserManager && (
                <div className="text-muted border-top mt-2 pt-2" style={{ fontSize: '11px' }}>
                  Chỉ hiển thị bạn và đồng nghiệp ngang cấp (không gồm Quản lý, Trưởng phòng, người Chỉ xem).
                </div>
              )}
            </CDropdownMenu>
          </CDropdown>
        ) : (
          <div className="text-muted small fst-italic px-2 py-1 bg-light rounded text-center border border-light d-flex align-items-center justify-content-center gap-1" style={{ fontSize: '11px' }}>
            <Lock size={12} className="flex-shrink-0" />
            <span>Chỉ Người tạo việc, Quản lý dự án, Trưởng phòng hoặc Quản trị viên mới có quyền phân công.</span>
          </div>
        )}
      </div>
    </div>
  )
}