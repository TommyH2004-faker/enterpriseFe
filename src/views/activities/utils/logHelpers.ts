import { SelectOption } from "src/types/activityLog"


const pad = (n: number) => String(n).padStart(2, '0')

/** Backend lưu UTC. Nếu chuỗi thiếu Z/offset thì coi là UTC để không lệch múi giờ. */
export function parseUtc(iso: string): Date {
  const hasTz = /(Z|[+-]\d{2}:?\d{2})$/i.test(iso)
  return new Date(hasTz ? iso : `${iso}Z`)
}
export const toParam = (v?: string | null) => (v ? v : undefined)
export function formatDateTime(iso: string, withSeconds = true): string {
  const d = parseUtc(iso)
  if (Number.isNaN(d.getTime())) return iso
  const date = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}${withSeconds ? `:${pad(d.getSeconds())}` : ''}`
  return `${date} ${time}`
}

const toDateInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** Ngày đầu - cuối tháng hiện tại, dạng yyyy-MM-dd */
export function getCurrentMonthRange() {
  const now = new Date()
  return {
    fromDate: toDateInput(new Date(now.getFullYear(), now.getMonth(), 1)),
    toDate: toDateInput(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
  }
}

/** yyyy-MM-dd (giờ địa phương) -> thời điểm UTC đầu ngày */
export function startOfDayUtc(date?: string): string | undefined {
  if (!date) return undefined
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d, 0, 0, 0, 0).toISOString()
}

/** yyyy-MM-dd (giờ địa phương) -> thời điểm UTC cuối ngày */
export function endOfDayUtc(date?: string): string | undefined {
  if (!date) return undefined
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d, 23, 59, 59, 999).toISOString()
}


export function getInitials(name?: string | null): string {
  const normalizedName = typeof name === 'string' ? name.trim() : '';

  if (!normalizedName) {
    return '?';
  }

  return normalizedName
    .split(/\s+/)
    .slice(-2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}


export function formatNumber(value?: number): string {
  return value === undefined ? '—' : value.toLocaleString('en-US')
}

export function prettyJson(value: string | null): string | null {
  if (!value) return null
  try {
    return JSON.stringify(JSON.parse(value), null, 2)
  } catch {
    return value
  }
}

export function getErrorMessage(error: unknown): string {
  const e = error as { response?: { data?: { message?: string } }; message?: string }
  return e?.response?.data?.message ?? e?.message ?? 'Đã xảy ra lỗi, vui lòng thử lại.'
}

/** Guid -> 8 ký tự đầu để hiển thị gọn */
export function shortId(id?: string | null): string {
  return id ? id.slice(0, 8) : '-'
}

/** "ChangeDepartment" -> "Change Department" */

const VIETNAMESE_LOG_LABELS: Record<string, string> = {
  // ActivityType
  Project: 'Dự án',
  Task: 'Công việc',
  Comment: 'Bình luận',
  Attachment: 'Tệp đính kèm',
  Checklist: 'Danh sách kiểm tra',
  Milestone: 'Cột mốc',
  Member: 'Thành viên',
  Message: 'Tin nhắn',
  TaskCreated: 'Tạo công việc',
  TaskUpdated: 'Cập nhật công việc',
  TaskMoved: 'Di chuyển công việc',
  TaskAssigned: 'Phân công công việc',
  TaskDeleted: 'Xóa công việc',
  TaskApproved: 'Phê duyệt công việc',
  TaskRejected: 'Yêu cầu chỉnh sửa',
  TaskReviewWithdrawn: 'Chuyển khỏi Chờ duyệt',
  CommentAdded: 'Thêm bình luận',
  CommentDeleted: 'Xóa bình luận',
  AttachmentAdded: 'Tải lên tệp đính kèm',
  AttachmentDeleted: 'Xóa tệp đính kèm',
  LabelChanged: 'Cập nhật nhãn',
  ChecklistChanged: 'Cập nhật danh sách kiểm tra',
  ProjectCreated: 'Tạo dự án',
  ProjectUpdated: 'Cập nhật dự án',
  ProjectStatusChanged: 'Đổi trạng thái dự án',
  ProjectMemberChanged: 'Thay đổi thành viên dự án',

  // AuditModule
  HRM: 'Nhân sự',
  ProjectManagement: 'Quản lý dự án',
  Security: 'Bảo mật & Phân quyền',
  Authentication: 'Xác thực đăng nhập',
  System: 'Hệ thống',

  // AuditAction
  Create: 'Tạo mới',
  Update: 'Cập nhật',
  Delete: 'Xóa',
  Restore: 'Khôi phục',
  Login: 'Đăng nhập',
  Logout: 'Đăng xuất',
  ChangePassword: 'Đổi mật khẩu',
  ResetPassword: 'Đặt lại mật khẩu',
  Assign: 'Phân công',
  Approve: 'Phê duyệt',
  Reject: 'Từ chối',
  Export: 'Xuất dữ liệu',
  Import: 'Nhập dữ liệu',
  LockAccount: 'Khóa tài khoản',
  UnlockAccount: 'Mở khóa tài khoản',
  ChangeDepartment: 'Chuyển phòng ban',
  ChangePosition: 'Đổi chức vụ',
  UpdateProfile: 'Cập nhật hồ sơ',
  DeactivateAccount: 'Ngừng kích hoạt tài khoản',
  ActivateAccount: 'Kích hoạt tài khoản',
  ChangeDeadline: 'Đổi hạn hoàn thành',
  ChangePriority: 'Đổi mức ưu tiên',
  ChangeStatus: 'Đổi trạng thái',
  Unassign: 'Bỏ phân công',
  AddMember: 'Thêm thành viên',
  RemoveMember: 'Gỡ thành viên',
  Archive: 'Lưu trữ',
  Unarchive: 'Bỏ lưu trữ',
  AssignRole: 'Gán vai trò',
  RevokeRole: 'Thu hồi vai trò',
  AddPermission: 'Cấp quyền',
  RemovePermission: 'Thu hồi quyền',
  ChangePolicy: 'Đổi chính sách phân quyền',
  ChangeSecuritySetting: 'Đổi cài đặt bảo mật',
  GrantAdmin: 'Cấp quyền quản trị',
  RevokeAdmin: 'Thu hồi quyền quản trị',

  // EntityType
  TaskItem: 'Công việc',
  Employee: 'Nhân viên',
  User: 'Tài khoản',
  Department: 'Phòng ban',
  Position: 'Chức vụ',
  Role: 'Vai trò',
  Permission: 'Quyền',
  TaskAttachment: 'Tệp đính kèm',
  TaskComment: 'Bình luận',
  RefreshToken: 'Phiên đăng nhập',
  UserSession: 'Phiên đăng nhập',
  ProjectMember: 'Thành viên dự án',
  KanbanBoard: 'Bảng công việc',
}

export const humanize = (value: unknown): string => {
  if (value === null || value === undefined || value === '') {
    return '—';
  }

  const text = String(value).trim();
  if (VIETNAMESE_LOG_LABELS[text]) {
    return VIETNAMESE_LOG_LABELS[text];
  }

  const caseInsensitiveMatch = Object.entries(VIETNAMESE_LOG_LABELS).find(
    ([k]) => k.toLowerCase() === text.toLowerCase(),
  );
  if (caseInsensitiveMatch) {
    return caseInsensitiveMatch[1];
  }

  return text
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
};


export function toOptions(values: string[] = []): SelectOption[] {
  return values.map((v) => ({ value: v, label: humanize(v) }))
}

/** Lấy n mục lớn nhất của dictionary thống kê */
export function topEntries(record: Record<string, number> | undefined, n: number) {
  return Object.entries(record ?? {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([label, value]) => ({ label: humanize(label), value }))
}

export type Tone = 'success' | 'danger' | 'primary' | 'info' | 'warning' | 'secondary'

/** Đoán màu theo tên hành động (enum có thể có rất nhiều giá trị). */
export function getActionColor(action: string): Tone {
  if (/^(create|add|assign|grant|approve|activate)/i.test(action)) return 'success'
  if (/(delete|remove|revoke|lock|deactivate|reject)/i.test(action)) return 'danger'
  return 'primary'
}
