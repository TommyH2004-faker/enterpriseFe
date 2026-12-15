
// src/views/projects/hooks/useProjectForm.ts

import { useEffect, useState } from 'react'
import {
  CreateProjectRequest,
  ProjectDetail,
  ProjectPriority,
  ProjectPriorityLabel,
  UpdateProjectRequest,
} from 'src/types/ProjectType/project'

interface UseProjectFormProps {
  project?: ProjectDetail | null
}

// UI: string
// API/DB: number
const priorityMap: Record<
  ProjectPriorityLabel,
  ProjectPriority
> = {
  Low: 1,
  Medium: 2,
  High: 3,
  Critical: 4,
}

const priorityLabelMap: Record<
  ProjectPriority,
  ProjectPriorityLabel
> = {
  1: 'Low',
  2: 'Medium',
  3: 'High',
  4: 'Critical',
}

const getTodayIso = () => new Date().toISOString().slice(0, 10)

export const buildSuggestedProjectCode = (deptLabel?: string, projectName?: string): string => {
  const cleanAscii = (input: string) =>
    input
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'd')
      .toUpperCase()

  const deptPartRaw = deptLabel ? deptLabel.split('(')[0].trim() : ''
  const deptLetters = cleanAscii(deptPartRaw)
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 4)

  const nameLetters = cleanAscii(projectName || '')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 4)

  const prefix = deptLetters || nameLetters || 'DA'
  const now = new Date()
  const ym = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}`
  const suffix = nameLetters && deptLetters ? `-${nameLetters}` : `-${String(now.getDate()).padStart(2, '0')}`
  return `${prefix}-${ym}${suffix}`
}

export const useProjectForm = ({
  project,
}: UseProjectFormProps = {}) => {
  const [code, setCode] = useState('')
  const [codeTouched, setCodeTouched] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  // Thành viên dự án
  const [memberIds, setMemberIds] = useState<string[]>([])

  const [departmentId, setDepartmentId] =
    useState('')

  const [managerId, setManagerId] =
    useState('')

  const [startDate, setStartDate] =
    useState('')

  const [endDate, setEndDate] =
    useState('')

  // UI vẫn dùng string
  const [priority, setPriority] =
    useState<ProjectPriorityLabel>('Medium')

  const [errors, setErrors] =
    useState<Record<string, string>>({})

  useEffect(() => {
    // =========================
    // CREATE MODE
    // =========================
    if (!project) {
      setCode('')
      setCodeTouched(false)
      setName('')
      setDescription('')

      setMemberIds([])

      setDepartmentId('')
      setManagerId('')
      setStartDate(getTodayIso())
      setEndDate('')
      setPriority('Medium')
      setErrors({})

      return
    }

    // =========================
    // EDIT MODE
    // =========================
    setCode(project.code || '')
    setName(project.name || '')
    setDescription(project.description || '')

    setDepartmentId(
      project.departmentId ||
        project.department?.id ||
        '',
    )

    setManagerId(
      project.managerId ||
        project.manager?.id ||
        '',
    )

   setMemberIds(
    (project.members ?? project.memebers)?.map((m) => m.userId) || [],
  )

    setStartDate(
      project.startDate
        ? project.startDate.substring(0, 10)
        : '',
    )

    setEndDate(
      project.endDate
        ? project.endDate.substring(0, 10)
        : '',
    )

    // Backend trả number -> UI chuyển thành string
    setPriority(
      project.priority
        ? priorityLabelMap[project.priority]
        : 'Medium',
    )

    setErrors({})
  }, [project])

  const validate = (
    isCreate: boolean,
  ) => {
    const nextErrors: Record<string, string> = {}

    if (isCreate && !code.trim()) {
      nextErrors.code =
        'Mã dự án không được để trống.'
    }

    if (!name.trim()) {
      nextErrors.name =
        'Tên dự án không được để trống.'
    }

    if (isCreate && !departmentId) {
      nextErrors.departmentId =
        'Vui lòng chọn phòng ban.'
    }

    if (isCreate && !managerId) {
      nextErrors.managerId =
        'Vui lòng chọn quản lý dự án.'
    }

    if (!startDate) {
      nextErrors.startDate =
        'Vui lòng chọn ngày bắt đầu dự án.'
    }

    if (
      startDate &&
      endDate &&
      endDate < startDate
    ) {
      nextErrors.endDate =
        'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.'
    }

    setErrors(nextErrors)

    return Object.keys(nextErrors).length === 0
  }

  // =========================
  // CREATE PROJECT
  // =========================
  // UI string -> API number
  const buildCreateRequest =
    (): CreateProjectRequest => {
      const request: CreateProjectRequest = {
        code: code.trim(),

        name: name.trim(),

        description:
          description.trim() || undefined,

        departmentId,

        managerId,

        // Thành viên được chọn trong phòng ban
        memberIds,

        startDate:
          startDate || getTodayIso(),

        endDate:
          endDate || null,

        priority: priorityMap[priority],
      }

      return request
    }

  // =========================
  // UPDATE PROJECT
  // =========================
  // UI string -> API number
  const buildUpdateRequest =
    (): UpdateProjectRequest => ({
      name: name.trim(),

      description:
        description.trim() || undefined,

      startDate:
        startDate || null,

      endDate:
        endDate || null,

      priority: priorityMap[priority],
    })

  return {
    code,
    setCode,
    codeTouched,
    setCodeTouched,

    name,
    setName,

    description,
    setDescription,

    // Project members
    memberIds,
    setMemberIds,

    departmentId,
    setDepartmentId,

    managerId,
    setManagerId,

    startDate,
    setStartDate,

    endDate,
    setEndDate,

    priority,
    setPriority,

    errors,

    validate,

    buildCreateRequest,
    buildUpdateRequest,
  }
}
