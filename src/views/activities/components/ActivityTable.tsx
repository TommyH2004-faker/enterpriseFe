import { CBadge, CTable, CTableBody, CTableDataCell, CTableHead, CTableHeaderCell, CTableRow } from '@coreui/react'
import { ActivityLogListItem } from 'src/types/activityLog'

import ActorCell from '../common/ActorCell'
import TableState from '../common/TableState'
import ActivityTypeCell from './ActivityTypeCell'
import { formatDateTime, shortId } from '../utils/logHelpers'

interface Props {
  items: ActivityLogListItem[]
  loading: boolean
  highlightSince?: string | null
  currentUserId?: string
}

const HEADS = ['Thời gian', 'Nhân viên', 'Loại hoạt động', 'Nội dung', 'Mã đối tượng']

function isNewActivity(
  item: ActivityLogListItem,
  highlightSince?: string | null,
  currentUserId?: string,
): boolean {
  if (!highlightSince) return false
  if (currentUserId && item.actorUserId && item.actorUserId.toLowerCase() === currentUserId.toLowerCase()) {
    return false
  }
  const sinceMs = Date.parse(highlightSince)
  const itemMs = Date.parse(item.createdAt)
  return Number.isFinite(sinceMs) && Number.isFinite(itemMs) && itemMs > sinceMs
}

export default function ActivityTable({ items, loading, highlightSince, currentUserId }: Props) {
  return (
    <CTable align="middle" hover responsive className="mb-0 border">
      <CTableHead color="light text-nowrap">
        <CTableRow>
          {HEADS.map((h) => (
            <CTableHeaderCell key={h}>{h}</CTableHeaderCell>
          ))}
        </CTableRow>
      </CTableHead>
      <CTableBody>
        {!loading &&
          items.map((r) => {
            const isNew = isNewActivity(r, highlightSince, currentUserId)
            return (
              <CTableRow key={r.id} className={isNew ? 'table-danger bg-opacity-10' : undefined}>
                <CTableDataCell className="text-nowrap">{formatDateTime(r.createdAt, false)}</CTableDataCell>
                <CTableDataCell className="text-nowrap">
                  <ActorCell name={r.employeeName} code={r.employeeCode} avatarUrl={r.avatarUrl} />
                </CTableDataCell>
                <CTableDataCell className="text-nowrap">
                  <ActivityTypeCell type={r.activityType} />
                </CTableDataCell>

                {/* Thêm max-width và text-truncate để nội dung không đẩy bảng phình to */}
                <CTableDataCell style={{ maxWidth: '300px' }}>
                  <div className="d-flex align-items-center gap-2">
                    <span className="fw-semibold text-truncate" title={r.title}>
                      {r.title}
                    </span>
                    {isNew && (
                      <CBadge color="danger" shape="rounded-pill" size="sm">
                        Mới
                      </CBadge>
                    )}
                  </div>
                  <small className="text-body-secondary text-truncate d-block" title={r.description}>
                    {r.description}
                  </small>
                </CTableDataCell>

                <CTableDataCell className="text-nowrap">
                  <small className="text-body-secondary" title={r.entityId}>
                    {shortId(r.entityId)}
                  </small>
                </CTableDataCell>
              </CTableRow>
            )
          })}
        <TableState
          colSpan={HEADS.length}
          loading={loading}
          empty={items.length === 0}
          emptyText="Không có hoạt động nào khớp với bộ lọc."
        />
      </CTableBody>
    </CTable>
  )
}
