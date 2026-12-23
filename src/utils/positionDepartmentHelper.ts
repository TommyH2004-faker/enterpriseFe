import { DepartmentResponse } from 'src/types/Department'
import { PositionResponse } from 'src/types/Employee'

export type PositionGroupKey =
  | 'EXEC'
  | 'ENGINEERING'
  | 'QA'
  | 'DEVOPS'
  | 'BA'
  | 'PMO'
  | 'HR'
  | 'FINANCE'
  | 'SALES'
  | 'MARKETING'
  | 'CUSTOMER_SUCCESS'
  | 'COMMON'
  | 'OTHER'

export const POSITION_GROUP_LABELS: Record<PositionGroupKey, string> = {
  EXEC: 'Ban Điều hành',
  ENGINEERING: 'Phát triển phần mềm',
  QA: 'Kiểm thử chất lượng (QA)',
  DEVOPS: 'Hạ tầng & DevOps',
  BA: 'Phân tích nghiệp vụ (BA)',
  PMO: 'Quản lý dự án (PMO)',
  HR: 'Hành chính - Nhân sự (HR)',
  FINANCE: 'Tài chính - Kế toán',
  SALES: 'Kinh doanh (Sales)',
  MARKETING: 'Marketing',
  CUSTOMER_SUCCESS: 'Chăm sóc khách hàng',
  COMMON: 'Chức vụ dùng chung mọi phòng ban',
  OTHER: 'Chức vụ khác',
}

const DEPARTMENT_CODE_TO_GROUP: Record<string, PositionGroupKey> = {
  EXEC: 'EXEC',
  ENGINEERING: 'ENGINEERING',
  QA: 'QA',
  DEVOPS: 'DEVOPS',
  BA: 'BA',
  PMO: 'PMO',
  HR: 'HR',
  FINANCE: 'FINANCE',
  SALES: 'SALES',
  MARKETING: 'MARKETING',
  CUSTOMER_SUCCESS: 'CUSTOMER_SUCCESS',
}

export function resolveDepartmentGroupKey(department?: DepartmentResponse | null): PositionGroupKey {
  if (!department) return 'COMMON'
  const code = (department.code || '').trim().toUpperCase()
  if (DEPARTMENT_CODE_TO_GROUP[code]) {
    return DEPARTMENT_CODE_TO_GROUP[code]
  }

  const name = (department.name || '').toLowerCase()
  if (name.includes('điều hành') || name.includes('giám đốc')) return 'EXEC'
  if (name.includes('phần mềm') || name.includes('kỹ thuật') || name.includes('công nghệ')) return 'ENGINEERING'
  if (name.includes('kiểm thử') || name.includes('qa')) return 'QA'
  if (name.includes('devops') || name.includes('hạ tầng')) return 'DEVOPS'
  if (name.includes('phân tích')) return 'BA'
  if (name.includes('quản lý dự án') || name.includes('pmo')) return 'PMO'
  if (name.includes('nhân sự') || name.includes('hành chính')) return 'HR'
  if (name.includes('tài chính') || name.includes('kế toán')) return 'FINANCE'
  if (name.includes('kinh doanh')) return 'SALES'
  if (name.includes('marketing')) return 'MARKETING'
  if (name.includes('chăm sóc khách hàng')) return 'CUSTOMER_SUCCESS'
  return 'COMMON'
}

