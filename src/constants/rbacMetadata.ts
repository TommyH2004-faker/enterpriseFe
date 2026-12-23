import type { Permission } from 'src/types/permission'
import type { Role } from 'src/types/role'

export interface PermissionMeta {
  code: string
  module: string
  moduleLabel: string
  label: string
  description: string
}

export interface ModuleMeta {
  key: string
  label: string
  description: string
  order: number
}

export interface SystemRoleMeta {
  code: string
  label: string
  description: string
}

export const SYSTEM_ROLE_CODES = ['SUPER_ADMIN', 'ORG_ADMIN', 'HR', 'EMPLOYEE'] as const

export const SYSTEM_ROLE_METADATA: Record<string, SystemRoleMeta> = {
  SUPER_ADMIN: {
    code: 'SUPER_ADMIN',
    label: 'Quản trị viên cấp cao',
    description:
      'Toàn quyền quản trị hệ thống, quản lý vai trò, phân quyền và giám sát vận hành.',
  },
  ORG_ADMIN: {
    code: 'ORG_ADMIN',
    label: 'Quản trị viên doanh nghiệp',
    description:
      'Quản lý vận hành doanh nghiệp bao gồm phòng ban, nhân sự, dự án, công việc, báo cáo và tài khoản (không chỉnh sửa vai trò/phân quyền).',
  },
  HR: {
    code: 'HR',
    label: 'Nhân sự (HR)',
    description:
      'Quản lý hồ sơ nhân sự toàn công ty, duyệt tài khoản tự đăng ký và phân công phòng ban/chức vụ.',
  },
  EMPLOYEE: {
    code: 'EMPLOYEE',
    label: 'Nhân viên',
    description:
      'Tham gia dự án, thực hiện công việc được giao và quản lý thông tin tài khoản cá nhân.',
  },
}

export const MODULE_METADATA: Record<string, ModuleMeta> = {
  AUTH: {
    key: 'AUTH',
    label: 'Xác thực & Phiên đăng nhập',
    description: 'Quản lý mật khẩu, phiên đăng nhập và lịch sử truy cập tài khoản',
    order: 1,
  },
  USER: {
    key: 'USER',
    label: 'Quản lý tài khoản',
    description: 'Tạo, cập nhật, khóa/mở khóa và gán vai trò cho tài khoản người dùng',
    order: 2,
  },
  ROLE: {
    key: 'ROLE',
    label: 'Quản lý vai trò',
    description: 'Xem, tạo, chỉnh sửa và thiết lập quyền cho các vai trò tùy chỉnh',
    order: 3,
  },
  PERMISSION: {
    key: 'PERMISSION',
    label: 'Danh mục quyền',
    description: 'Tra cứu và quản lý danh mục quyền truy cập trong hệ thống',
    order: 4,
  },
  DEPARTMENT: {
    key: 'DEPARTMENT',
    label: 'Quản lý phòng ban',
    description: 'Quản lý cơ cấu phòng ban, trưởng phòng và thống kê phòng ban',
    order: 5,
  },
  DEPARTMENT_MEMBER: {
    key: 'DEPARTMENT_MEMBER',
    label: 'Thành viên phòng ban',
    description: 'Thêm, gỡ và điều chỉnh vai trò thành viên trong phòng ban',
    order: 6,
  },
  POSITION: {
    key: 'POSITION',
    label: 'Quản lý chức vụ',
    description: 'Quản lý danh mục chức vụ trong tổ chức',
    order: 7,
  },
  EMPLOYEE: {
    key: 'EMPLOYEE',
    label: 'Quản lý nhân viên',
    description: 'Xem, thêm, cập nhật và quản lý hồ sơ nhân viên',
    order: 8,
  },
  PROJECT: {
    key: 'PROJECT',
    label: 'Quản lý dự án',
    description: 'Tạo, chỉnh sửa, lưu trữ, đóng/mở và theo dõi tiến độ dự án',
    order: 9,
  },
  PROJECT_MEMBER: {
    key: 'PROJECT_MEMBER',
    label: 'Thành viên dự án',
    description: 'Quản lý danh sách thành viên và quyền hạn trong từng dự án',
    order: 10,
  },
  TASK: {
    key: 'TASK',
    label: 'Quản lý công việc',
    description: 'Tạo, cập nhật, phân công, di chuyển trạng thái và bình luận công việc',
    order: 11,
  },
  CHAT: {
    key: 'CHAT',
    label: 'Trao đổi & Nhắn tin',
    description: 'Sử dụng tin nhắn nội bộ, tạo nhóm trò chuyện và quản lý hội thoại',
    order: 12,
  },
  REPORT: {
    key: 'REPORT',
    label: 'Báo cáo & Thống kê',
    description: 'Xem và xuất các báo cáo tiến độ, hiệu suất làm việc',
    order: 13,
  },
  AUDIT_LOG: {
    key: 'AUDIT_LOG',
    label: 'Nhật ký kiểm toán',
    description: 'Tra cứu lịch sử thay đổi và nhật ký kiểm toán toàn hệ thống',
    order: 14,
  },
}

