import React from 'react'
import ErrorStatusPage from './ErrorStatusPage'

interface AppErrorBoundaryState {
  hasError: boolean
  error: Error | null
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
    console.error('[AppErrorBoundary] Lỗi hiển thị giao diện:', error, info.componentStack)
  }

  private handleResetAndReload = () => {
    this.setState({ hasError: false, error: null })
    window.location.reload()
  }

  render() {
    if (this.state.hasError) {
      const errorName = this.state.error?.name || 'RuntimeError'
      const errorMessage =
        this.state.error?.message?.trim() ||
        'Giao diện gặp sự cố không mong muốn trong quá trình hiển thị.'

      return (
        <ErrorStatusPage
          statusCode={500}
          defaultTitle="Giao diện gặp sự cố ngoài dự kiến"
          errorInfo={{
            status: 500,
            code: `UI.${errorName}`,
            title: 'Giao diện gặp sự cố ngoài dự kiến',
            message: errorMessage,
            detail:
              'Bạn có thể thử tải lại trang hoặc quay về trang chủ Dashboard để tiếp tục làm việc.',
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