export function resolvePositionGroupKey(position: PositionResponse): PositionGroupKey {
  const code = (position.code || '').trim().toUpperCase()
  const name = (position.name || '').trim().toLowerCase()

  if (['CEO', 'CFO', 'COO', 'CTO'].includes(code) || name.includes('tổng giám đốc') || name.includes('giám đốc')) {
    return 'EXEC'
  }
  if (
    code.includes('DEVELOPER') ||
    code === 'TECH_LEAD' ||
    code === 'TEAM_LEAD' ||
    code === 'ENGINEERING_MANAGER' ||
    name.includes('lập trình') ||
    name.includes('trưởng nhóm kỹ thuật') ||
    name.includes('phát triển phần mềm')
  ) {
    return 'ENGINEERING'
  }
  if (code.startsWith('QA_') || code === 'TESTER' || name.includes('kiểm thử')) {
    return 'QA'
  }
  if (code.includes('DEVOPS') || name.includes('devops') || name.includes('hạ tầng')) {
    return 'DEVOPS'
  }
  if (code.includes('BUSINESS_ANALYST') || code === 'BA' || name.includes('phân tích nghiệp vụ')) {
    return 'BA'
  }
  if (
    code.startsWith('PMO_') ||
    code === 'PROJECT_MANAGER' ||
    code === 'SCRUM_MASTER' ||
    name.includes('quản lý dự án') ||
    name.includes('scrum')
  ) {
    return 'PMO'
  }
  if (code.startsWith('HR') || name.includes('nhân sự') || name.includes('tuyển dụng')) {
    return 'HR'
  }
  if (code.includes('ACCOUNTANT') || code.includes('FINANCE') || name.includes('kế toán') || name.includes('tài chính')) {
    return 'FINANCE'
  }
  if (code.includes('SALES') || name.includes('kinh doanh')) {
    return 'SALES'
  }
  if (code.includes('MARKETING') || name.includes('marketing')) {
    return 'MARKETING'
  }
  if (code.includes('CUSTOMER_') || name.includes('khách hàng')) {
    return 'CUSTOMER_SUCCESS'
  }
  if (
    ['STAFF', 'INTERN', 'EMPLOYEE', 'MEMBER', 'DEPARTMENT_MANAGER', 'DEPUTY_MANAGER', 'MANAGER'].includes(code) ||
    name === 'nhân viên' ||
    name === 'thực tập sinh' ||
    name === 'trưởng phòng' ||
    name === 'phó phòng'
  ) {
    return 'COMMON'
  }

  return 'OTHER'
}

export function isPositionCompatibleWithDepartment(
  position: PositionResponse,
  department?: DepartmentResponse | null,
): boolean {
  if (!department) return true
  if (position.departmentId !== undefined && position.departmentId !== null) {
    return position.departmentId === department.id
  }
  const posGroup = resolvePositionGroupKey(position)
  if (posGroup === 'COMMON' || posGroup === 'OTHER') return true
  return posGroup === resolveDepartmentGroupKey(department)
}

export interface GroupedPositionSection {
  key: string
  label: string
  positions: PositionResponse[]
}

export function groupPositionsForDepartment(
  positions: PositionResponse[],
  selectedDepartment: DepartmentResponse | undefined,
  showAllDepartmentPositions: boolean,
  currentPositionId?: string,
): GroupedPositionSection[] {
  if (!selectedDepartment) {
    const byGroup = new Map<PositionGroupKey, PositionResponse[]>()
    for (const pos of positions) {
      const key = resolvePositionGroupKey(pos)
      if (!byGroup.has(key)) byGroup.set(key, [])
      byGroup.get(key)!.push(pos)
    }

    const orderedKeys: PositionGroupKey[] = [
      'COMMON',
      'ENGINEERING',
      'QA',
      'DEVOPS',
      'BA',
      'PMO',
      'HR',
      'FINANCE',
      'SALES',
      'MARKETING',
      'CUSTOMER_SUCCESS',
      'EXEC',
      'OTHER',
    ]

    return orderedKeys
      .filter((k) => (byGroup.get(k)?.length ?? 0) > 0)
      .map((k) => ({
        key: k,
        label: POSITION_GROUP_LABELS[k],
        positions: byGroup.get(k)!,
      }))
  }

  const deptGroup = resolveDepartmentGroupKey(selectedDepartment)
  const deptPositions: PositionResponse[] = []
  const commonPositions: PositionResponse[] = []
  const otherPositions: PositionResponse[] = []

  for (const pos of positions) {
    if (pos.departmentId) {
      if (pos.departmentId === selectedDepartment.id) {
        deptPositions.push(pos)
      } else if (showAllDepartmentPositions || pos.id === currentPositionId) {
        otherPositions.push(pos)
      }
      continue
    }

    const posGroup = resolvePositionGroupKey(pos)
    if (posGroup === deptGroup) {
      deptPositions.push(pos)
    } else if (posGroup === 'COMMON') {
      commonPositions.push(pos)
    } else if (showAllDepartmentPositions || pos.id === currentPositionId) {
      otherPositions.push(pos)
    }
  }

  const sections: GroupedPositionSection[] = []
  if (deptPositions.length > 0) {
    sections.push({
      key: `DEPT_${deptGroup}`,
      label: `Chức vụ phòng ${selectedDepartment.name}`,
      positions: deptPositions,
    })
  }
  if (commonPositions.length > 0) {
    sections.push({
      key: 'COMMON',
      label: POSITION_GROUP_LABELS.COMMON,
      positions: commonPositions,
    })
  }
  if (otherPositions.length > 0) {
    sections.push({
      key: 'OTHER_DEPTS',
      label: 'Chức vụ thuộc phòng ban khác',
      positions: otherPositions,
    })
  }

  return sections
}