const PERMISSION_MAP: Record<string, { label: string; description: string; module: string }> = {
  // AUTH
  'AUTH.CHANGE_PASSWORD': {
    module: 'AUTH',
    label: 'Đổi mật khẩu cá nhân',
    description: 'Cho phép người dùng tự thay đổi mật khẩu đăng nhập của mình.',
  },
  'AUTH.RESET_PASSWORD': {
    module: 'AUTH',
    label: 'Đặt lại mật khẩu người dùng',
    description: 'Cho phép đặt lại mật khẩu cho tài khoản khác khi cần hỗ trợ.',
  },
  'AUTH.SET_INITIAL_PASSWORD': {
    module: 'AUTH',
    label: 'Thiết lập mật khẩu ban đầu',
    description: 'Cho phép đặt mật khẩu khởi tạo cho tài khoản mới được tạo.',
  },
  'AUTH.REVOKE_SESSION': {
    module: 'AUTH',
    label: 'Thu hồi phiên đăng nhập',
    description: 'Cho phép đăng xuất từ xa các phiên đăng nhập đang hoạt động.',
  },
  'AUTH.REVOKE_ALL_SESSIONS': {
    module: 'AUTH',
    label: 'Đăng xuất tất cả phiên toàn hệ thống',
    description: 'Cho phép thu hồi đồng loạt toàn bộ phiên đăng nhập đang hoạt động của mọi tài khoản.',
  },
  'AUTH.UNLOCK_ACCOUNT': {
    module: 'AUTH',
    label: 'Mở khóa tài khoản bị khóa',
    description: 'Cho phép mở khóa các tài khoản bị tạm khóa do đăng nhập sai nhiều lần.',
  },
  'AUTH.VIEW_ACTIVE_SESSION': {
    module: 'AUTH',
    label: 'Xem phiên đăng nhập đang hoạt động',
    description: 'Cho phép theo dõi danh sách các phiên đăng nhập hiện tại.',
  },
  'AUTH.VIEW_LOGIN_HISTORY': {
    module: 'AUTH',
    label: 'Xem lịch sử đăng nhập',
    description: 'Cho phép tra cứu lịch sử đăng nhập của tài khoản trong hệ thống.',
  },

  // USER
  'USER.VIEW': {
    module: 'USER',
    label: 'Xem danh sách tài khoản',
    description: 'Cho phép xem danh sách tài khoản người dùng trong hệ thống.',
  },
  'USER.VIEW_DETAIL': {
    module: 'USER',
    label: 'Xem chi tiết tài khoản',
    description: 'Cho phép xem thông tin chi tiết và trạng thái của tài khoản người dùng.',
  },
  'USER.CREATE': {
    module: 'USER',
    label: 'Tạo tài khoản mới',
    description: 'Cho phép tạo mới tài khoản đăng nhập cho người dùng.',
  },
  'USER.UPDATE': {
    module: 'USER',
    label: 'Chỉnh sửa thông tin tài khoản',
    description: 'Cho phép cập nhật thông tin cơ bản và trạng thái tài khoản.',
  },
  'USER.DELETE': {
    module: 'USER',
    label: 'Xóa tài khoản',
    description: 'Cho phép xóa tài khoản người dùng khỏi hệ thống.',
  },
  'USER.EXPORT': {
    module: 'USER',
    label: 'Xuất danh sách tài khoản',
    description: 'Cho phép xuất dữ liệu danh sách tài khoản ra tệp.',
  },
  'USER.LOCK': {
    module: 'USER',
    label: 'Khóa tài khoản',
    description: 'Cho phép tạm khóa tài khoản để ngăn truy cập hệ thống.',
  },
  'USER.UNLOCK': {
    module: 'USER',
    label: 'Mở khóa tài khoản',
    description: 'Cho phép khôi phục quyền đăng nhập cho tài khoản đang bị khóa.',
  },
  'USER.CHANGE_ROLE': {
    module: 'USER',
    label: 'Thay đổi vai trò tài khoản',
    description: 'Cho phép gán hoặc thay đổi vai trò hệ thống của người dùng.',
  },
  'USER.CHANGE_DEPARTMENT': {
    module: 'USER',
    label: 'Chuyển phòng ban người dùng',
    description: 'Cho phép thay đổi phòng ban trực thuộc của người dùng.',
  },
  'USER.CHANGE_POSITION': {
    module: 'USER',
    label: 'Thay đổi chức vụ người dùng',
    description: 'Cho phép cập nhật chức vụ của người dùng.',
  },
  'USER.CHANGE_AVATAR': {
    module: 'USER',
    label: 'Thay đổi ảnh đại diện',
    description: 'Cho phép tải lên hoặc thay đổi ảnh đại diện tài khoản.',
  },
  'USER.CHANGE_PASSWORD': {
    module: 'USER',
    label: 'Đổi mật khẩu tài khoản',
    description: 'Cho phép người dùng cập nhật mật khẩu đăng nhập.',
  },
  'USER.IMPERSONATE': {
    module: 'USER',
    label: 'Truy cập dưới quyền tài khoản khác',
    description: 'Cho phép quản trị viên kiểm tra hệ thống dưới góc nhìn của tài khoản khác.',
  },

  // ROLE
  'ROLE.VIEW': {
    module: 'ROLE',
    label: 'Xem danh sách vai trò',
    description: 'Cho phép xem các vai trò hệ thống, vai trò tùy chỉnh và phạm vi quyền tương ứng.',
  },
  'ROLE.CREATE': {
    module: 'ROLE',
    label: 'Tạo vai trò tùy chỉnh',
    description: 'Cho phép tạo mới vai trò tùy chỉnh để phân quyền linh hoạt.',
  },
  'ROLE.UPDATE': {
    module: 'ROLE',
    label: 'Chỉnh sửa vai trò tùy chỉnh',
    description: 'Cho phép sửa tên và mô tả của vai trò tùy chỉnh.',
  },
  'ROLE.DELETE': {
    module: 'ROLE',
    label: 'Xóa vai trò tùy chỉnh',
    description: 'Cho phép xóa vai trò tùy chỉnh không còn người dùng sử dụng.',
  },
  'ROLE.ASSIGN_PERMISSION': {
    module: 'ROLE',
    label: 'Thiết lập quyền cho vai trò',
    description: 'Cho phép thêm hoặc cập nhật các quyền thuộc vai trò tùy chỉnh.',
  },
  'ROLE.REMOVE_PERMISSION': {
    module: 'ROLE',
    label: 'Gỡ quyền khỏi vai trò',
    description: 'Cho phép thu hồi quyền đã cấp khỏi vai trò tùy chỉnh.',
  },
  'ROLE.ASSIGN_TO_USER': {
    module: 'ROLE',
    label: 'Gán vai trò cho người dùng',
    description: 'Cho phép gán vai trò hệ thống cho tài khoản người dùng.',
  },
  'ROLE.REMOVE_FROM_USER': {
    module: 'ROLE',
    label: 'Gỡ vai trò khỏi người dùng',
    description: 'Cho phép thu hồi vai trò đã gán khỏi tài khoản người dùng.',
  },

  // PERMISSION
  'PERMISSION.VIEW': {
    module: 'PERMISSION',
    label: 'Xem danh mục quyền',
    description: 'Cho phép tra cứu toàn bộ danh mục quyền hiện có trong hệ thống.',
  },
  'PERMISSION.CREATE': {
    module: 'PERMISSION',
    label: 'Thêm quyền hệ thống',
    description: 'Cho phép khai báo quyền mới (chỉ dành cho cấu hình kỹ thuật).',
  },
  'PERMISSION.UPDATE': {
    module: 'PERMISSION',
    label: 'Cập nhật quyền hệ thống',
    description: 'Cho phép chỉnh sửa thông tin quyền (chỉ dành cho cấu hình kỹ thuật).',
  },
  'PERMISSION.DELETE': {
    module: 'PERMISSION',
    label: 'Xóa quyền hệ thống',
    description: 'Cho phép xóa quyền không còn sử dụng (chỉ dành cho cấu hình kỹ thuật).',
  },

  // DEPARTMENT
  'DEPARTMENT.VIEW': {
    module: 'DEPARTMENT',
    label: 'Xem danh sách phòng ban',
    description: 'Cho phép xem danh sách các phòng ban trong doanh nghiệp.',
  },
  'DEPARTMENT.VIEW_DETAIL': {
    module: 'DEPARTMENT',
    label: 'Xem chi tiết phòng ban',
    description: 'Cho phép xem thông tin chi tiết và nhân sự thuộc phòng ban.',
  },
  'DEPARTMENT.VIEW_STATISTIC': {
    module: 'DEPARTMENT',
    label: 'Xem thống kê phòng ban',
    description: 'Cho phép xem số liệu thống kê hoạt động của phòng ban.',
  },
  'DEPARTMENT.CREATE': {
    module: 'DEPARTMENT',
    label: 'Tạo phòng ban mới',
    description: 'Cho phép thêm phòng ban mới vào cơ cấu tổ chức.',
  },
  'DEPARTMENT.UPDATE': {
    module: 'DEPARTMENT',
    label: 'Chỉnh sửa phòng ban',
    description: 'Cho phép cập nhật tên, mô tả và thông tin phòng ban.',
  },
  'DEPARTMENT.DELETE': {
    module: 'DEPARTMENT',
    label: 'Xóa phòng ban',
    description: 'Cho phép xóa phòng ban không còn hoạt động.',
  },
  'DEPARTMENT.ASSIGN_MANAGER': {
    module: 'DEPARTMENT',
    label: 'Bổ nhiệm trưởng phòng',
    description: 'Cho phép chỉ định hoặc thay đổi người quản lý phòng ban.',
  },
  'DEPARTMENT.TRANSFER_MEMBER': {
    module: 'DEPARTMENT',
    label: 'Điều chuyển nhân sự giữa phòng ban',
    description: 'Cho phép chuyển nhân viên từ phòng ban này sang phòng ban khác.',
  },

  // DEPARTMENT_MEMBER
  'DEPARTMENT_MEMBER.VIEW': {
    module: 'DEPARTMENT_MEMBER',
    label: 'Xem thành viên phòng ban',
    description: 'Cho phép xem danh sách thành viên thuộc phòng ban.',
  },
  'DEPARTMENT_MEMBER.ADD': {
    module: 'DEPARTMENT_MEMBER',
    label: 'Thêm thành viên vào phòng ban',
    description: 'Cho phép bổ sung nhân viên vào phòng ban.',
  },
  'DEPARTMENT_MEMBER.CHANGE_ROLE': {
    module: 'DEPARTMENT_MEMBER',
    label: 'Thay đổi vai trò trong phòng ban',
    description: 'Cho phép điều chỉnh vai trò của thành viên trong nội bộ phòng ban.',
  },
  'DEPARTMENT_MEMBER.REMOVE': {
    module: 'DEPARTMENT_MEMBER',
    label: 'Gỡ thành viên khỏi phòng ban',
    description: 'Cho phép xóa nhân viên khỏi danh sách thành viên phòng ban.',
  },

  // POSITION
  'POSITION.VIEW': {
    module: 'POSITION',
    label: 'Xem danh sách chức vụ',
    description: 'Cho phép xem danh mục chức vụ trong doanh nghiệp.',
  },
  'POSITION.CREATE': {
    module: 'POSITION',
    label: 'Tạo chức vụ mới',
    description: 'Cho phép thêm chức vụ mới vào hệ thống.',
  },
  'POSITION.UPDATE': {
    module: 'POSITION',
    label: 'Chỉnh sửa chức vụ',
    description: 'Cho phép cập nhật tên và mô tả chức vụ.',
  },
  'POSITION.DELETE': {
    module: 'POSITION',
    label: 'Xóa chức vụ',
    description: 'Cho phép xóa chức vụ không còn sử dụng.',
  },

  // EMPLOYEE
  'EMPLOYEE.VIEW': {
    module: 'EMPLOYEE',
    label: 'Xem danh sách nhân viên',
    description: 'Cho phép xem danh sách hồ sơ nhân viên trong hệ thống.',
  },
  'EMPLOYEE.VIEW_DETAIL': {
    module: 'EMPLOYEE',
    label: 'Xem chi tiết hồ sơ nhân viên',
    description: 'Cho phép xem đầy đủ thông tin cá nhân và công việc của nhân viên.',
  },
  'EMPLOYEE.CREATE': {
    module: 'EMPLOYEE',
    label: 'Thêm nhân viên mới',
    description: 'Cho phép tạo hồ sơ nhân viên mới trong hệ thống.',
  },
  'EMPLOYEE.UPDATE': {
    module: 'EMPLOYEE',
    label: 'Chỉnh sửa hồ sơ nhân viên',
    description: 'Cho phép cập nhật thông tin nhân viên.',
  },
  'EMPLOYEE.DELETE': {
    module: 'EMPLOYEE',
    label: 'Xóa hồ sơ nhân viên',
    description: 'Cho phép xóa hoặc vô hiệu hóa hồ sơ nhân viên.',
  },

  // PROJECT
  'PROJECT.VIEW': {
    module: 'PROJECT',
    label: 'Xem danh sách dự án',
    description: 'Cho phép xem các dự án trong phạm vi được phân quyền.',
  },
  'PROJECT.VIEW_DETAIL': {
    module: 'PROJECT',
    label: 'Xem chi tiết dự án',
    description: 'Cho phép truy cập không gian làm việc và thông tin chi tiết dự án.',
  },
  'PROJECT.VIEW_STATISTIC': {
    module: 'PROJECT',
    label: 'Xem thống kê dự án',
    description: 'Cho phép theo dõi các chỉ số tiến độ và hiệu suất dự án.',
  },
  'PROJECT.CREATE': {
    module: 'PROJECT',
    label: 'Tạo dự án mới',
    description: 'Cho phép khởi tạo dự án mới và thiết lập thông tin ban đầu.',
  },
  'PROJECT.UPDATE': {
    module: 'PROJECT',
    label: 'Chỉnh sửa thông tin dự án',
    description: 'Cho phép cập nhật tên, mô tả, thời hạn và cấu hình dự án.',
  },
  'PROJECT.DELETE': {
    module: 'PROJECT',
    label: 'Xóa dự án',
    description: 'Cho phép chuyển dự án vào thùng rác hoặc xóa dự án.',
  },
  'PROJECT.EXPORT': {
    module: 'PROJECT',
    label: 'Xuất dữ liệu dự án',
    description: 'Cho phép xuất thông tin và tiến độ dự án ra tệp.',
  },
  'PROJECT.ARCHIVE': {
    module: 'PROJECT',
    label: 'Lưu trữ dự án',
    description: 'Cho phép đưa dự án đã kết thúc vào trạng thái lưu trữ.',
  },
  'PROJECT.RESTORE': {
    module: 'PROJECT',
    label: 'Khôi phục dự án',
    description: 'Cho phép khôi phục dự án từ thùng rác hoặc kho lưu trữ.',
  },
  'PROJECT.CLOSE': {
    module: 'PROJECT',
    label: 'Đóng dự án',
    description: 'Cho phép đánh dấu hoàn tất và đóng dự án.',
  },
  'PROJECT.REOPEN': {
    module: 'PROJECT',
    label: 'Mở lại dự án',
    description: 'Cho phép mở lại dự án đã đóng để tiếp tục làm việc.',
  },

  // PROJECT_MEMBER
  'PROJECT_MEMBER.VIEW': {
    module: 'PROJECT_MEMBER',
    label: 'Xem thành viên dự án',
    description: 'Cho phép xem danh sách thành viên tham gia dự án.',
  },
  'PROJECT_MEMBER.ADD': {
    module: 'PROJECT_MEMBER',
    label: 'Thêm thành viên vào dự án',
    description: 'Cho phép mời hoặc thêm nhân viên tham gia dự án.',
  },
  'PROJECT_MEMBER.REMOVE': {
    module: 'PROJECT_MEMBER',
    label: 'Gỡ thành viên khỏi dự án',
    description: 'Cho phép loại bỏ thành viên khỏi dự án.',
  },
  'PROJECT_MEMBER.CHANGE_ROLE': {
    module: 'PROJECT_MEMBER',
    label: 'Đổi vai trò thành viên dự án',
    description: 'Cho phép thay đổi vai trò của thành viên trong phạm vi dự án.',
  },
  'PROJECT_MEMBER.CHANGE_PERMISSION': {
    module: 'PROJECT_MEMBER',
    label: 'Điều chỉnh quyền thành viên dự án',
    description: 'Cho phép tùy chỉnh quyền thao tác của thành viên trong dự án.',
  },

  // TASK
  'TASK.VIEW': {
    module: 'TASK',
    label: 'Xem danh sách công việc',
    description: 'Cho phép xem các công việc trên bảng Kanban, danh sách và lịch.',
  },
  'TASK.CREATE': {
    module: 'TASK',
    label: 'Tạo công việc mới',
    description: 'Cho phép tạo công việc mới trong dự án.',
  },
  'TASK.UPDATE': {
    module: 'TASK',
    label: 'Chỉnh sửa công việc',
    description: 'Cho phép cập nhật nội dung, mức độ ưu tiên, hạn chót của công việc.',
  },
  'TASK.DELETE': {
    module: 'TASK',
    label: 'Xóa công việc',
    description: 'Cho phép xóa công việc khỏi dự án.',
  },
  'TASK.MOVE': {
    module: 'TASK',
    label: 'Di chuyển công việc giữa các cột',
    description: 'Cho phép kéo thả hoặc chuyển đổi trạng thái xử lý của công việc.',
  },
  'TASK.ASSIGN': {
    module: 'TASK',
    label: 'Giao công việc cho thành viên',
    description: 'Cho phép chỉ định thành viên chịu trách nhiệm thực hiện công việc.',
  },
  'TASK.COMMENT': {
    module: 'TASK',
    label: 'Bình luận công việc',
    description: 'Cho phép trao đổi, nhận xét và nhắc tên thành viên trong công việc.',
  },

  // CHAT
  'CHAT.VIEW': {
    module: 'CHAT',
    label: 'Xem và gửi tin nhắn',
    description: 'Cho phép truy cập mục Tin nhắn và trao đổi với đồng nghiệp.',
  },
  'CHAT.CREATE_GROUP': {
    module: 'CHAT',
    label: 'Tạo nhóm trò chuyện',
    description: 'Cho phép tạo nhóm chat mới với các thành viên trong hệ thống.',
  },
  'CHAT.CREATE_DEPARTMENT_GROUP': {
    module: 'CHAT',
    label: 'Tạo nhóm chat phòng ban',
    description: 'Cho phép khởi tạo kênh trao đổi chung cho cả phòng ban.',
  },
  'CHAT.ADD_CROSS_DEPARTMENT_MEMBERS': {
    module: 'CHAT',
    label: 'Thêm thành viên liên phòng ban vào nhóm chat',
    description: 'Cho phép mời nhân sự từ phòng ban khác tham gia cuộc trò chuyện.',
  },
  'CHAT.MANAGE_CONVERSATIONS': {
    module: 'CHAT',
    label: 'Quản lý cuộc trò chuyện',
    description: 'Cho phép điều hành, chỉnh sửa thông tin và thành viên nhóm chat.',
  },

  // REPORT
  'REPORT.VIEW': {
    module: 'REPORT',
    label: 'Xem báo cáo hệ thống',
    description: 'Cho phép xem báo cáo tổng hợp tiến độ dự án, phòng ban và nhân viên.',
  },
  'REPORT.EXPORT': {
    module: 'REPORT',
    label: 'Xuất báo cáo',
    description: 'Cho phép tải xuống hoặc in các báo cáo thống kê.',
  },

  // AUDIT_LOG
  'AUDIT_LOG.VIEW': {
    module: 'AUDIT_LOG',
    label: 'Xem nhật ký kiểm toán',
    description: 'Cho phép theo dõi lịch sử thao tác và thay đổi dữ liệu quan trọng.',
  },
}

