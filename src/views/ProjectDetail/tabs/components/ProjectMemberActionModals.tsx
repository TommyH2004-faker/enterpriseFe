import React from 'react'
import {
  CBadge,
  CButton,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CSpinner,
} from '@coreui/react'
import {
  AlertTriangle,
  ArrowRightLeft,
  FileCheck2,
  ShieldAlert,
  UserMinus,
  UserX,
} from 'lucide-react'
import {
  MemberRemovalCheckResponse,
  ProjectMemberResponse,
} from 'src/services/projectService'
import { EmployeeResponse } from 'src/types/Employee'
import {
  getSystemOrMemberRoleLabel,
  getTaskStatusLabel,
} from 'src/utils/projectPriority'

export interface ReassignCandidateOption {
  userId: string
  name: string
  email?: string
  isProjectManager?: boolean
}

interface RemoveProjectMemberModalProps {
  visible: boolean
  removing: boolean
  selectedMember: ProjectMemberResponse | null
  loadingMemberTaskCount: boolean
  removalCheck: MemberRemovalCheckResponse | null
  taskAction: 'Reassign' | 'Unassign'
  reassignToUserId: string
  reassignCandidates: ReassignCandidateOption[]
  onChangeTaskAction: (action: 'Reassign' | 'Unassign') => void
  onChangeReassignToUserId: (userId: string) => void
  onClose: () => void
  onConfirmRemove: () => void
}

