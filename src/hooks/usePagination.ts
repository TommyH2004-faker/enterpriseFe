import { useCallback, useEffect, useMemo, useState } from 'react'

export interface PagedResult<T> {
  items: T[]
  pageNumber: number
  pageSize: number
  totalCount: number
  totalPages: number
  hasPreviousPage?: boolean
  hasNextPage?: boolean
}

export interface UseClientPaginationResult<T> {
  pagedItems: T[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
  setPage: (nextPage: number) => void
  setPageSize: (nextPageSize: number) => void
}

export function useClientPagination<T>(
  items: T[],
  initialPageSize: number = 10,
): UseClientPaginationResult<T> {
  const [page, setPageState] = useState<number>(1)
  const [pageSize, setPageSizeState] = useState<number>(Math.max(1, initialPageSize))

  const totalCount = items.length
  const totalPages = Math.max(1, Math.ceil(totalCount / Math.max(1, pageSize)))
  const safePage = Math.min(Math.max(1, page), totalPages)

  useEffect(() => {
    if (page !== safePage) {
      setPageState(safePage)
    }
  }, [page, safePage])

  const pagedItems = useMemo(() => {
    const startIndex = (safePage - 1) * pageSize
    return items.slice(startIndex, startIndex + pageSize)
  }, [items, safePage, pageSize])

  const setPage = useCallback(
    (nextPage: number) => {
      setPageState(Math.min(Math.max(1, nextPage), totalPages))
    },
    [totalPages],
  )

  const setPageSize = useCallback((nextPageSize: number) => {
    const normalized = Math.max(1, nextPageSize)
    setPageSizeState(normalized)
    setPageState(1)
  }, [])

  return {
    pagedItems,
    page: safePage,
    pageSize,
    totalCount,
    totalPages,
    setPage,
    setPageSize,
  }
}

export interface UseServerPaginationResult {
  page: number
  pageSize: number
  setPage: (nextPage: number) => void
  setPageSize: (nextPageSize: number) => void
  resetPage: () => void
}

export function useServerPagination(
  initialPage: number = 1,
  initialPageSize: number = 10,
): UseServerPaginationResult {
  const [page, setPageState] = useState<number>(Math.max(1, initialPage))
  const [pageSize, setPageSizeState] = useState<number>(Math.max(1, initialPageSize))

  const setPage = useCallback((nextPage: number) => {
    setPageState(Math.max(1, nextPage))
  }, [])

  const setPageSize = useCallback((nextPageSize: number) => {
    setPageSizeState(Math.max(1, nextPageSize))
    setPageState(1)
  }, [])

  const resetPage = useCallback(() => {
    setPageState(1)
  }, [])

  return {
    page,
    pageSize,
    setPage,
    setPageSize,
    resetPage,
  }
}
