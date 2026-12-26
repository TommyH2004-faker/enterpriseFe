import React from 'react'
import ErrorStatusPage from './ErrorStatusPage'

interface AppErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

const CHUNK_RELOAD_KEY = 'etm_chunk_reload_at'

function isDynamicImportError(error: Error | null): boolean {
  const msg = error?.message || ''
  return (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('Loading chunk') ||
    msg.includes('ChunkLoadError')
  )
}

function tryAutoReloadForChunkError(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const lastReloadAt = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0')
    if (Date.now() - lastReloadAt < 15_000) {
      return false
    }
    sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()))
  } catch {
    // Bỏ qua nếu trình duyệt chặn sessionStorage
  }
  window.location.reload()
  return true
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  AppErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    if (isDynamicImportError(error) && tryAutoReloadForChunkError()) {
      return
    }
    console.error('[AppErrorBoundary] Lỗi hiển thị giao diện:', error, info.componentStack)
  }

  private handleResetAndReload = () => {
    this.setState({ hasError: false, error: null })
    window.location.reload()
  }

  render() {
    if (this.state.hasError) {
      const isChunkError = isDynamicImportError(this.state.error)
      const errorName = this.state.error?.name || 'RuntimeError'
      const errorMessage = isChunkError
        ? 'Ứng dụng vừa có bản cập nhật mới. Vui lòng tải lại trang để sử dụng phiên bản mới nhất.'
        : this.state.error?.message?.trim() ||
          'Giao diện gặp sự cố không mong muốn trong quá trình hiển thị.'

      return (
        <ErrorStatusPage
          statusCode={500}
          defaultTitle={
            isChunkError ? 'Ứng dụng vừa được cập nhật' : 'Giao diện gặp sự cố ngoài dự kiến'
          }
          errorInfo={{
            status: 500,
            code: `UI.${errorName}`,
            title: isChunkError
              ? 'Ứng dụng vừa được cập nhật'
              : 'Giao diện gặp sự cố ngoài dự kiến',
            message: errorMessage,
            detail:
              'Bạn có thể bấm "Thử tải lại" hoặc quay về trang chủ để tiếp tục làm việc.',
            path: typeof window !== 'undefined' ? window.location.pathname : undefined,
          }}
          showReload
          onRetry={this.handleResetAndReload}
        />
      )
    }

    return this.props.children
  }
}

export default AppErrorBoundary