const normalizeKey = (value?: string | null): string =>
  (value ?? '').trim().toUpperCase()

export function getModuleMeta(moduleKey?: string | null): ModuleMeta {
  const key = normalizeKey(moduleKey)
  if (MODULE_METADATA[key]) {
    return MODULE_METADATA[key]
  }
  return {
    key: key || 'OTHER',
    label: key ? `Nhóm chức năng khác` : 'Chức năng chung',
    description: 'Các quyền chức năng mở rộng của hệ thống',
    order: 99,
  }
}

export function getModuleLabel(moduleKey?: string | null): string {
  return getModuleMeta(moduleKey).label
}

export function getModuleSortOrder(moduleKey?: string | null): number {
  return getModuleMeta(moduleKey).order
}

export function getPermissionMeta(
  permission: Pick<Permission, 'code' | 'module' | 'displayName' | 'description'> | string,
): PermissionMeta {
  if (typeof permission === 'string') {
    const code = normalizeKey(permission)
    const entry = PERMISSION_MAP[code]
    const moduleKey = entry?.module || code.split('.')[0] || 'OTHER'
    return {
      code,
      module: moduleKey,
      moduleLabel: getModuleLabel(moduleKey),
      label: entry?.label || 'Quyền chức năng hệ thống',
      description: entry?.description || 'Cho phép thực hiện thao tác tương ứng trong hệ thống.',
    }
  }

  const code = normalizeKey(permission.code)
  const entry = PERMISSION_MAP[code]
  const moduleKey = entry?.module || normalizeKey(permission.module) || code.split('.')[0] || 'OTHER'

  return {
    code,
    module: moduleKey,
    moduleLabel: getModuleLabel(moduleKey),
    label: entry?.label || permission.displayName || 'Quyền chức năng hệ thống',
    description:
      entry?.description ||
      permission.description ||
      'Cho phép thực hiện thao tác tương ứng trong hệ thống.',
  }
}

