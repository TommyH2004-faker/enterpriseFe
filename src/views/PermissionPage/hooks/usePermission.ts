import { useCallback, useEffect, useMemo, useState } from 'react'
import axiosClient from 'src/api/axiosClient'
import {
  getModuleMeta,
  getModuleSortOrder,
  getPermissionMeta,
} from 'src/constants/rbacMetadata'
import { Permission } from 'src/types/permission'

export interface EnrichedPermission extends Permission {
  vnLabel: string
  vnDescription: string
  vnModuleKey: string
  vnModuleLabel: string
}

export interface PermissionModuleGroup {
  key: string
  label: string
  description: string
  order: number
  permissions: EnrichedPermission[]
}

export const usePermission = () => {
  const [allPermissions, setAllPermissions] = useState<Permission[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [moduleFilter, setModuleFilter] = useState<string>('ALL')

  const fetchPermissions = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await axiosClient.get('/api/v1/permissions', {
        params: {
          pageNumber: 1,
          pageSize: 200,
          sortBy: 'Module',
          sortDescending: false,
        },
      })

      const data = response.data?.data ?? response.data
      const items: Permission[] = data?.items ?? []
      setAllPermissions(items)
    } catch (err: any) {
      setError(
        err?.response?.data?.message ??
          'Không thể tải danh mục quyền hệ thống.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchPermissions()
  }, [fetchPermissions])

  const enrichedPermissions = useMemo<EnrichedPermission[]>(() => {
    return allPermissions
      .map((permission) => {
        const meta = getPermissionMeta(permission)
        return {
          ...permission,
          vnLabel: meta.label,
          vnDescription: meta.description,
          vnModuleKey: meta.module,
          vnModuleLabel: meta.moduleLabel,
        }
      })
      .sort((a, b) => {
        const orderDiff =
          getModuleSortOrder(a.vnModuleKey) - getModuleSortOrder(b.vnModuleKey)
        if (orderDiff !== 0) return orderDiff
        return a.vnLabel.localeCompare(b.vnLabel, 'vi')
      })
  }, [allPermissions])

  const moduleOptions = useMemo(() => {
    const map = new Map<string, { key: string; label: string; count: number }>()
    for (const item of enrichedPermissions) {
      const existing = map.get(item.vnModuleKey)
      if (existing) {
        existing.count += 1
      } else {
        const meta = getModuleMeta(item.vnModuleKey)
        map.set(item.vnModuleKey, {
          key: item.vnModuleKey,
          label: meta.label,
          count: 1,
        })
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => getModuleSortOrder(a.key) - getModuleSortOrder(b.key),
    )
  }, [enrichedPermissions])

  const filteredPermissions = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    return enrichedPermissions.filter((item) => {
      if (moduleFilter !== 'ALL' && item.vnModuleKey !== moduleFilter) {
        return false
      }

      if (!keyword) return true

      return (
        item.vnLabel.toLowerCase().includes(keyword) ||
        item.vnDescription.toLowerCase().includes(keyword) ||
        item.vnModuleLabel.toLowerCase().includes(keyword)
      )
    })
  }, [enrichedPermissions, moduleFilter, search])

  const groupedModules = useMemo<PermissionModuleGroup[]>(() => {
    const map = new Map<string, PermissionModuleGroup>()

    for (const item of filteredPermissions) {
      const existing = map.get(item.vnModuleKey)
      if (existing) {
        existing.permissions.push(item)
      } else {
        const meta = getModuleMeta(item.vnModuleKey)
        map.set(item.vnModuleKey, {
          key: item.vnModuleKey,
          label: meta.label,
          description: meta.description,
          order: meta.order,
          permissions: [item],
        })
      }
    }

    return Array.from(map.values()).sort((a, b) => a.order - b.order)
  }, [filteredPermissions])

  return {
    groupedModules,
    totalCount: filteredPermissions.length,
    totalSystemPermissions: enrichedPermissions.length,
    totalSystemModules: moduleOptions.length,
    moduleOptions,
    loading,
    error,

    search,
    setSearch,
    moduleFilter,
    setModuleFilter,

    refreshPermissions: fetchPermissions,
  }
}
