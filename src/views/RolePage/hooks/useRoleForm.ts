import { useState } from 'react'
import toast from 'react-hot-toast'
import { generateCustomRoleCode, isSystemRole } from 'src/constants/rbacMetadata'
import roleService from 'src/services/roleService'
import type { CreateRoleRequest, Role, UpdateRoleRequest } from 'src/types/role'
import { ROLE_MESSAGES, ROLE_VALIDATION } from '../contants/RoleConstants'

export interface RoleFormState {
  displayName: string
  description: string
}

export interface UseRoleFormReturn {
  showModal: boolean
  editingRole: Role | null
  form: RoleFormState
  loading: boolean
  error: string | null

  openCreateModal: () => void
  openEditModal: (role: Role) => void
  closeModal: () => void
  setForm: (form: RoleFormState) => void
  resetForm: () => void
  handleSubmit: (e: React.FormEvent<HTMLFormElement>) => Promise<void>
  clearError: () => void
}

const INITIAL_FORM_STATE: RoleFormState = {
  displayName: '',
  description: '',
}

export const useRoleForm = (
  onSuccess: () => Promise<void>,
): UseRoleFormReturn => {
  const [showModal, setShowModal] = useState(false)
  const [editingRole, setEditingRole] = useState<Role | null>(null)
  const [form, setForm] = useState<RoleFormState>(INITIAL_FORM_STATE)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const resetForm = () => {
    setForm(INITIAL_FORM_STATE)
    setError(null)
  }

  const openCreateModal = () => {
    setEditingRole(null)
    resetForm()
    setShowModal(true)
  }

  const openEditModal = (role: Role) => {
    if (isSystemRole(role)) {
      toast.error('Không thể chỉnh sửa vai trò hệ thống mặc định.')
      return
    }
    setEditingRole(role)
    setForm({
      displayName: role.displayName,
      description: role.description,
    })
    setError(null)
    setShowModal(true)
  }

  const closeModal = () => {
    if (loading) return
    setShowModal(false)
    setEditingRole(null)
    resetForm()
  }

  const clearError = () => {
    setError(null)
  }

  const validateForm = (): boolean => {
    if (!form.displayName.trim()) {
      setError(ROLE_MESSAGES.NAME_REQUIRED)
      return false
    }

    if (form.displayName.trim().length > ROLE_VALIDATION.NAME_MAX) {
      setError(ROLE_MESSAGES.NAME_MAX_LENGTH)
      return false
    }

    if (!form.description.trim()) {
      setError(ROLE_MESSAGES.DESC_REQUIRED)
      return false
    }

    if (form.description.trim().length > ROLE_VALIDATION.DESC_MAX) {
      setError(ROLE_MESSAGES.DESC_MAX_LENGTH)
      return false
    }

    return true
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    try {
      setLoading(true)
      setError(null)

      if (editingRole) {
        const request: UpdateRoleRequest = {
          id: editingRole.id,
          code: editingRole.code,
          displayName: form.displayName.trim(),
          description: form.description.trim(),
        }

        await roleService.update(request)
        toast.success(ROLE_MESSAGES.TOAST_UPDATE_SUCCESS)
      } else {
        const request: CreateRoleRequest = {
          code: generateCustomRoleCode(form.displayName.trim()),
          name: form.displayName.trim(),
          description: form.description.trim(),
        }

        await roleService.create(request)
        toast.success(ROLE_MESSAGES.TOAST_CREATE_SUCCESS)
      }

      await onSuccess()
      setShowModal(false)
      setEditingRole(null)
      resetForm()
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.errors?.[0]?.message ||
        ROLE_MESSAGES.TOAST_SAVE_ERROR

      setError(message)
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  return {
    showModal,
    editingRole,
    form,
    loading,
    error,

    openCreateModal,
    openEditModal,
    closeModal,
    setForm,
    resetForm,
    handleSubmit,
    clearError,
  }
}
