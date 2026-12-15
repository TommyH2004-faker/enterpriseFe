import type { AIChatScope, AIChatScopeLevel } from 'src/types/Aichat'
import { authStorage } from 'src/services/authStorage'

export type SuggestionIconKey =
  | 'tasks'
  | 'project'
  | 'department'
  | 'company'
  | 'team'
  | 'guide'

export interface SuggestionGroup {
  id: string
  title: string
  iconKey: SuggestionIconKey
  answerHint: string
  items: string[]
}

const ROLE_SUGGESTION_GROUPS: Record<AIChatScopeLevel, SuggestionGroup[]> = {
  admin: [
    {
      id: 'admin-company',
      title: 'Toàn cảnh doanh nghiệp',
      iconKey: 'company',
      answerHint: 'AI tổng hợp số liệu từ toàn bộ dự án và công việc trên hệ thống.',
      items: [
        'Tổng quan hiện tại toàn hệ thống đang có bao nhiêu dự án theo từng trạng thái?',
        'Những dự án nào trong công ty đang bị quá hạn hoặc có nhiều công việc trễ hạn nhất?',
        'Tỷ lệ hoàn thành công việc trên toàn doanh nghiệp hiện đạt bao nhiêu?',
      ],
    },
    {
      id: 'admin-department',
      title: 'Phòng ban & Nhân sự',
      iconKey: 'department',
      answerHint: 'AI thống kê quy mô phòng ban, nhân sự hoạt động và các việc chờ duyệt.',
      items: [
        'Thống kê danh sách các phòng ban và số lượng dự án của từng phòng ban?',
        'Hiện tại hệ thống có tổng cộng bao nhiêu nhân sự đang hoạt động ở các phòng ban?',
        'Những công việc ưu tiên cao nào trên hệ thống đang chờ kiểm duyệt (Review)?',
      ],
    },
    {
      id: 'admin-guide',
      title: 'Quy trình & Phân quyền',
      iconKey: 'guide',
      answerHint: 'AI giải đáp cơ chế phân quyền vai trò và quy trình vận hành chuẩn.',
      items: [
        'Sự khác biệt giữa Vai trò hệ thống và Vai trò tùy chỉnh trong hệ thống là gì?',
        'Vòng đời trạng thái của một dự án từ Lên kế hoạch đến Hoàn thành hoạt động ra sao?',
      ],
    },
  ],

  department_manager: [
    {
      id: 'dept-projects',
      title: 'Dự án phòng ban',
      iconKey: 'department',
      answerHint: 'AI tra cứu tiến độ và điểm nghẽn của tất cả dự án thuộc phòng ban bạn quản lý.',
      items: [
        'Phòng ban của tôi hiện đang triển khai những dự án nào và tiến độ ra sao?',
        'Có công việc nào thuộc các dự án của phòng ban đang bị quá hạn không?',
        'Những công việc nào trong phòng ban đang ở bước chờ kiểm duyệt (Review)?',
      ],
    },
    {
      id: 'dept-team',
      title: 'Nhân sự trong phòng',
      iconKey: 'team',
      answerHint: 'AI tổng hợp danh sách nhân sự và tải công việc trong phạm vi phòng ban.',
      items: [
        'Danh sách nhân sự trong phòng ban của tôi và tình hình phân bổ công việc hiện tại?',
        'Những đầu việc ưu tiên cao nào trong phòng ban cần tập trung xử lý tuần này?',
      ],
    },
    {
      id: 'dept-personal',
      title: 'Việc cá nhân của tôi',
      iconKey: 'tasks',
      answerHint: 'AI liệt kê các công việc trực tiếp giao cho tài khoản của bạn.',
      items: [
        'Hôm nay tôi có những công việc cá nhân nào cần xử lý hoặc sắp đến hạn?',
        'Quy trình kích hoạt dự án từ Lên kế hoạch sang Đang hoạt động thực hiện thế nào?',
      ],
    },
  ],

  project_manager: [
    {
      id: 'pm-projects',
      title: 'Điều hành dự án',
      iconKey: 'project',
      answerHint: 'AI báo cáo tiến độ, việc quá hạn và việc chờ duyệt trong các dự án bạn quản lý.',
      items: [
        'Tổng quan tiến độ và số lượng công việc các dự án tôi đang quản lý hiện ra sao?',
        'Liệt kê các công việc đang chờ tôi kiểm duyệt (Review) hoặc đang bị quá hạn trong dự án?',
        'Tình hình phân bổ công việc của các thành viên trong dự án tôi phụ trách thế nào?',
      ],
    },
    {
      id: 'pm-personal',
      title: 'Công việc của tôi',
      iconKey: 'tasks',
      answerHint: 'AI tra cứu các công việc trực tiếp được giao cho bạn.',
      items: [
        'Tôi đang có những công việc cá nhân nào cần ưu tiên hoàn thành?',
        'Tôi có công việc nào đang sắp đến hạn trong tuần này không?',
      ],
    },
    {
      id: 'pm-guide',
      title: 'Quy trình quản lý',
      iconKey: 'guide',
      answerHint: 'AI hướng dẫn quy trình kích hoạt dự án, duyệt việc và đóng dự án.',
      items: [
        'Quy trình kích hoạt dự án từ Lên kế hoạch sang Đang hoạt động và duyệt công việc thế nào?',
        'Khi nào tôi cần từ chối kiểm duyệt (Reject) công việc trên bảng Kanban?',
      ],
    },
  ],

  employee: [
    {
      id: 'emp-tasks',
      title: 'Công việc của tôi',
      iconKey: 'tasks',
      answerHint: 'AI trả lời danh sách việc được giao riêng cho bạn, hạn chót và mức độ ưu tiên.',
      items: [
        'Hôm nay tôi có những công việc nào được giao cần ưu tiên xử lý?',
        'Tôi có công việc nào đang bị quá hạn hoặc sắp đến hạn hoàn thành không?',
        'Liệt kê các công việc của tôi đang ở trạng thái Đang thực hiện hoặc Chờ duyệt?',
      ],
    },
    {
      id: 'emp-projects',
      title: 'Dự án tôi tham gia',
      iconKey: 'project',
      answerHint: 'AI tra cứu thông tin và đầu việc trong các dự án mà bạn là thành viên.',
      items: [
        'Tôi hiện đang là thành viên tham gia những dự án nào và trạng thái của dự án đó?',
        'Trong các dự án tôi tham gia, những công việc nào đang có mức độ ưu tiên Cao?',
      ],
    },
    {
      id: 'emp-guide',
      title: 'Hướng dẫn thao tác',
      iconKey: 'guide',
      answerHint: 'AI hướng dẫn cách cập nhật tiến độ Kanban, nộp duyệt và phối hợp với PM.',
      items: [
        'Quy trình kéo chuyển công việc từ Cần làm sang Kiểm duyệt và chờ PM phê duyệt như thế nào?',
        'Khi dự án đang ở trạng thái Lên kế hoạch, làm sao để tôi báo Quản lý dự án kích hoạt?',
      ],
    },
  ],
}

