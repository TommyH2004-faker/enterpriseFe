export const ROLE_MESSAGES = {
  PAGE_TITLE: 'Quản lý vai trò hệ thống',
  PAGE_DESC:
    'Xem phạm vi quyền của các vai trò hệ thống và tạo vai trò tùy chỉnh phù hợp với nhu cầu vận hành.',

  BTN_ADD_ROLE: 'Tạo vai trò tùy chỉnh',
  BTN_EDIT: 'Chỉnh sửa',
  BTN_PERMISSIONS: 'Thiết lập quyền',
  BTN_VIEW_DETAIL: 'Xem chi tiết',
  BTN_DELETE: 'Xóa',
  BTN_CREATE: 'Tạo vai trò',
  BTN_UPDATE: 'Lưu thay đổi',
  BTN_CANCEL: 'Hủy',
  BTN_SAVE: 'Đang lưu...',
  BTN_DELETE_CONFIRM: 'Xác nhận xóa',
  BTN_DELETE_LOADING: 'Đang xóa...',

  MODAL_TITLE_CREATE: 'Tạo vai trò tùy chỉnh',
  MODAL_TITLE_UPDATE: 'Chỉnh sửa vai trò tùy chỉnh',
  MODAL_TITLE_DELETE: 'Xác nhận xóa vai trò',

  LABEL_NAME: 'Tên vai trò',
  LABEL_DESCRIPTION: 'Mô tả phạm vi vai trò',

  PLACEHOLDER_SEARCH: 'Tìm kiếm theo tên hoặc mô tả vai trò...',
  PLACEHOLDER_NAME: 'Ví dụ: Điều phối viên dự án, Chuyên viên báo cáo...',
  PLACEHOLDER_DESCRIPTION: 'Mô tả ngắn gọn trách nhiệm và phạm vi sử dụng của vai trò này...',

  NAME_REQUIRED: 'Vui lòng nhập tên vai trò.',
  NAME_MAX_LENGTH: 'Tên vai trò không được vượt quá 100 ký tự.',
  DESC_REQUIRED: 'Vui lòng nhập mô tả cho vai trò.',
  DESC_MAX_LENGTH: 'Mô tả không được vượt quá 250 ký tự.',

  TABLE_HEADER_NAME: 'Vai trò',
  TABLE_HEADER_DESC: 'Mô tả',
  TABLE_HEADER_TYPE: 'Loại vai trò',
  TABLE_HEADER_PERMISSIONS: 'Số quyền',
  TABLE_HEADER_USERS: 'Số người dùng',
  TABLE_HEADER_ACTIONS: 'Thao tác',

  TYPE_SYSTEM: 'Vai trò hệ thống',
  TYPE_CUSTOM: 'Vai trò tùy chỉnh',

  STAT_TOTAL_ROLES: 'Tổng số vai trò',
  STAT_SYSTEM_ROLES: 'Vai trò hệ thống',
  STAT_CUSTOM_ROLES: 'Vai trò tùy chỉnh',
  STAT_TOTAL_COUNT: 'Tổng cộng: {count} vai trò',

  EMPTY_NO_ROLES: 'Chưa có vai trò phù hợp',
  EMPTY_NO_RESULTS: 'Không tìm thấy vai trò khớp với từ khóa tìm kiếm.',

  DELETE_CONFIRM_MSG: 'Bạn có chắc chắn muốn xóa vai trò tùy chỉnh này không?',
  DELETE_WARNING:
    'Vai trò đang có người dùng sử dụng sẽ không thể xóa. Vui lòng chuyển người dùng sang vai trò khác trước khi xóa.',
  DELETE_LABEL_NAME: 'Tên vai trò:',
  DELETE_LABEL_DESC: 'Mô tả:',
  DELETE_LABEL_USERS: 'Số người dùng đang sử dụng:',

  TOAST_CREATE_SUCCESS: 'Tạo vai trò tùy chỉnh thành công.',
  TOAST_UPDATE_SUCCESS: 'Cập nhật vai trò thành công.',
  TOAST_DELETE_SUCCESS: 'Xóa vai trò thành công.',
  TOAST_DELETE_ERROR: 'Không thể xóa vai trò.',
  TOAST_SAVE_ERROR: 'Không thể lưu vai trò.',
  TOAST_LOAD_ERROR: 'Không thể tải danh sách vai trò.',

  TOOLTIP_DETAIL: 'Xem chi tiết quyền của vai trò',
  TOOLTIP_EDIT: 'Chỉnh sửa tên và mô tả',
  TOOLTIP_PERMISSIONS: 'Thiết lập quyền truy cập',
  TOOLTIP_DELETE: 'Xóa vai trò tùy chỉnh',
} as const

export const ROLE_VALIDATION = {
  NAME_MIN: 1,
  NAME_MAX: 100,
  DESC_MIN: 1,
  DESC_MAX: 250,
} as const

export const ROLE_DEFAULTS = {
  PAGE_NUMBER: 1,
  PAGE_SIZE: 10,
  SORT_BY: 'DisplayName',
  SORT_DESCENDING: false,
} as const

export const ROLE_TABLE_CONFIG = {
  ACTIONS_WIDTH: 190,
  SORT_FIELDS: ['DisplayName'] as const,
} as const
