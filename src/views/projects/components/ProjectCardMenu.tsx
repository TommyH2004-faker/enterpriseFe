// src/views/projects/components/ProjectCardMenu.tsx

import React from 'react'
import {
  CDropdown,
  CDropdownItem,
  CDropdownMenu,
  CDropdownToggle,
} from '@coreui/react'
import { ProjectSummary } from 'src/types/ProjectType/project'

interface Props {
  project: ProjectSummary
  canUpdate?: boolean
  canDelete?: boolean
  onView: () => void
  onEdit?: () => void
  onStatus: () => void
  onSettings?: () => void
  onDelete?: () => void
}

const ProjectCardMenu: React.FC<Props> = ({
  project,
  canUpdate = true,
  canDelete = false,
  onView,
  onStatus,
  onSettings,
  onDelete,
}) => {
  const allowedSet = new Set(
    (project.allowedActions ?? []).map((a) => String(a).trim().toLowerCase()),
  )
  const showSettings =
    Boolean(onSettings) &&
    (allowedSet.has('edit') ||
      allowedSet.has('update') ||
      allowedSet.has('updateproject') ||
      allowedSet.has('settings') ||
      allowedSet.has('delete'))
  const showDelete = Boolean(onDelete) && (canDelete || allowedSet.has('delete'))

  return (
    <CDropdown>
      <CDropdownToggle color="light" size="sm">
        ⋮
      </CDropdownToggle>

      <CDropdownMenu>
        <CDropdownItem onClick={onView}>Xem chi tiết</CDropdownItem>

        {canUpdate && (
          <CDropdownItem onClick={onStatus}>Đổi trạng thái</CDropdownItem>
        )}

        {showSettings && onSettings && (
          <CDropdownItem onClick={onSettings}>Cài đặt dự án</CDropdownItem>
        )}

        {showDelete && onDelete && (
          <CDropdownItem className="text-danger" onClick={onDelete}>
            Xóa dự án
          </CDropdownItem>
        )}
      </CDropdownMenu>
    </CDropdown>
  )
}

export default ProjectCardMenu
