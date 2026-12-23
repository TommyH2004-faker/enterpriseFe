import React, { useEffect, useMemo, useRef, useState } from 'react'
import { CBadge, CFormInput } from '@coreui/react'
import { ChevronDown, Flag, FolderKanban, Search, Users } from 'lucide-react'
import { CalendarTaskPriority } from 'src/types/calendar'
import { EmployeeResponse } from 'src/types/Employee'
import { ProjectSummary } from 'src/types/ProjectType/project'

const triggerButtonStyle = (active: boolean): React.CSSProperties => ({
  height: '34px',
  maxWidth: '230px',
  fontSize: '12.5px',
  fontWeight: active ? 600 : 500,
  backgroundColor: active ? '#eff6ff' : '#ffffff',
  color: active ? '#1d4ed8' : '#334155',
  border: active ? '1px solid #93c5fd' : '1px solid #e2e8f0',
  borderRadius: '8px',
  padding: '0 10px',
  cursor: 'pointer',
  transition: 'background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease',
})

interface CalendarProjectDropdownProps {
  projects: ProjectSummary[]
  selectedProjectId: string
  onChangeProjectId: (projectId: string) => void
}

export const CalendarProjectDropdown: React.FC<CalendarProjectDropdownProps> = ({
  projects,
  selectedProjectId,
  onChangeProjectId,
}) => {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return projects
    return projects.filter(
      (p) => p.name.toLowerCase().includes(q) || (p.code && p.code.toLowerCase().includes(q)),
    )
  }, [projects, search])

  const selectedLabel = useMemo(() => {
    if (!selectedProjectId) return 'Tất cả dự án'
    return projects.find((p) => p.id === selectedProjectId)?.name ?? 'Dự án đã chọn'
  }, [projects, selectedProjectId])

  return (
    <div className="position-relative" ref={wrapperRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="d-inline-flex align-items-center gap-1.5"
        style={triggerButtonStyle(Boolean(selectedProjectId))}
      >
        <FolderKanban size={14} className="flex-shrink-0 me-1" />
        <span className="text-truncate">{selectedLabel}</span>
        <ChevronDown size={13} className="flex-shrink-0 ms-1 opacity-75" />
      </button>

      {open && (
        <div
          className="position-absolute start-0 bg-white border rounded-3 shadow-lg p-2 mt-1"
          style={{
            zIndex: 1065,
            width: '300px',
            maxWidth: 'calc(100vw - 32px)',
            maxHeight: '340px',
            overflowY: 'auto',
          }}
        >
          <div className="position-relative mb-2">
            <Search
              size={14}
              className="text-secondary position-absolute"
              style={{ left: '10px', top: '11px', pointerEvents: 'none' }}
            />
            <CFormInput
              placeholder="Tìm nhanh dự án..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
              style={{ minHeight: '34px', fontSize: '13px', paddingLeft: '30px' }}
            />
          </div>

          <button
            type="button"
            className={`w-100 text-start rounded-2 border-0 px-2.5 py-1.5 mb-1 ${
              !selectedProjectId ? 'bg-primary text-white fw-semibold' : 'bg-transparent text-dark'
            }`}
            style={{ minHeight: '34px', fontSize: '13px', padding: '6px 10px' }}
            onClick={() => {
              onChangeProjectId('')
              setOpen(false)
            }}
          >
            Tất cả dự án ({projects.length})
          </button>

          {filtered.length === 0 ? (
            <div className="small text-secondary text-center py-3">
              Không tìm thấy dự án phù hợp.
            </div>
          ) : (
            filtered.map((proj) => {
              const active = proj.id === selectedProjectId
              return (
                <button
                  type="button"
                  key={proj.id}
                  className={`w-100 text-start rounded-2 border-0 mb-1 d-flex justify-content-between align-items-center ${
                    active ? 'bg-primary text-white fw-semibold' : 'bg-light bg-opacity-50 text-dark'
                  }`}
                  style={{ minHeight: '34px', fontSize: '13px', padding: '6px 10px' }}
                  onClick={() => {
                    onChangeProjectId(proj.id)
                    setOpen(false)
                  }}
                >
                  <span className="text-truncate me-2">{proj.name}</span>
                  {proj.code && (
                    <CBadge
                      color={active ? 'light' : 'secondary'}
                      className={active ? 'text-dark flex-shrink-0' : 'flex-shrink-0'}
                    >
                      {proj.code}
                    </CBadge>
                  )}
                </button>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}

interface CalendarMemberDropdownProps {
  employees: EmployeeResponse[]
  selectedAssigneeId: string
  unassignedOnly: boolean
  onChangeMemberFilter: (assigneeId: string, unassignedOnly: boolean) => void
}

export const CalendarMemberDropdown: React.FC<CalendarMemberDropdownProps> = ({
  employees,
  selectedAssigneeId,
  unassignedOnly,
  onChangeMemberFilter,
}) => {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return employees
    return employees.filter(
      (e) =>
        e.fullName.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.employeeCode.toLowerCase().includes(q),
    )
  }, [employees, search])

  const selectedLabel = useMemo(() => {
    if (unassignedOnly) return 'Chưa có người nhận'
    if (!selectedAssigneeId) return 'Tất cả thành viên'
    return (
      employees.find((e) => e.id === selectedAssigneeId || e.userId === selectedAssigneeId)
        ?.fullName ?? 'Thành viên đã chọn'
    )
  }, [employees, selectedAssigneeId, unassignedOnly])

  const isActive = Boolean(selectedAssigneeId || unassignedOnly)

  return (
    <div className="position-relative" ref={wrapperRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="d-inline-flex align-items-center"
        style={triggerButtonStyle(isActive)}
      >
        <Users size={14} className="flex-shrink-0 me-1" />
        <span className="text-truncate">{selectedLabel}</span>
        <ChevronDown size={13} className="flex-shrink-0 ms-1 opacity-75" />
      </button>

      {open && (
        <div
          className="position-absolute start-0 bg-white border rounded-3 shadow-lg p-2 mt-1"
          style={{
            zIndex: 1065,
            width: '300px',
            maxWidth: 'calc(100vw - 32px)',
            maxHeight: '340px',
            overflowY: 'auto',
          }}
        >
          <div className="position-relative mb-2">
            <Search
              size={14}
              className="text-secondary position-absolute"
              style={{ left: '10px', top: '11px', pointerEvents: 'none' }}
            />
            <CFormInput
              placeholder="Tìm tên, mã NV hoặc email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
              style={{ minHeight: '34px', fontSize: '13px', paddingLeft: '30px' }}
            />
          </div>

          <button
            type="button"
            className={`w-100 text-start rounded-2 border-0 mb-1 ${
              !selectedAssigneeId && !unassignedOnly
                ? 'bg-primary text-white fw-semibold'
                : 'bg-light bg-opacity-50 text-dark'
            }`}
            style={{ minHeight: '34px', fontSize: '13px', padding: '6px 10px' }}
            onClick={() => {
              onChangeMemberFilter('', false)
              setOpen(false)
            }}
          >
            Tất cả thành viên
          </button>

          <button
            type="button"
            className={`w-100 text-start rounded-2 border-0 mb-1 ${
              unassignedOnly
                ? 'bg-warning bg-opacity-25 text-dark fw-semibold'
                : 'bg-light bg-opacity-50 text-dark'
            }`}
            style={{ minHeight: '34px', fontSize: '13px', padding: '6px 10px' }}
            onClick={() => {
              onChangeMemberFilter('', true)
              setOpen(false)
            }}
          >
            Chưa có người nhận
          </button>

          {filtered.map((emp) => {
            const active = emp.id === selectedAssigneeId
            return (
              <button
                type="button"
                key={emp.id}
                className={`w-100 text-start rounded-2 border-0 mb-1 ${
                  active ? 'bg-primary text-white' : 'bg-light bg-opacity-50 text-dark'
                }`}
                style={{ minHeight: '40px', fontSize: '13px', padding: '6px 10px' }}
                onClick={() => {
                  onChangeMemberFilter(emp.id, false)
                  setOpen(false)
                }}
              >
                <div className="fw-semibold text-truncate">{emp.fullName}</div>
                <div
                  className={
                    active ? 'text-white-50 text-truncate' : 'text-secondary text-truncate'
                  }
                  style={{ fontSize: '11.5px' }}
                >
                  {emp.employeeCode} • {emp.departmentName || emp.email}
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

interface CalendarPriorityDropdownProps {
  selectedPriority: CalendarTaskPriority | ''
  onChangePriority: (priority: CalendarTaskPriority | '') => void
}

const PRIORITY_OPTIONS: Array<{
  value: CalendarTaskPriority | ''
  label: string
  dotColor?: string
}> = [
  { value: '', label: 'Mọi ưu tiên' },
  { value: 'High', label: 'Ưu tiên cao', dotColor: '#dc3545' },
  { value: 'Medium', label: 'Trung bình', dotColor: '#f59f00' },
  { value: 'Low', label: 'Ưu tiên thấp', dotColor: '#94a3b8' },
]

export const CalendarPriorityDropdown: React.FC<CalendarPriorityDropdownProps> = ({
  selectedPriority,
  onChangePriority,
}) => {
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const currentOpt =
    PRIORITY_OPTIONS.find((o) => o.value === selectedPriority) ?? PRIORITY_OPTIONS[0]

  return (
    <div className="position-relative" ref={wrapperRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="d-inline-flex align-items-center"
        style={triggerButtonStyle(Boolean(selectedPriority))}
      >
        {currentOpt.dotColor ? (
          <span
            className="rounded-circle flex-shrink-0 me-1"
            style={{
              width: '8px',
              height: '8px',
              backgroundColor: currentOpt.dotColor,
              display: 'inline-block',
            }}
          />
        ) : (
          <Flag size={13} className="flex-shrink-0 me-1" />
        )}
        <span className="text-nowrap">{currentOpt.label}</span>
        <ChevronDown size={13} className="flex-shrink-0 ms-1 opacity-75" />
      </button>

      {open && (
        <div
          className="position-absolute start-0 bg-white border rounded-3 shadow-lg p-1.5 mt-1"
          style={{
            zIndex: 1065,
            minWidth: '165px',
            padding: '6px',
          }}
        >
          {PRIORITY_OPTIONS.map((opt) => {
            const active = opt.value === selectedPriority
            return (
              <button
                key={opt.value || 'all'}
                type="button"
                onClick={() => {
                  onChangePriority(opt.value)
                  setOpen(false)
                }}
                className={`w-100 text-start rounded-2 border-0 d-flex align-items-center gap-2 mb-0.5 ${
                  active ? 'bg-primary bg-opacity-10 text-primary fw-semibold' : 'bg-transparent text-dark'
                }`}
                style={{ minHeight: '32px', fontSize: '12.5px', padding: '4px 10px' }}
              >
                {opt.dotColor ? (
                  <span
                    className="rounded-circle flex-shrink-0"
                    style={{
                      width: '8px',
                      height: '8px',
                      backgroundColor: opt.dotColor,
                      display: 'inline-block',
                    }}
                  />
                ) : (
                  <span style={{ width: '8px' }} />
                )}
                <span>{opt.label}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