export function getSuggestionGroupsForScope(scopeLevel?: AIChatScopeLevel | null): SuggestionGroup[] {
  const level: AIChatScopeLevel = scopeLevel && ROLE_SUGGESTION_GROUPS[scopeLevel] ? scopeLevel : 'employee'
  return ROLE_SUGGESTION_GROUPS[level]
}

export function getFallbackClientScope(): AIChatScope {
  if (authStorage.isSuperAdmin()) {
    return {
      scopeLevel: 'admin',
      roleLabel: 'Quản trị viên cấp cao',
      scopeSummary:
        'Toàn quyền tra cứu tiến độ tất cả dự án, thống kê phòng ban, nhân sự và hướng dẫn vận hành hệ thống.',
      allowedProjectsCount: 0,
      managedProjectsCount: 0,
      managedDepartmentsCount: 0,
    }
  }
  if (authStorage.isAdmin()) {
    return {
      scopeLevel: 'admin',
      roleLabel: 'Quản trị viên doanh nghiệp',
      scopeSummary:
        'Toàn quyền tra cứu tiến độ tất cả dự án, thống kê phòng ban, nhân sự và hướng dẫn vận hành hệ thống.',
      allowedProjectsCount: 0,
      managedProjectsCount: 0,
      managedDepartmentsCount: 0,
    }
  }
  return {
    scopeLevel: 'employee',
    roleLabel: 'Nhân viên',
    scopeSummary:
      'Tra cứu các công việc được giao cho bạn, thông tin trong dự án bạn tham gia và hướng dẫn sử dụng hệ thống.',
    allowedProjectsCount: 0,
    managedProjectsCount: 0,
    managedDepartmentsCount: 0,
  }
}

export const aiChatConfig = {
  title: 'Trợ lý AI Doanh nghiệp',
  apiPrefix: '/ai-chat',
  maxMessageLength: 2000,
  requestTimeoutMs: 90_000,
  storageKeys: {
    open: 'aiChat:open',
    activeConversation: 'aiChat:activeConversationId',
  },
  sourceRoutes: {
    Task: (id: string) => `/tasks/${id}`,
    Project: (id: string) => `/projects/${id}`,
  } as Record<string, ((id: string) => string) | undefined>,
}

export function getAIChatActiveConversationKey(userId?: string | null): string {
  const normalized = userId?.trim()
  return normalized
    ? `${aiChatConfig.storageKeys.activeConversation}:${normalized}`
    : aiChatConfig.storageKeys.activeConversation
}

export function clearAIChatStorage(): void {
  try {
    Object.values(aiChatConfig.storageKeys).forEach((k) => localStorage.removeItem(k))

    const dynamicKeys: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith('aiChat:')) {
        dynamicKeys.push(k)
      }
    }
    dynamicKeys.forEach((k) => localStorage.removeItem(k))
  } catch {
    /* bỏ qua */
  }
}
