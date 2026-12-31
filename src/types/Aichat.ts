export type ChatRole = 'user' | 'assistant'

/** Màn hình đang hiển thị trong khung chat */
export type ChatView = 'chat' | 'history'

export type AIChatScopeLevel =
  | 'admin'
  | 'department_manager'
  | 'project_manager'
  | 'employee'

export interface AIChatScope {
  scopeLevel: AIChatScopeLevel
  roleLabel: string
  scopeSummary: string
  allowedProjectsCount: number
  managedProjectsCount: number
  managedDepartmentsCount: number
}

export interface ChatSource {
  sourceType: string
  sourceId: string
  title?: string
  description?: string
}

export interface ChatMessage {
  id: string
  role: ChatRole
  content: string
  sources: ChatSource[]
  answerType?: string
  createdAt: string
  /** Chỉ dùng ở phía client cho tin nhắn vừa gửi */
  status?: 'sending' | 'sent' | 'failed'
}

export interface Conversation {
  id: string
  title: string
  lastMessageAt?: string | null
  createdAt?: string | null
  messageCount?: number
  lastMessagePreview?: string | null
  lastMessageRole?: ChatRole | null
}

export interface SendMessageResult {
  conversationId: string
  messageId: string
  answer: string
  answerType?: string
  sources: ChatSource[]
  createdAt: string
  conversationTitle?: string
}

/** Giống ApiResponse<T> của authApi; khai báo lại để module AI Chat độc lập. */
export interface AIChatApiResponse<T> {
  isSuccess: boolean
  statusCode: number
  message: string
  data: T | null
  errors: Array<string | { code?: string; description?: string }>
}
