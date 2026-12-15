import React, { useMemo } from 'react'
import { CFormSelect } from '@coreui/react'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'

export interface AppPaginationProps {
  page: number
  pageSize: number
  totalCount: number
  totalPages?: number
  unitLabel?: string
  pageSizeOptions?: number[]
  onPageChange: (page: number) => void
  onPageSizeChange?: (pageSize: number) => void
  loading?: boolean
  compact?: boolean
  hideWhenEmpty?: boolean
  className?: string
}

type PageToken = number | 'ellipsis-start' | 'ellipsis-end'

function buildPageTokens(currentPage: number, totalPages: number): PageToken[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1)
  }

  const tokens: PageToken[] = [1]
  const windowStart = Math.max(2, currentPage - 1)
  const windowEnd = Math.min(totalPages - 1, currentPage + 1)

  if (windowStart > 2) {
    tokens.push('ellipsis-start')
  }

  for (let p = windowStart; p <= windowEnd; p += 1) {
    tokens.push(p)
  }

  if (windowEnd < totalPages - 1) {
    tokens.push('ellipsis-end')
  }

  tokens.push(totalPages)
  return tokens
}

export const AppPagination: React.FC<AppPaginationProps> = ({
  page,
  pageSize,
  totalCount,
  totalPages: totalPagesProp,
  unitLabel = 'bản ghi',
  pageSizeOptions = [10, 20, 50, 100],
  onPageChange,
  onPageSizeChange,
  loading = false,
  compact = false,
  hideWhenEmpty = true,
  className = '',
}) => {
  const safePageSize = Math.max(1, pageSize)
  const computedTotalPages = useMemo(() => {
    if (typeof totalPagesProp === 'number' && totalPagesProp > 0) {
      return Math.max(1, totalPagesProp)
    }
    return Math.max(1, Math.ceil(totalCount / safePageSize))
  }, [totalPagesProp, totalCount, safePageSize])

  const safePage = Math.min(Math.max(1, page), computedTotalPages)

  const pageTokens = useMemo(
    () => buildPageTokens(safePage, computedTotalPages),
    [safePage, computedTotalPages],
  )

  const effectiveSizeOptions = useMemo(() => {
    const merged = Array.from(new Set([...pageSizeOptions, safePageSize])).sort((a, b) => a - b)
    return merged
  }, [pageSizeOptions, safePageSize])

  if (hideWhenEmpty && totalCount <= 0) {
    return null
  }

  const fromIndex = totalCount === 0 ? 0 : (safePage - 1) * safePageSize + 1
  const toIndex = totalCount === 0 ? 0 : Math.min(safePage * safePageSize, totalCount)
  const btnHeight = compact ? 32 : 36
  const iconSize = compact ? 15 : 16

  return (
    <div
      className={`d-flex flex-wrap justify-content-between align-items-center gap-2 ${
        compact ? 'px-3 py-2' : 'px-3 px-md-4 py-3'
      } border-top bg-white ${className}`}
    >
      <div className="d-flex flex-wrap align-items-center gap-2 text-secondary small">
        <span>
          Hiển thị <strong className="text-dark">{fromIndex.toLocaleString('vi-VN')}</strong>–
          <strong className="text-dark">{toIndex.toLocaleString('vi-VN')}</strong> trong tổng số{' '}
          <strong className="text-dark">{totalCount.toLocaleString('vi-VN')}</strong> {unitLabel}
        </span>

        {onPageSizeChange && (
          <div className="d-inline-flex align-items-center gap-1 ms-sm-2">
            <span className="text-secondary">/ trang:</span>
            <CFormSelect
              size="sm"
              aria-label="Số dòng mỗi trang"
              value={safePageSize}
              disabled={loading}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="fw-semibold text-dark border-secondary-subtle"
              style={{ width: 'auto', minWidth: '72px', minHeight: `${btnHeight}px` }}
            >
              {effectiveSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </CFormSelect>
          </div>
        )}
      </div>

      <nav aria-label="Điều hướng phân trang" className="d-flex align-items-center gap-1 flex-wrap">
        <button
          type="button"
          className="btn btn-sm btn-light border d-none d-sm-inline-flex align-items-center justify-content-center px-2"
          style={{ minWidth: `${btnHeight}px`, minHeight: `${btnHeight}px` }}
          disabled={loading || safePage <= 1}
          onClick={() => onPageChange(1)}
          title="Trang đầu"
          aria-label="Trang đầu"
        >
          <ChevronsLeft size={iconSize} />
        </button>

        <button
          type="button"
          className="btn btn-sm btn-light border d-inline-flex align-items-center justify-content-center px-2"
          style={{ minWidth: `${btnHeight}px`, minHeight: `${btnHeight}px` }}
          disabled={loading || safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          title="Trang trước"
          aria-label="Trang trước"
        >
          <ChevronLeft size={iconSize} />
        </button>

        {pageTokens.map((token) => {
          if (typeof token !== 'number') {
            return (
              <span
                key={token}
                className="px-1 px-sm-2 text-secondary small user-select-none"
                aria-hidden="true"
              >
                …
              </span>
            )
          }

          const isActive = token === safePage
          return (
            <button
              key={token}
              type="button"
              disabled={loading}
              onClick={() => {
                if (!isActive) onPageChange(token)
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`btn btn-sm fw-semibold d-inline-flex align-items-center justify-content-center px-2 ${
                isActive ? 'btn-primary text-white shadow-xs' : 'btn-light border text-dark'
              }`}
              style={{
                minWidth: `${btnHeight}px`,
                minHeight: `${btnHeight}px`,
                fontSize: compact ? '12.5px' : '13px',
              }}
            >
              {token}
            </button>
          )
        })}

        <button
          type="button"
          className="btn btn-sm btn-light border d-inline-flex align-items-center justify-content-center px-2"
          style={{ minWidth: `${btnHeight}px`, minHeight: `${btnHeight}px` }}
          disabled={loading || safePage >= computedTotalPages}
          onClick={() => onPageChange(safePage + 1)}
          title="Trang sau"
          aria-label="Trang sau"
        >
          <ChevronRight size={iconSize} />
        </button>

        <button
          type="button"
          className="btn btn-sm btn-light border d-none d-sm-inline-flex align-items-center justify-content-center px-2"
          style={{ minWidth: `${btnHeight}px`, minHeight: `${btnHeight}px` }}
          disabled={loading || safePage >= computedTotalPages}
          onClick={() => onPageChange(computedTotalPages)}
          title="Trang cuối"
          aria-label="Trang cuối"
        >
          <ChevronsRight size={iconSize} />
        </button>
      </nav>
    </div>
  )
}

export default AppPagination
