import { useCallback, useEffect, useMemo, useState } from 'react'
import axiosClient from 'src/api/axiosClient'
import {
  getModuleLabel,
  getModuleSortOrder,
  getPermissionMeta,
} from 'src/constants/rbacMetadata'
import type { Permission } from 'src/types/permission'

export interface EnrichedRolePermission extends Permission {
  vnLabel: string
  vnDescription: string
  vnModuleKey: string
  vnModuleLabel: string
}

interface UseRolePermissionReturn {
  permissions: EnrichedRolePermission[]
  allPermissionsCount: number
  selectedPermissionIds: Set<string>
  initialSelectedIds: Set<string>
  loading: boolean
  saving: boolean
  error: string | null

  search: string
  setSearch: (value: string) => void

  togglePermission: (permissionId: string) => void
  toggleModule: (moduleKey: string) => void

  isModuleFullySelected: (moduleKey: string) => boolean
  isModulePartiallySelected: (moduleKey: string) => boolean

  selectAll: () => void
  clearAll: () => void

  refresh: () => Promise<void>
  save: () => Promise<boolean>
}

export const useRolePermission = (
  roleId: string | null,
): UseRolePermissionReturn => {
  const [rawPermissions, setRawPermissions] = useState<Permission[]>([])
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<Set<string>>(new Set())
  const [initialSelectedIds, setInitialSelectedIds] = useState<Set<string>>(new Set())

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const fetchPermissions = useCallback(async () => {
    if (!roleId) {
      setRawPermissions([])
      setSelectedPermissionIds(new Set())
      setInitialSelectedIds(new Set())
      return
    }

    try {
      setLoading(true)
      setError(null)

      const [allResponse, roleResponse] = await Promise.all([
        axiosClient.get('/api/v1/permissions', {
          params: {
            pageNumber: 1,
            pageSize: 200,
            sortBy: 'Module',
            sortDescending: false,
          },
        }),
        axiosClient.get(`/api/v1/roles/${roleId}/permissions`),
      ])

      const allData = allResponse.data?.data ?? allResponse.data
      const roleData = roleResponse.data?.data ?? roleResponse.data

      const allPermissions: Permission[] = allData?.items ?? []
      const rolePermissions: Permission[] = Array.isArray(roleData) ? roleData : []

      const initialSet = new Set(rolePermissions.map((p) => p.id))
      setRawPermissions(allPermissions)
      setSelectedPermissionIds(new Set(initialSet))
      setInitialSelectedIds(initialSet)
    } catch (err: any) {
      const message =
        err?.response?.data?.message ?? 'Không thể tải danh sách quyền.'
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [roleId])

  useEffect(() => {
    void fetchPermissions()
  }, [fetchPermissions])

  const enrichedPermissions = useMemo<EnrichedRolePermission[]>(() => {
    return rawPermissions
      .map((permission) => {
        const meta = getPermissionMeta(permission)
        return {
          ...permission,
          vnLabel: meta.label,
          vnDescription: meta.description,
          vnModuleKey: meta.module,
          vnModuleLabel: getModuleLabel(meta.module),
        }
      })
      .sort((a, b) => {
        const orderDiff =
          getModuleSortOrder(a.vnModuleKey) - getModuleSortOrder(b.vnModuleKey)
        if (orderDiff !== 0) return orderDiff
        return a.vnLabel.localeCompare(b.vnLabel, 'vi')
      })
  }, [rawPermissions])

  const filteredPermissions = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    if (!keyword) return enrichedPermissions

    return enrichedPermissions.filter((permission) => {
      return (
        permission.vnLabel.toLowerCase().includes(keyword) ||
        permission.vnDescription.toLowerCase().includes(keyword) ||
        permission.vnModuleLabel.toLowerCase().includes(keyword)
      )
    })
  }, [enrichedPermissions, search])

  const togglePermission = useCallback((permissionId: string) => {
    setSelectedPermissionIds((current) => {
      const next = new Set(current)
      if (next.has(permissionId)) {
        next.delete(permissionId)
      } else {
        next.add(permissionId)
      }
      return next
    })
  }, [])

  const getModulePermissions = useCallback(
    (moduleKey: string) => {
      return enrichedPermissions.filter((p) => p.vnModuleKey === moduleKey)
    },
    [enrichedPermissions],
  )

  const isModuleFullySelected = useCallback(
    (moduleKey: string) => {
      const modulePermissions = getModulePermissions(moduleKey)
      if (modulePermissions.length === 0) return false
      return modulePermissions.every((p) => selectedPermissionIds.has(p.id))
    },
    [getModulePermissions, selectedPermissionIds],
  )

  const isModulePartiallySelected = useCallback(
    (moduleKey: string) => {
      const modulePermissions = getModulePermissions(moduleKey)
      const count = modulePermissions.filter((p) =>
        selectedPermissionIds.has(p.id),
      ).length
      return count > 0 && count < modulePermissions.length
    },
    [getModulePermissions, selectedPermissionIds],
  )

  const toggleModule = useCallback(
    (moduleKey: string) => {
      const modulePermissions = getModulePermissions(moduleKey)
      setSelectedPermissionIds((current) => {
        const next = new Set(current)
        const allSelected = modulePermissions.every((p) => next.has(p.id))
        if (allSelected) {
          modulePermissions.forEach((p) => next.delete(p.id))
        } else {
          modulePermissions.forEach((p) => next.add(p.id))
        }
        return next
      })
    },
    [getModulePermissions],
  )

  const selectAll = useCallback(() => {
    setSelectedPermissionIds(new Set(enrichedPermissions.map((p) => p.id)))
  }, [enrichedPermissions])

  const clearAll = useCallback(() => {
    setSelectedPermissionIds(new Set())
  }, [])

  const save = useCallback(async () => {
    if (!roleId) return false

    try {
      setSaving(true)
      setError(null)

      await axiosClient.put(`/api/v1/roles/${roleId}/permissions`, {
        permissionIds: Array.from(selectedPermissionIds),
      })

      setInitialSelectedIds(new Set(selectedPermissionIds))
      return true
    } catch (err: any) {
      const message =
        err?.response?.data?.message ?? 'Không thể lưu thiết lập quyền.'
      setError(message)
      return false
    } finally {
      setSaving(false)
    }
  }, [roleId, selectedPermissionIds])

  return {
    permissions: filteredPermissions,
    allPermissionsCount: enrichedPermissions.length,
    selectedPermissionIds,
    initialSelectedIds,
    loading,
    saving,
    error,

    search,
    setSearch,

    togglePermission,
    toggleModule,

    isModuleFullySelected,
    isModulePartiallySelected,

    selectAll,
    clearAll,

    refresh: fetchPermissions,
    save,
  }
}
