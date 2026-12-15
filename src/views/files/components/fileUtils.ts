import type { TaskAttachmentResponse } from 'src/types/TaskDetailType/attachment'

export const formatBytes = (bytes: number) => {
  if (!bytes) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`
}

export const formatDate = (value: string) => new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'medium',
  timeStyle: 'short',
}).format(new Date(value))

export const getFileType = (file: TaskAttachmentResponse) => {
  const contentType = (file.contentType || '').toLowerCase()
  const ext = (file.originalFileName || '').split('.').pop()?.toLowerCase() || ''
  if (contentType.includes('pdf') || ext === 'pdf') return { label: 'Tài liệu PDF', color: 'danger' as const }
  if (contentType.includes('image') || ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'].includes(ext)) {
    return { label: 'Hình ảnh', color: 'info' as const }
  }
  if (contentType.includes('spreadsheet') || contentType.includes('excel') || ['xls', 'xlsx', 'csv'].includes(ext)) {
    return { label: 'Bảng tính Excel', color: 'success' as const }
  }
  if (contentType.includes('presentation') || contentType.includes('powerpoint') || ['ppt', 'pptx'].includes(ext)) {
    return { label: 'Trình chiếu', color: 'warning' as const }
  }
  if (contentType.includes('word') || contentType.includes('document') || ['doc', 'docx'].includes(ext)) {
    return { label: 'Tài liệu Word', color: 'primary' as const }
  }
  if (contentType.includes('zip') || contentType.includes('archive') || ['zip', 'rar', '7z'].includes(ext)) {
    return { label: 'Tệp nén', color: 'secondary' as const }
  }
  if (contentType.includes('text') || ext === 'txt') {
    return { label: 'Văn bản', color: 'secondary' as const }
  }
  return { label: 'Tệp khác', color: 'dark' as const }
}
