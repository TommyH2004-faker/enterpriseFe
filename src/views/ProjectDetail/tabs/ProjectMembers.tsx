import React, { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { CCard, CCardBody } from '@coreui/react'
import toast from 'react-hot-toast'
import { authStorage } from 'src/services/authStorage'
import { employeeService } from 'src/services/employeeService'
import { isEligibleManagerPosition } from 'src/utils/departmentManagerHelper'
import {
  MemberRemovalCheckResponse,
  ProjectMemberResponse,
  projectService,
} from 'src/services/projectService'
import { EmployeeResponse } from 'src/types/Employee'
import { ProjectDetail } from 'src/types/ProjectType/project'
import { AddProjectMemberModal } from './components/AddProjectMemberModal'
import {
  ChangeProjectManagerModal,
  ReassignCandidateOption,
  RemoveProjectMemberModal,
} from './components/ProjectMemberActionModals'
import { ProjectMembersTableSection } from './components/ProjectMembersTableSection'

interface ProjectDetailContext {
  project: ProjectDetail | null
  refetch?: () => Promise<void> | void
}

const getErrorMessage = (err: any, fallback: string) =>
  err?.response?.data?.errors?.[0]?.message || err?.response?.data?.message || fallback

const ProjectMembers: React.FC = () => {
  const context = useOutletContext<ProjectDetailContext | null>()
  const project = context?.project

  const [members, setMembers] = useState<ProjectMemberResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Add Member state (selectedUserIds lưu User.Id)
  const [showAddModal, setShowAddModal] = useState(false)
  const [projectEmployees, setProjectEmployees] = useState<EmployeeResponse[]>([])
  const [loadingEmployees, setLoadingEmployees] = useState(false)
  const [employeeSearch, setEmployeeSearch] = useState('')
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([])
  const [adding, setAdding] = useState(false)

  // Remove Member state
  const [showRemoveModal, setShowRemoveModal] = useState(false)
  const [selectedMember, setSelectedMember] = useState<ProjectMemberResponse | null>(null)
  const [removalCheck, setRemovalCheck] = useState<MemberRemovalCheckResponse | null>(null)
  const [loadingMemberTaskCount, setLoadingMemberTaskCount] = useState(false)
  const [taskAction, setTaskAction] = useState<'Reassign' | 'Unassign'>('Reassign')
  const [reassignToUserId, setReassignToUserId] = useState('')
  const [removing, setRemoving] = useState(false)

  // Change Project Manager state (Admin / Trưởng phòng chủ quản)
  const [showChangePmModal, setShowChangePmModal] = useState(false)
  const [pmProjectMemberCandidates, setPmProjectMemberCandidates] = useState<EmployeeResponse[]>([])
  const [pmDepartmentCandidates, setPmDepartmentCandidates] = useState<EmployeeResponse[]>([])
  const [loadingPmCandidates, setLoadingPmCandidates] = useState(false)
  const [selectedNewPmUserId, setSelectedNewPmUserId] = useState('')
  const [changingPm, setChangingPm] = useState(false)

  const currentUserId = authStorage.getCurrentUserId()?.toLowerCase() ?? ''
  const isCurrentUserAdmin = authStorage.isAdmin()
  const projectStatusLower = String(project?.status ?? '').toLowerCase()
  const isProjectClosed =
    projectStatusLower === 'completed' || projectStatusLower === 'cancelled'
  const isMemberProjectManager = (member: ProjectMemberResponse): boolean => {
    const mId = (member.userId || member.id || '').toLowerCase()
    const pmId = (project?.managerId || project?.manager?.id || '').toLowerCase()
    return (
      Boolean(mId && pmId && mId === pmId) ||
      String(member.role ?? '').toLowerCase().includes('projectmanager')
    )
  }

  const allowedActionSet = new Set(
    (project?.allowedActions ?? []).map((a) => String(a).trim().toLowerCase()),
  )
  const isCurrentUserMemberManager = members.some((m) => {
    const mId = (m.userId || m.id || '').toLowerCase()
    return Boolean(currentUserId && mId === currentUserId && isMemberProjectManager(m))
  })
  const isCurrentUserManager =
    (Boolean(currentUserId) &&
      ((Boolean(project?.managerId) && project!.managerId!.toLowerCase() === currentUserId) ||
        (Boolean(project?.manager?.id) && project!.manager!.id.toLowerCase() === currentUserId))) ||
    isCurrentUserMemberManager ||
    allowedActionSet.has('add_member')
  const canManageMembers = !isProjectClosed && (isCurrentUserAdmin || isCurrentUserManager)
  const canChangeProjectManager =
    !isProjectClosed && (isCurrentUserAdmin || allowedActionSet.has('change_manager'))

  const loadProjectMembers = async (silent = false) => {
    if (!project?.id) {
      setMembers([])
      return
    }

    try {
      if (!silent) {
        setLoading(true)
        setError('')
      }
      const result = await projectService.getProjectMembers(project.id)
      setMembers(result)
    } catch (err: any) {
      if (!silent) {
        setMembers([])
        setError(getErrorMessage(err, 'Không thể tải danh sách thành viên dự án.'))
      } else {
        toast.error(getErrorMessage(err, 'Không thể làm mới danh sách thành viên dự án.'))
      }
    } finally {
      if (!silent) {
        setLoading(false)
      }
    }
  }

  useEffect(() => {
    void loadProjectMembers(false)
  }, [project?.id])

  const availableEmployees = useMemo(() => {
    const existingMemberUserIds = new Set(
      members.map((member) => {
        const memberWithUserId = member as ProjectMemberResponse & { userId?: string }
        return memberWithUserId.userId ?? member.id
      }),
    )
    return projectEmployees.filter((employee) => !existingMemberUserIds.has(employee.userId))
  }, [projectEmployees, members])

  const filteredEmployees = useMemo(() => {
    const keyword = employeeSearch.trim().toLowerCase()
    if (!keyword) return availableEmployees

    return availableEmployees.filter((employee) => {
      const fullName = employee.fullName?.toLowerCase() || ''
      const employeeCode = employee.employeeCode?.toLowerCase() || ''
      const positionName = employee.positionName?.toLowerCase() || ''
      const departmentName = employee.departmentName?.toLowerCase() || ''

      return (
        fullName.includes(keyword) ||
        employeeCode.includes(keyword) ||
        positionName.includes(keyword) ||
        departmentName.includes(keyword)
      )
    })
  }, [availableEmployees, employeeSearch])

  const openAddModal = async () => {
    if (!project?.id) {
      toast.error('Không xác định được dự án.')
      return
    }

    setShowAddModal(true)
    setSelectedUserIds([])
    setEmployeeSearch('')
    setProjectEmployees([])

    try {
      setLoadingEmployees(true)
      const employees = await employeeService.getEmployees(
        { includeInactive: false },
        { skipAuthRedirect403: true },
      )
      setProjectEmployees((employees || []).filter((e) => e.isActive))
    } catch (err: any) {
      setProjectEmployees([])
      toast.error(getErrorMessage(err, 'Không thể tải danh sách nhân viên.'))
    } finally {
      setLoadingEmployees(false)
    }
  }

  const closeAddModal = () => {
    if (adding) return
    setShowAddModal(false)
    setProjectEmployees([])
    setSelectedUserIds([])
    setEmployeeSearch('')
  }

  const handleEmployeeChange = (userId: string, checked: boolean) => {
    if (checked) {
      setSelectedUserIds((current) => (current.includes(userId) ? current : [...current, userId]))
    } else {
      setSelectedUserIds((current) => current.filter((id) => id !== userId))
    }
  }

  const handleSelectAll = () => {
    const visibleUserIds = filteredEmployees.map((e) => e.userId)
    setSelectedUserIds((current) => Array.from(new Set([...current, ...visibleUserIds])))
  }

  const handleAddMembers = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!project?.id) {
      toast.error('Không xác định được dự án.')
      return
    }
    if (selectedUserIds.length === 0) {
      toast.error('Vui lòng chọn ít nhất một nhân viên.')
      return
    }

    try {
      setAdding(true)
      let successCount = 0
      let failedCount = 0

      for (const userId of selectedUserIds) {
        try {
          await projectService.addProjectMember(project.id, userId)
          successCount++
        } catch {
          failedCount++
        }
      }

      if (successCount > 0) {
        await loadProjectMembers(true)
      }

      if (successCount > 0 && failedCount === 0) {
        toast.success(`Đã thêm ${successCount} thành viên vào dự án.`)
        setShowAddModal(false)
        setProjectEmployees([])
        setSelectedUserIds([])
        setEmployeeSearch('')
        return
      }

      if (successCount > 0 && failedCount > 0) {
        toast.success(`Đã thêm ${successCount} thành viên.`)
        toast.error(`Không thể thêm ${failedCount} thành viên.`)
        setShowAddModal(false)
        setProjectEmployees([])
        setSelectedUserIds([])
        setEmployeeSearch('')
        return
      }

      toast.error('Không thể thêm các thành viên đã chọn.')
    } finally {
      setAdding(false)
    }
  }

  const reassignCandidates = useMemo<ReassignCandidateOption[]>(() => {
    const removingUserId = (selectedMember?.userId || selectedMember?.id || '').toLowerCase()
    const pmId = (project?.managerId || project?.manager?.id || '').toLowerCase()
    const map = new Map<string, ReassignCandidateOption>()

    if (pmId && pmId !== removingUserId) {
      const pmMember = members.find(
        (m) => (m.userId || m.id || '').toLowerCase() === pmId,
      )
      map.set(pmId, {
        userId: pmMember?.userId || pmMember?.id || project?.managerId || project?.manager?.id || '',
        name: pmMember?.name || project?.managerName || project?.manager?.fullName || 'Quản lý dự án',
        email: pmMember?.email || project?.manager?.email,
        isProjectManager: true,
      })
    }

    for (const m of members) {
      const uid = m.userId || m.id
      if (!uid || uid.toLowerCase() === removingUserId) continue
      const key = uid.toLowerCase()
      if (!map.has(key)) {
        map.set(key, {
          userId: uid,
          name: m.name,
          email: m.email,
          isProjectManager: isMemberProjectManager(m),
        })
      }
    }

    return Array.from(map.values()).sort((a, b) =>
      a.isProjectManager === b.isProjectManager
        ? a.name.localeCompare(b.name, 'vi')
        : a.isProjectManager
          ? -1
          : 1,
    )
  }, [members, project, selectedMember])

  const openRemoveModal = (member: ProjectMemberResponse) => {
    if (isMemberProjectManager(member)) {
      toast.error(
        'Không thể gỡ Quản lý dự án khỏi dự án. Vui lòng chuyển giao vai trò Quản lý dự án trước.',
      )
      return
    }
    if (member.isDepartmentManager) {
      toast.error(
        'Không thể gỡ Trưởng phòng chủ quản khỏi dự án của phòng ban (thành viên bắt buộc).',
      )
      return
    }

    const defaultPmId = project?.managerId || project?.manager?.id || ''
    setSelectedMember(member)
    setRemovalCheck(null)
    setTaskAction('Reassign')
    setReassignToUserId(defaultPmId)
    setShowRemoveModal(true)

    if (project?.id) {
      const targetUserId = member.userId || member.id
      setLoadingMemberTaskCount(true)
      void projectService
        .getMemberRemovalCheck(project.id, targetUserId)
        .then((check) => {
          setRemovalCheck(check)
          if (check.suggestedAssigneeUserId) {
            setReassignToUserId(check.suggestedAssigneeUserId)
          }
        })
        .catch((err: any) => {
          toast.error(getErrorMessage(err, 'Không thể kiểm tra trạng thái công việc của thành viên.'))
        })
        .finally(() => setLoadingMemberTaskCount(false))
    }
  }

  const closeRemoveModal = () => {
    if (removing) return
    setShowRemoveModal(false)
    setSelectedMember(null)
    setRemovalCheck(null)
  }

  const handleRemoveMember = async () => {
    if (!project?.id || !selectedMember) return
    const incompleteCount = removalCheck?.incompleteTaskCount ?? 0
    if (incompleteCount > 0 && taskAction === 'Reassign' && !reassignToUserId) {
      toast.error('Vui lòng chọn thành viên nhận chuyển giao công việc.')
      return
    }

    try {
      setRemoving(true)
      const targetUserId = selectedMember.userId || selectedMember.id
      await projectService.removeProjectMember(
        project.id,
        targetUserId,
        incompleteCount > 0
          ? {
              taskAction,
              reassignToUserId: taskAction === 'Reassign' ? reassignToUserId : null,
            }
          : undefined,
      )
      toast.success(
        incompleteCount === 0
          ? 'Đã xóa thành viên khỏi dự án.'
          : taskAction === 'Reassign'
            ? `Đã xóa thành viên và chuyển giao ${incompleteCount} công việc chưa xong.`
            : `Đã xóa thành viên và bỏ gán ${incompleteCount} công việc chưa xong.`,
      )
      setShowRemoveModal(false)
      setSelectedMember(null)
      setRemovalCheck(null)
      await Promise.all([
        loadProjectMembers(true),
        Promise.resolve(context?.refetch?.()),
      ])
    } catch (err: any) {
      const conflictCheck = err?.response?.data?.data as MemberRemovalCheckResponse | undefined
      if (conflictCheck && typeof conflictCheck.incompleteTaskCount === 'number') {
        setRemovalCheck(conflictCheck)
        if (conflictCheck.suggestedAssigneeUserId) {
          setReassignToUserId(conflictCheck.suggestedAssigneeUserId)
        }
      }
      toast.error(getErrorMessage(err, 'Không thể xóa thành viên khỏi dự án.'))
    } finally {
      setRemoving(false)
    }
  }

  const openChangePmModal = async () => {
    if (!project?.id) return
    setShowChangePmModal(true)
    setSelectedNewPmUserId('')
    try {
      setLoadingPmCandidates(true)
      const list = await employeeService.getEmployees(
        { includeInactive: false },
        { skipAuthRedirect403: true },
      )
      const currentPmId = (project.managerId || project.manager?.id || '').toLowerCase()
      const projectDeptId = (project.departmentId || project.department?.id || '').toLowerCase()

      const activeNonViewerProjectMemberIds = new Set<string>()
      for (const m of members) {
        const roleStr = String(m.projectRole ?? m.role ?? '').trim().toLowerCase()
        if (roleStr === 'viewer') continue
        ;[m.userId, m.id, m.employeeId]
          .filter(Boolean)
          .forEach((id) => activeNonViewerProjectMemberIds.add(String(id).toLowerCase()))
      }

      const inProject: EmployeeResponse[] = []
      const inSameDepartment: EmployeeResponse[] = []

      for (const emp of list || []) {
        if (!emp.isActive || !emp.userId) continue
        const uidLower = emp.userId.toLowerCase()
        const empIdLower = (emp.id || '').toLowerCase()
        if (currentPmId && (uidLower === currentPmId || empIdLower === currentPmId)) continue

        const combined = `${emp.positionCode ?? ''} ${emp.positionName ?? ''}`.toLowerCase()
        if (combined.includes('intern') || combined.includes('thực tập')) continue

        const isProjectMember =
          activeNonViewerProjectMemberIds.has(uidLower) ||
          (Boolean(empIdLower) && activeNonViewerProjectMemberIds.has(empIdLower))

        if (isProjectMember) {
          inProject.push(emp)
        } else if (projectDeptId && emp.departmentId?.toLowerCase() === projectDeptId) {
          inSameDepartment.push(emp)
        }
      }

      inProject.sort((a, b) => a.fullName.localeCompare(b.fullName, 'vi'))
      inSameDepartment.sort((a, b) => a.fullName.localeCompare(b.fullName, 'vi'))

      setPmProjectMemberCandidates(inProject)
      setPmDepartmentCandidates(inSameDepartment)
    } catch (err: any) {
      setPmProjectMemberCandidates([])
      setPmDepartmentCandidates([])
      toast.error(getErrorMessage(err, 'Không thể tải danh sách nhân viên.'))
    } finally {
      setLoadingPmCandidates(false)
    }
  }

  const handleChangeProjectManager = async () => {
    if (!project?.id || !selectedNewPmUserId) {
      toast.error('Vui lòng chọn Quản lý dự án mới.')
      return
    }
    try {
      setChangingPm(true)
      await projectService.changeProjectManager(project.id, selectedNewPmUserId)
      toast.success('Đã chuyển giao Quản lý dự án thành công.')
      setShowChangePmModal(false)
      setSelectedNewPmUserId('')
      await loadProjectMembers(true)
      await context?.refetch?.()
    } catch (err: any) {
      toast.error(getErrorMessage(err, 'Không thể chuyển giao Quản lý dự án.'))
    } finally {
      setChangingPm(false)
    }
  }

  return (
    <>
      <CCard className="border-0 shadow-sm">
        <CCardBody className="p-4">
          <ProjectMembersTableSection
            project={project}
            members={members}
            loading={loading}
            error={error}
            removing={removing}
            selectedRemovingMemberId={selectedMember?.id}
            canManageMembers={canManageMembers}
            canChangeProjectManager={canChangeProjectManager}
            isMemberProjectManager={isMemberProjectManager}
            onRetry={() => void loadProjectMembers()}
            onOpenAddModal={() => void openAddModal()}
            onOpenChangePmModal={() => void openChangePmModal()}
            onOpenRemoveModal={openRemoveModal}
          />
        </CCardBody>
      </CCard>

      <AddProjectMemberModal
        visible={showAddModal}
        adding={adding}
        loadingEmployees={loadingEmployees}
        hasAnyLoadedEmployees={projectEmployees.length > 0}
        availableEmployees={availableEmployees}
        filteredEmployees={filteredEmployees}
        selectedUserIds={selectedUserIds}
        employeeSearch={employeeSearch}
        onChangeSearch={setEmployeeSearch}
        onToggleEmployee={handleEmployeeChange}
        onSelectAll={handleSelectAll}
        onClearSelection={() => setSelectedUserIds([])}
        onClose={closeAddModal}
        onSubmit={handleAddMembers}
      />

      <RemoveProjectMemberModal
        visible={showRemoveModal}
        removing={removing}
        selectedMember={selectedMember}
        loadingMemberTaskCount={loadingMemberTaskCount}
        removalCheck={removalCheck}
        taskAction={taskAction}
        reassignToUserId={reassignToUserId}
        reassignCandidates={reassignCandidates}
        onChangeTaskAction={setTaskAction}
        onChangeReassignToUserId={setReassignToUserId}
        onClose={closeRemoveModal}
        onConfirmRemove={() => void handleRemoveMember()}
      />

      <ChangeProjectManagerModal
        visible={showChangePmModal}
        changingPm={changingPm}
        loadingPmCandidates={loadingPmCandidates}
        projectMemberCandidates={pmProjectMemberCandidates}
        departmentCandidates={pmDepartmentCandidates}
        selectedNewPmUserId={selectedNewPmUserId}
        onChangeSelectedPm={setSelectedNewPmUserId}
        onClose={() => setShowChangePmModal(false)}
        onConfirmChangePm={() => void handleChangeProjectManager()}
      />
    </>
  )
}

export default ProjectMembers