export const RemoveProjectMemberModal: React.FC<RemoveProjectMemberModalProps> = ({
  visible,
  removing,
  selectedMember,
  loadingMemberTaskCount,
  removalCheck,
  taskAction,
  reassignToUserId,
  reassignCandidates,
  onChangeTaskAction,
  onChangeReassignToUserId,
  onClose,
  onConfirmRemove,
}) => {
  const canRemove = removalCheck ? removalCheck.canRemove : true
  const incompleteCount = removalCheck?.incompleteTaskCount ?? 0
  const completedCount = removalCheck?.completedTaskCount ?? 0
  const incompleteTasks = removalCheck?.incompleteTasks ?? []

  const isConfirmDisabled =
    removing ||
    loadingMemberTaskCount ||
    !canRemove ||
    (incompleteCount > 0 && taskAction === 'Reassign' && !reassignToUserId)

  return (
    <CModal visible={visible} onClose={() => !removing && onClose()} alignment="center" size="lg">
      <CModalHeader>
        <CModalTitle className="d-flex align-items-center gap-2 fw-bold">
          <UserMinus size={20} className="text-danger" />
          <span>Xóa thành viên khỏi dự án</span>
        </CModalTitle>
      </CModalHeader>

      <CModalBody>
        <div className="mb-3 p-3 rounded-3 bg-light border d-flex align-items-center justify-content-between flex-wrap gap-2">
          <div>
            <div className="fw-semibold text-dark">{selectedMember?.name || 'Thành viên dự án'}</div>
            <div className="small text-body-secondary">
              {selectedMember?.email || '—'}
              {selectedMember?.department ? ` • ${selectedMember.department}` : ''}
            </div>
          </div>
          <CBadge color="secondary" className="px-2 py-1">
            {getSystemOrMemberRoleLabel(selectedMember?.projectRole || selectedMember?.role)}
          </CBadge>
        </div>

        {loadingMemberTaskCount ? (
          <div className="text-center py-4 text-muted small">
            <CSpinner size="sm" className="me-2" />
            Đang kiểm tra công việc đang đảm nhận trong dự án...
          </div>
        ) : !canRemove ? (
          <div className="alert alert-danger d-flex align-items-start gap-2 mb-0">
            <ShieldAlert size={20} className="flex-shrink-0 mt-1" />
            <div className="small">
              <div className="fw-bold mb-1">Không thể xóa thành viên bắt buộc</div>
              <div>
                {removalCheck?.blockReason ||
                  'Thành viên này giữ vai trò bắt buộc trong dự án. Vui lòng chuyển giao vai trò trước khi xóa.'}
              </div>
            </div>
          </div>
        ) : (
          <>
            {incompleteCount === 0 ? (
              <div className="text-body-secondary small mb-3">
                Bạn có chắc chắn muốn gỡ <strong>{selectedMember?.name}</strong> khỏi dự án? Ngay sau khi xác nhận,
                thành viên này sẽ mất quyền truy cập dự án, công việc, tệp đính kèm và bình luận của dự án.
              </div>
            ) : (
              <div className="mb-3">
                <div className="alert alert-warning d-flex align-items-start gap-2 mb-3">
                  <AlertTriangle size={20} className="flex-shrink-0 mt-1" />
                  <div className="small w-100">
                    <div className="fw-bold text-dark">
                      Nhân viên này còn {incompleteCount} công việc chưa xong
                    </div>
                    <div className="mt-1 text-body-secondary">
                      Vui lòng chọn cách xử lý toàn bộ {incompleteCount} công việc chưa hoàn thành trước khi gỡ khỏi dự án:
                    </div>
                    {incompleteTasks.length > 0 && (
                      <ul className="mt-2 mb-0 ps-3">
                        {incompleteTasks.slice(0, 5).map((t) => (
                          <li key={t.id} className="mb-1">
                            <span className="fw-semibold text-dark">{t.title}</span>{' '}
                            <span className="text-muted">({getTaskStatusLabel(t.status)})</span>
                          </li>
                        ))}
                        {incompleteTasks.length > 5 && (
                          <li className="text-muted fst-italic">
                            ...và {incompleteTasks.length - 5} công việc khác
                          </li>
                        )}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="d-flex flex-column gap-2">
                  {/* Lựa chọn 1: Chuyển giao */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => !removing && onChangeTaskAction('Reassign')}
                    onKeyDown={(e) => {
                      if (!removing && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault()
                        onChangeTaskAction('Reassign')
                      }
                    }}
                    className={`p-3 rounded-3 border cursor-pointer ${
                      taskAction === 'Reassign'
                        ? 'border-primary bg-primary bg-opacity-10'
                        : 'border-secondary-subtle bg-white'
                    }`}
                  >
                    <div className="d-flex align-items-start gap-2">
                      <input
                        type="radio"
                        name="removeMemberTaskAction"
                        className="form-check-input mt-1"
                        checked={taskAction === 'Reassign'}
                        onChange={() => onChangeTaskAction('Reassign')}
                        disabled={removing}
                      />
                      <div className="w-100">
                        <div className="d-flex align-items-center gap-2 fw-semibold text-dark">
                          <ArrowRightLeft size={16} className="text-primary" />
                          <span>Chuyển giao toàn bộ cho thành viên khác của dự án</span>
                        </div>
                        <div className="small text-body-secondary mt-1">
                          Bàn giao ngay {incompleteCount} công việc chưa hoàn thành cho thành viên đang hoạt động (mặc định gợi ý Quản lý dự án).
                        </div>

                        {taskAction === 'Reassign' && (
                          <div
                            className="mt-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {reassignCandidates.length === 0 ? (
                              <div className="small text-danger">
                                Không có thành viên đang hoạt động nào khác trong dự án để nhận bàn giao. Vui lòng chọn Bỏ gán hoặc thêm thành viên mới trước.
                              </div>
                            ) : (
                              <select
                                className="form-select form-select-sm"
                                value={reassignToUserId}
                                onChange={(e) => onChangeReassignToUserId(e.target.value)}
                                disabled={removing}
                              >
                                <option value="">-- Chọn thành viên nhận chuyển giao --</option>
                                {reassignCandidates.map((candidate) => (
                                  <option key={candidate.userId} value={candidate.userId}>
                                    {candidate.name}
                                    {candidate.email ? ` (${candidate.email})` : ''}
                                    {candidate.isProjectManager ? ' — Quản lý dự án (Gợi ý)' : ''}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Lựa chọn 2: Bỏ gán */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => !removing && onChangeTaskAction('Unassign')}
                    onKeyDown={(e) => {
                      if (!removing && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault()
                        onChangeTaskAction('Unassign')
                      }
                    }}
                    className={`p-3 rounded-3 border cursor-pointer ${
                      taskAction === 'Unassign'
                        ? 'border-primary bg-primary bg-opacity-10'
                        : 'border-secondary-subtle bg-white'
                    }`}
                  >
                    <div className="d-flex align-items-start gap-2">
                      <input
                        type="radio"
                        name="removeMemberTaskAction"
                        className="form-check-input mt-1"
                        checked={taskAction === 'Unassign'}
                        onChange={() => onChangeTaskAction('Unassign')}
                        disabled={removing}
                      />
                      <div>
                        <div className="d-flex align-items-center gap-2 fw-semibold text-dark">
                          <UserX size={16} className="text-secondary" />
                          <span>Bỏ gán người thực hiện</span>
                        </div>
                        <div className="small text-body-secondary mt-1">
                          Gỡ phân công của nhân viên này để {incompleteCount} công việc chưa hoàn thành trở về trạng thái chưa có người thực hiện.
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {completedCount > 0 && (
              <div className="p-2 px-3 rounded-2 bg-light border d-flex align-items-center gap-2 small text-body-secondary">
                <FileCheck2 size={16} className="text-success flex-shrink-0" />
                <span>
                  <strong>{completedCount} công việc đã hoàn thành</strong> sẽ được giữ nguyên người thực hiện để lưu lịch sử báo cáo và gắn nhãn{' '}
                  <CBadge color="secondary">Đã rời dự án</CBadge>.
                </span>
              </div>
            )}
          </>
        )}
      </CModalBody>

      <CModalFooter>
        <CButton color="secondary" variant="outline" onClick={onClose} disabled={removing}>
          Hủy
        </CButton>

        {canRemove && (
          <CButton color="danger" onClick={onConfirmRemove} disabled={isConfirmDisabled}>
            {removing ? (
              <>
                <CSpinner size="sm" className="me-2" />
                Đang xử lý...
              </>
            ) : (
              <span className="d-inline-flex align-items-center gap-1">
                <UserMinus size={16} />
                <span>Xác nhận xóa thành viên</span>
              </span>
            )}
          </CButton>
        )}
      </CModalFooter>
    </CModal>
  )
}

interface ChangeProjectManagerModalProps {
  visible: boolean
  changingPm: boolean
  loadingPmCandidates: boolean
  projectMemberCandidates: EmployeeResponse[]
  departmentCandidates: EmployeeResponse[]
  selectedNewPmUserId: string
  onChangeSelectedPm: (userId: string) => void
  onClose: () => void
  onConfirmChangePm: () => void
}

export const ChangeProjectManagerModal: React.FC<ChangeProjectManagerModalProps> = ({
  visible,
  changingPm,
  loadingPmCandidates,
  projectMemberCandidates,
  departmentCandidates,
  selectedNewPmUserId,
  onChangeSelectedPm,
  onClose,
  onConfirmChangePm,
}) => {
  const totalCandidates = projectMemberCandidates.length + departmentCandidates.length

  return (
    <CModal visible={visible} onClose={() => !changingPm && onClose()} alignment="center">
      <CModalHeader>
        <CModalTitle className="fw-bold">Chuyển giao Quản lý dự án</CModalTitle>
      </CModalHeader>

      <CModalBody>
        <div className="small text-body-secondary mb-3">
          Bạn có thể chuyển giao vai trò Quản lý dự án cho thành viên chính thức đang tham gia dự án
          (kể cả từ phòng ban khác) hoặc nhân sự chính thức thuộc phòng ban chủ quản. Quản lý hiện
          tại sẽ được giữ lại làm thành viên thường của dự án.
        </div>

        {loadingPmCandidates ? (
          <div className="text-center py-4">
            <CSpinner color="primary" size="sm" className="me-2" />
            Đang tải danh sách nhân viên...
          </div>
        ) : totalCandidates === 0 ? (
          <div className="alert alert-light border text-muted small mb-0">
            Không có thành viên dự án hoặc nhân sự chính thức nào khác đủ điều kiện để chuyển giao
            vai trò Quản lý dự án.
          </div>
        ) : (
          <>
            <select
              className="form-select"
              value={selectedNewPmUserId}
              onChange={(e) => onChangeSelectedPm(e.target.value)}
              disabled={changingPm}
            >
              <option value="">-- Chọn Quản lý dự án mới --</option>

              {projectMemberCandidates.length > 0 && (
                <optgroup label={`Thành viên đang tham gia dự án (${projectMemberCandidates.length})`}>
                  {projectMemberCandidates.map((emp) => (
                    <option key={emp.userId} value={emp.userId}>
                      {emp.fullName} ({emp.email})
                      {emp.departmentName ? ` - ${emp.departmentName}` : ''}
                    </option>
                  ))}
                </optgroup>
              )}

              {departmentCandidates.length > 0 && (
                <optgroup label={`Nhân sự khác cùng phòng ban chủ quản (${departmentCandidates.length})`}>
                  {departmentCandidates.map((emp) => (
                    <option key={emp.userId} value={emp.userId}>
                      {emp.fullName} ({emp.email})
                      {emp.departmentName ? ` - ${emp.departmentName}` : ''}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            <div className="form-text small text-body-secondary mt-2">
              Không bao gồm Quản lý dự án hiện tại, Thực tập sinh, thành viên có quyền Chỉ xem và tài
              khoản đã khóa.
            </div>
          </>
        )}
      </CModalBody>

      <CModalFooter>
        <CButton color="secondary" variant="outline" onClick={onClose} disabled={changingPm}>
          Hủy
        </CButton>
        <CButton
          color="primary"
          onClick={onConfirmChangePm}
          disabled={changingPm || !selectedNewPmUserId}
        >
          {changingPm ? (
            <>
              <CSpinner size="sm" className="me-2" />
              Đang lưu...
            </>
          ) : (
            'Xác nhận chuyển giao'
          )}
        </CButton>
      </CModalFooter>
    </CModal>
  )
}
