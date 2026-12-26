import { useCallback, useRef, useState } from 'react'

export const useUserForm = (
  createUser: any,
  updateUserAccess: any,
  getUserPermissions: any,
  getAllRoles: any,
  getAllPermissions: any,
  getRolePermissions: (roleId: string) => Promise<any[]>,
) => {
  const [showModal, setShowModal] = useState(false)
  const [editingUser, setEditingUser] = useState<any>(null)

  const [roles, setRoles] = useState<any[]>([])
  const [permissions, setPermissions] = useState<any[]>([])

  const [formError, setFormError] = useState<string | null>(null)
  const [loadingAccess, setLoadingAccess] = useState(false)
  const [loadingRoleIds, setLoadingRoleIds] = useState<Record<string, boolean>>({})

  // Cache permission IDs per roleId to avoid redundant network requests
  const rolePermissionsCacheRef = useRef<Record<string, string[]>>({})

  const [form, setForm] = useState({
    username: '',
    email: '',
    fullName: '',
    status: 2,
    roleIds: [] as string[],
    rolePermissions: {} as Record<string, string[]>,
  })

  const openCreateModal = async () => {
    setEditingUser(null)
    setFormError(null)
    setLoadingAccess(true)
    setShowModal(true)

    try {
      const [allRoles, allPermissions] = await Promise.all([
        getAllRoles(),
        getAllPermissions(),
      ])

      setRoles(
        allRoles.map((role: any) => ({
          id: role.id,
          code: role.code,
          displayName: role.displayName,
          description: role.description,
          isSystem: role.isSystem,
        })),
      )

      setPermissions(
        allPermissions.map((permission: any) => ({
          id: permission.id,
          code: permission.code,
          module: permission.module,
          action: permission.action,
          displayName: permission.displayName,
          description: permission.description,
        })),
      )

      setForm({
        username: '',
        email: '',
        fullName: '',
        status: 2,
        roleIds: [],
        rolePermissions: {},
      })
    } catch {
      setFormError('Không thể tải danh sách vai trò và quyền.')
    } finally {
      setLoadingAccess(false)
    }
  }

  const openEditModal = async (user: any) => {
    setEditingUser(user)
    setForm({
      username: user.username ?? '',
      email: user.email ?? '',
      fullName: user.fullName ?? '',
      status: user.status ?? 'Active',
      roleIds: [],
      rolePermissions: {},
    })
    setFormError(null)
    setLoadingAccess(true)
    setShowModal(true)

    try {
      const [data, allRoles, allPermissions] = await Promise.all([
        getUserPermissions(user.id),
        getAllRoles(),
        getAllPermissions(),
      ])

      const mappedRoles = allRoles.map((role: any) => ({
        id: role.id,
        code: role.code,
        displayName: role.displayName,
        description: role.description,
        isSystem: role.isSystem,
      }))

      const mappedPermissions = allPermissions.map((permission: any) => ({
        id: permission.id,
        code: permission.code,
        module: permission.module,
        action: permission.action,
        displayName: permission.displayName,
        description: permission.description,
      }))

      const roleIds: string[] =
        data.roles?.map((role: any) => role.roleId) ?? []

      const rolePermissions: Record<string, string[]> = {}
      data.roles?.forEach((role: any) => {
        const permIds =
          role.permissions?.map((permission: any) => permission.id) ?? []
        rolePermissions[role.roleId] = permIds
        rolePermissionsCacheRef.current[role.roleId] = permIds
      })

      setRoles(mappedRoles)
      setPermissions(mappedPermissions)

      setForm({
        username: data.username,
        email: data.email,
        fullName: data.fullName,
        status: data.status,
        roleIds,
        rolePermissions,
      })
    } catch {
      setFormError('Không thể tải thông tin quyền người dùng.')
    } finally {
      setLoadingAccess(false)
    }
  }

  const toggleRole = useCallback(
    async (roleId: string, checked: boolean) => {
      if (!checked) {
        setForm((prev) => {
          const nextRolePermissions = { ...prev.rolePermissions }
          delete nextRolePermissions[roleId]
          return {
            ...prev,
            roleIds: prev.roleIds.filter((id) => id !== roleId),
            rolePermissions: nextRolePermissions,
          }
        })
        return
      }

      const cached = rolePermissionsCacheRef.current[roleId]
      setForm((prev) => ({
        ...prev,
        roleIds: prev.roleIds.includes(roleId)
          ? prev.roleIds
          : [...prev.roleIds, roleId],
        rolePermissions: {
          ...prev.rolePermissions,
          [roleId]: cached ?? prev.rolePermissions[roleId] ?? [],
        },
      }))

      if (cached) {
        return
      }

      try {
        setLoadingRoleIds((prev) => ({ ...prev, [roleId]: true }))
        const rolePerms = await getRolePermissions(roleId)
        const permIds = rolePerms.map((p: any) => p.id)
        rolePermissionsCacheRef.current[roleId] = permIds

        setForm((prev) => {
          if (!prev.roleIds.includes(roleId)) return prev
          return {
            ...prev,
            rolePermissions: {
              ...prev.rolePermissions,
              [roleId]: permIds,
            },
          }
        })
      } catch {
        // Keep selected role even if preview fetch fails
      } finally {
        setLoadingRoleIds((prev) => {
          const next = { ...prev }
          delete next[roleId]
          return next
        })
      }
    },
    [getRolePermissions],
  )

  const closeModal = () => {
    setShowModal(false)
    setEditingUser(null)
  }

  const handleSubmit = async () => {
    try {
      setFormError(null)

      if (!form.username.trim()) {
        setFormError('Tên đăng nhập không được để trống.')
        return
      }

      if (!form.email.trim()) {
        setFormError('Email không được để trống.')
        return
      }

      if (!form.fullName.trim()) {
        setFormError('Họ tên không được để trống.')
        return
      }

      if (editingUser) {
        await updateUserAccess(editingUser.id, form)
      } else {
        await createUser(form)
      }

      closeModal()
    } catch (error: any) {
      setFormError(
        error?.response?.data?.message ?? 'Không thể lưu người dùng.',
      )
    }
  }

  return {
    showModal,
    editingUser,
    form,
    setForm,
    formError,

    openCreateModal,
    openEditModal,
    closeModal,
    toggleRole,
    loadingRoleIds,

    handleSubmit,

    roles,
    permissions,

    loadingAccess,

    getUserPermissions,
    getAllRoles,
    getAllPermissions,
  }
}
