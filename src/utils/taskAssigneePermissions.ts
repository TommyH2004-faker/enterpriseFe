import type { TaskAssigneeOption } from 'src/views/TaskDetail/components/TaskAssigneesSection'

const ADMIN_ROLE_CODES = new Set(['SUPER_ADMIN', 'ADMINS', 'ADMIN', 'ADMINISTRATOR'])

export function mapProjectMemberToAssigneeOption(member: any): TaskAssigneeOption | null {
  const id = member?.id || member?.userId || member?.employeeId || ''
  if (!id) return null
  return {
    id,
    userId: member?.userId,
    employeeId: member?.employeeId,
    name: member?.name || member?.fullName || member?.email || 'Thành viên',
    email: member?.email || '',
    role: member?.role || '',
    projectRole: member?.projectRole || '',
    isProjectManager: Boolean(member?.isProjectManager),
    isDepartmentManager: Boolean(member?.isDepartmentManager),
  }
}

export function canAssignMember(
  member: TaskAssigneeOption,
  context: {
    currentUserId?: string
    isCurrentUserAdmin: boolean
    isCurrentUserManager: boolean
  },
): boolean {
  const projRoleLower = String(member.projectRole ?? '').trim().toLowerCase()
  const isPm = Boolean(member.isProjectManager) || projRoleLower === 'projectmanager'
  const isDeptMgr = Boolean(member.isDepartmentManager)
  const isViewer = !isPm && !isDeptMgr && projRoleLower === 'viewer'

  if (isViewer) return false
  if (context.isCurrentUserAdmin || context.isCurrentUserManager) return true

  const currentLower = String(context.currentUserId ?? '').trim().toLowerCase()
  const memberIds = [member.id, member.userId, member.employeeId]
    .filter(Boolean)
    .map((v) => String(v).toLowerCase())
  if (currentLower && memberIds.includes(currentLower)) {
    return true
  }

  const sysRoleUpper = String(member.role ?? '').trim().toUpperCase()
  if (isPm || isDeptMgr || ADMIN_ROLE_CODES.has(sysRoleUpper)) {
    return false
  }

  return true
}
