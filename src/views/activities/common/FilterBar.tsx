import { ReactNode } from 'react'
import { CButton, CFormInput, CInputGroup, CInputGroupText } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilSearch } from '@coreui/icons'

interface CommonFilterValues {
  search: string
  fromDate: string
  toDate: string
}

interface Props {
  searchPlaceholder: string
  value: CommonFilterValues
  onChange: (patch: Partial<CommonFilterValues>) => void
  onApply: () => void
  onReset: () => void
  loading?: boolean
  children?: ReactNode
}

export default function FilterBar({
  searchPlaceholder,
  value,
  onChange,
  onApply,
  onReset,
  loading,
  children,
}: Props) {
  return (
    <div className="d-flex flex-wrap align-items-center gap-2 gap-md-3">
      {/* Search Input */}
      <CInputGroup
        className="flex-grow-1"
        style={{ minWidth: 'min(100%, 240px)', maxWidth: '400px' }}
      >
        <CInputGroupText><CIcon icon={cilSearch} /></CInputGroupText>
        <CFormInput
          value={value.search}
          placeholder={searchPlaceholder}
          onChange={(e) => onChange({ search: e.target.value })}
          onKeyDown={(e) => e.key === 'Enter' && onApply()}
        />
      </CInputGroup>

      {/* Date Range */}
      <div className="d-flex flex-wrap flex-sm-nowrap align-items-center gap-1 flex-grow-1 flex-sm-grow-0">
        <CFormInput
          type="date"
          value={value.fromDate}
          max={value.toDate || undefined}
          style={{ minWidth: '140px', flex: '1 1 140px' }}
          onChange={(e) => onChange({ fromDate: e.target.value })}
        />
        <span className="text-body-secondary px-1 d-none d-sm-inline">-</span>
        <CFormInput
          type="date"
          value={value.toDate}
          min={value.fromDate || undefined}
          style={{ minWidth: '140px', flex: '1 1 140px' }}
          onChange={(e) => onChange({ toDate: e.target.value })}
        />
      </div>

      {/* Selects from children */}
      <div className="d-flex flex-wrap gap-2 flex-grow-1">
        {children}
      </div>

      {/* Actions */}
      <div className="d-flex gap-2 ms-auto">
        <CButton color="light" variant="outline" onClick={onReset} disabled={loading}>
          Đặt lại
        </CButton>
        <CButton color="primary" onClick={onApply} disabled={loading} className="px-4">
          Lọc
        </CButton>
      </div>
    </div>
  )
}