export function isSystemRole(role?: Pick<Role, 'code' | 'isSystem'> | string | null): boolean {
  if (!role) return false
  if (typeof role === 'string') {
    const code = normalizeKey(role)
    return (SYSTEM_ROLE_CODES as readonly string[]).includes(code)
  }
  if (typeof role.isSystem === 'boolean') {
    return role.isSystem
  }
  return (SYSTEM_ROLE_CODES as readonly string[]).includes(normalizeKey(role.code))
}

export function getRoleDisplayName(
  role?: { code?: string | null; displayName?: string | null } | string | null,
): string {
  if (!role) return ''
  if (typeof role === 'string') {
    const meta = SYSTEM_ROLE_METADATA[normalizeKey(role)]
    return meta ? meta.label : role
  }

  const code = normalizeKey(role.code)
  const meta = SYSTEM_ROLE_METADATA[code]
  if (meta) {
    return meta.label
  }
  return role.displayName?.trim() || 'Vai trò tùy chỉnh'
}

export function getRoleDescription(
  role?: { code?: string | null; description?: string | null } | null,
): string {
  if (!role) return ''
  const code = normalizeKey(role.code)
  const meta = SYSTEM_ROLE_METADATA[code]
  if (meta) {
    return meta.description
  }
  return role.description?.trim() || 'Chưa có mô tả cho vai trò này.'
}

export function generateCustomRoleCode(displayName: string): string {
  const normalized = displayName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 42)

  return normalized ? `CUSTOM_${normalized}` : `CUSTOM_ROLE_${Date.now().toString().slice(-6)}`
}
