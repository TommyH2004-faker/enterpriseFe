import React from 'react'
import {
  CButton,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CSpinner,
} from '@coreui/react'
import { User } from 'src/types/user'


interface UserDeleteModalProps {
  visible: boolean
  loading?: boolean
  selectedUser: User | null
  onClose: () => void
  onConfirm: () => void | Promise<void>
}

const UserDeleteModal: React.FC<UserDeleteModalProps> = ({
  visible,
  loading = false,
  selectedUser,
  onClose,
  onConfirm,
}) => {
  return (
    <CModal
      visible={visible}
      onClose={onClose}
      alignment="center"
      backdrop="static"
    >
      <CModalHeader>
        <CModalTitle>Xác nhận xóa mềm tài khoản</CModalTitle>
      </CModalHeader>

      <CModalBody>
        {selectedUser ? (
          <>
            <p className="mb-2">
              Bạn có chắc chắn muốn xóa mềm tài khoản người dùng:
            </p>

            <div className="border rounded p-3">
              <div className="fw-semibold">
                {selectedUser.fullName}
              </div>

              <div className="small text-body-secondary">
                @{selectedUser.username}
              </div>

              <div className="small text-body-secondary">
                {selectedUser.email}
              </div>
            </div>

            <p className="text-danger small mt-3 mb-0">
              Tài khoản sẽ chuyển sang trạng thái <strong>Đã xóa</strong> và toàn bộ phiên đăng nhập
              hiện tại sẽ bị thu hồi ngay lập tức. Quản trị viên vẫn có thể mở lại tài khoản này sau
              bằng cách chỉnh sửa trạng thái về <strong>Hoạt động</strong>.
            </p>
          </>
        ) : (
          <p>Không có người dùng được chọn.</p>
        )}
      </CModalBody>

      <CModalFooter>
        <CButton
          color="secondary"
          variant="outline"
          onClick={onClose}
          disabled={loading}
        >
          Hủy
        </CButton>

        <CButton
          color="danger"
          onClick={onConfirm}
          disabled={loading || !selectedUser}
        >
          {loading && (
            <CSpinner
              size="sm"
              className="me-2"
            />
          )}

          Xóa mềm tài khoản
        </CButton>
      </CModalFooter>
    </CModal>
  )
}

export default UserDeleteModal