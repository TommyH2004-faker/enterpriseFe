import React, { useEffect, useMemo, useRef, useState } from 'react'
import { CBadge, CButton, CFormInput } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilFolder, cilSearch, cilUser } from '@coreui/icons'
import { EmployeeResponse } from 'src/types/Employee'
import { ProjectSummary } from 'src/types/ProjectType/project'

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
      <CButton
        color={selectedProjectId ? 'primary' : 'light'}
        variant={selectedProjectId ? 'outline' : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className="d-inline-flex align-items-center gap-2 border fw-medium"
        style={{ minHeight: '40px', maxWidth: '250px' }}
      >
        <CIcon icon={cilFolder} className="flex-shrink-0" />
        <span className="text-truncate">{selectedLabel}</span>
      </CButton>

      {open && (
        <div
          className="position-absolute start-0 bg-white border rounded-3 shadow-lg p-2 mt-1"
          style={{
            zIndex: 1060,
            width: '310px',
            maxWidth: 'calc(100vw - 32px)',
            maxHeight: '350px',
            overflowY: 'auto',
          }}
        >
          <div className="position-relative mb-2">
            <CFormInput
              placeholder="Tìm nhanh dự án theo tên hoặc mã..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
              style={{ minHeight: '38px', paddingLeft: '32px' }}
            />
            <CIcon
              icon={cilSearch}
              size="sm"
              className="text-secondary position-absolute"
              style={{ left: '10px', top: '12px' }}
            />
          </div>

          <button
            type="button"
            className={`btn w-100 text-start mb-1 ${
              !selectedProjectId ? 'btn-primary text-white fw-semibold' : 'btn-light text-dark'
            }`}
            style={{ minHeight: '38px', fontSize: '13.5px' }}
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
                  className={`btn w-100 text-start mb-1 d-flex justify-content-between align-items-center ${
                    active ? 'btn-primary text-white fw-semibold' : 'btn-light text-dark'
                  }`}
                  style={{ minHeight: '38px', fontSize: '13.5px' }}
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

  return (
    <div className="position-relative" ref={wrapperRef}>
      <CButton
        color={selectedAssigneeId || unassignedOnly ? 'primary' : 'light'}
        variant={selectedAssigneeId || unassignedOnly ? 'outline' : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className="d-inline-flex align-items-center gap-2 border fw-medium"
        style={{ minHeight: '40px', maxWidth: '240px' }}
      >
        <CIcon icon={cilUser} className="flex-shrink-0" />
        <span className="text-truncate">{selectedLabel}</span>
      </CButton>

      {open && (
        <div
          className="position-absolute start-0 bg-white border rounded-3 shadow-lg p-2 mt-1"
          style={{
            zIndex: 1060,
            width: '310px',
            maxWidth: 'calc(100vw - 32px)',
            maxHeight: '350px',
            overflowY: 'auto',
          }}
        >
          <div className="position-relative mb-2">
            <CFormInput
              placeholder="Tìm tên, mã NV hoặc email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
              style={{ minHeight: '38px', paddingLeft: '32px' }}
            />
            <CIcon
              icon={cilSearch}
              size="sm"
              className="text-secondary position-absolute"
              style={{ left: '10px', top: '12px' }}
            />
          </div>

          <button
            type="button"
            className={`btn w-100 text-start mb-1 ${
              !selectedAssigneeId && !unassignedOnly
                ? 'btn-primary text-white fw-semibold'
                : 'btn-light text-dark'
            }`}
            style={{ minHeight: '38px', fontSize: '13.5px' }}
            onClick={() => {
              onChangeMemberFilter('', false)
              setOpen(false)
            }}
          >
            Tất cả thành viên
          </button>

          <button
            type="button"
            className={`btn w-100 text-start mb-1 ${
              unassignedOnly ? 'btn-warning text-dark fw-bold' : 'btn-light text-dark'
            }`}
            style={{ minHeight: '38px', fontSize: '13.5px' }}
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
                className={`btn w-100 text-start mb-1 ${
                  active ? 'btn-primary text-white' : 'btn-light text-dark'
                }`}
                style={{ minHeight: '42px', fontSize: '13.5px' }}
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
