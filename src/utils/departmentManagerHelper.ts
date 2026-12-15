import { DepartmentResponse } from 'src/types/Department'
import { EmployeeResponse } from 'src/types/Employee'

const EXACT_MANAGER_CODES = new Set([
  'MANAGER',
  'HEAD',
  'DEPT_HEAD',
  'DEPARTMENT_HEAD',
  'DEPARTMENT_MANAGER',
  'TRUONG_PHONG',
  'TRUONGPHONG',
  'QUAN_LY',
  'QUANLY',
  'TP',
])

/**
 * Nhận diện chức vụ Quản lý / Trưởng phòng (loại trừ Phó phòng / Trợ lý).
 */
export function isManagerPosition(
  positionCode?: string | null,
  positionName?: string | null,
): boolean {
  const code = (positionCode ?? '').trim().toUpperCase()
  const name = (positionName ?? '').trim().toLowerCase()
  const combined = `${code.toLowerCase()} ${name}`

  if (
    combined.includes('deputy') ||
    combined.includes('vice') ||
    combined.includes('assistant') ||
    combined.includes('phó') ||
    combined.includes('pho ') ||
    combined.includes('trợ lý')
  ) {
    return false
  }

  if (
    code &&
    (EXACT_MANAGER_CODES.has(code) ||
      code.startsWith('MANAGER_') ||
      code.startsWith('HEAD_') ||
      code.startsWith('TRUONG_PHONG'))
  ) {
    return true
  }

  if (
    name &&
    (name === 'manager' ||
      name === 'quản lý' ||
      name === 'trưởng phòng' ||
      name === 'trưởng bộ phận' ||
      name.includes('trưởng phòng') ||
      name.includes('quản lý phòng') ||
      name.includes('department manager') ||
      name.includes('department head'))
  ) {
    return true
  }

  return false
}

/**
 * Nhận diện chức vụ cấp Quản lý / Leader đủ điều kiện làm Quản lý dự án (PM) trong phòng ban chủ quản.
 */
export function isEligibleManagerPosition(
  positionCode?: string | null,
  positionName?: string | null,
): boolean {
  if (isManagerPosition(positionCode, positionName)) {
    return true
  }

  const code = (positionCode ?? '').trim().toUpperCase()
  const name = (positionName ?? '').trim().toLowerCase()
  const combined = `${code.toLowerCase()} ${name}`

  if (
    combined.includes('intern') ||
    combined.includes('thực tập') ||
    combined.includes('assistant') ||
    combined.includes('trợ lý')
  ) {
    return false
  }

  return (
    code === 'LEADER' ||
    code === 'TEAM_LEAD' ||
    code === 'TECH_LEAD' ||
    code === 'PM' ||
    code === 'PROJECT_MANAGER' ||
    code.startsWith('LEAD_') ||
    name.includes('leader') ||
    name.includes('team lead') ||
    name.includes('tech lead') ||
    name.includes('trưởng nhóm') ||
    name.includes('quản lý dự án') ||
    name.includes('project manager')
  )
}

/**
 * Xác định Quản lý thực tế của một phòng ban:
 * 1) Ưu tiên `dept.managerUserId` từ Backend
 * 2) Nếu dữ liệu cũ chưa lưu `managerUserId`, tự động đối chiếu nhân viên active thuộc phòng ban có chức vụ Manager / Trưởng phòng
 */
export function resolveDepartmentManager(
  dept: DepartmentResponse,
  employees: EmployeeResponse[],
): {
  managerUserId: string | null
  managerName: string | null
  managerEmail: string | null
} {
  if (dept.managerUserId) {
    const matchedEmp = employees.find((e) => e.userId === dept.managerUserId)
    if (!matchedEmp || matchedEmp.isActive) {
      return {
        managerUserId: dept.managerUserId,
        managerName: dept.managerName || matchedEmp?.fullName || null,
        managerEmail: dept.managerEmail || matchedEmp?.email || null,
      }
    }
  }

  const fallbackByPosition = employees.find(
    (emp) =>
      emp.isActive &&
      Boolean(emp.userId) &&
      emp.departmentId === dept.id &&
      isManagerPosition(emp.positionCode, emp.positionName),
  )

  if (fallbackByPosition) {
    return {
      managerUserId: fallbackByPosition.userId,
      managerName: fallbackByPosition.fullName,
      managerEmail: fallbackByPosition.email,
    }
  }

  return {
    managerUserId: null,
    managerName: null,
    managerEmail: null,
  }
}

/**
 * Bổ sung đầy đủ thông tin Quản lý cho danh sách phòng ban.
 */
export function enrichDepartmentsWithManagers(
  departments: DepartmentResponse[],
  employees: EmployeeResponse[],
): DepartmentResponse[] {
  return departments.map((dept) => {
    const resolved = resolveDepartmentManager(dept, employees)
    return {
      ...dept,
      managerUserId: resolved.managerUserId,
      managerName: resolved.managerName,
      managerEmail: resolved.managerEmail,
    }
  })
}
