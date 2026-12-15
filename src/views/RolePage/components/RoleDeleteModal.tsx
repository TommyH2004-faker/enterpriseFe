import React from 'react'
import {
  CAlert,
  CButton,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CSpinner,
} from '@coreui/react'
import { cilTrash, cilWarning } from '@coreui/icons'
import CIcon from '@coreui/icons-react'
import { getRoleDescription, getRoleDisplayName } from 'src/constants/rbacMetadata'
import type { Role } from 'src/types/role'
import { ROLE_MESSAGES } from '../contants/RoleConstants'

interface RoleDeleteModalProps {
  visible: boolean
  loading: boolean
  selectedRole: Role | null
  onClose: () => void
  onConfirm: () => Promise<void>
}

const RoleDeleteModal: React.FC<RoleDeleteModalProps> = ({
  visible,
  loading,
  selectedRole,
  onClose,
  onConfirm,
}) => {
  const userCount = selectedRole?.userCount ?? 0

  return (
    <CModal visible={visible} onClose={onClose} alignment="center">
      <CModalHeader>
        <CModalTitle>{ROLE_MESSAGES.MODAL_TITLE_DELETE}</CModalTitle>
      </CModalHeader>

      <CModalBody>
        <p className="mb-3">{ROLE_MESSAGES.DELETE_CONFIRM_MSG}</p>

        {selectedRole && (
          <div className="border rounded p-3 bg-body-tertiary mb-3">
            <div className="mb-2">
              <span className="text-body-secondary">
                {ROLE_MESSAGES.DELETE_LABEL_NAME}
              </span>{' '}
              <strong>{getRoleDisplayName(selectedRole)}</strong>
            </div>

            <div className="mb-2">
              <span className="text-body-secondary">
                {ROLE_MESSAGES.DELETE_LABEL_DESC}
              </span>{' '}
              <span>{getRoleDescription(selectedRole)}</span>
            </div>

            <div>
              <span className="text-body-secondary">
                {ROLE_MESSAGES.DELETE_LABEL_USERS}
              </span>{' '}
              <strong>{userCount}</strong>
            </div>
          </div>
        )}

        <CAlert color="warning" className="d-flex align-items-start gap-2 small mb-0">
          <CIcon icon={cilWarning} className="mt-1 flex-shrink-0" />
          <span>{ROLE_MESSAGES.DELETE_WARNING}</span>
        </CAlert>
      </CModalBody>

      <CModalFooter>
        <CButton
          color="secondary"
          variant="outline"
          onClick={onClose}
          disabled={loading}
        >
          {ROLE_MESSAGES.BTN_CANCEL}
        </CButton>

        <CButton
          color="danger"
          onClick={onConfirm}
          disabled={loading || userCount > 0}
        >
          {loading ? (
            <>
              <CSpinner size="sm" className="me-2" />
              {ROLE_MESSAGES.BTN_DELETE_LOADING}
            </>
          ) : (
            <>
              <CIcon icon={cilTrash} className="me-2" />
              {ROLE_MESSAGES.BTN_DELETE_CONFIRM}
            </>
          )}
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

export default RoleDeleteModal
