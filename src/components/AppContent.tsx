import React, { Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { CContainer, CSpinner } from '@coreui/react'

// routes config
import { routes } from '../routes'
import { authStorage } from '../services/authStorage'
import { saveLastErrorContext, type ErrorContextPayload } from '../utils/errorContext'

const Page404 = React.lazy(() => import('../views/pages/page404/Page404'))

/**
 * Guard cho route quản trị: kiểm tra roles và/hoặc permission trước khi render.
 * Nếu không đủ quyền (ví dụ Employee tự gõ /users, /roles, /audit, /employees...) -> chuyển /403
 * kèm lý do chính xác (thiếu quyền hoặc vai trò nào) để trang 403 hiển thị rõ ràng.
 */
const RouteAccessGuard: React.FC<{
  routeName?: string
  roles?: string[]
  permission?: string
  permissions?: string[]
  children: React.ReactNode
}> = ({ routeName, roles, permission, permissions, children }) => {
  const location = useLocation()
  const label = routeName ? `"${routeName}"` : `"${location.pathname}"`

  const buildForbiddenRedirect = (code: string, message: string, detail: string) => {
    const payload: ErrorContextPayload = {
      status: 403,
      code,
      title: 'Bạn không có quyền truy cập trang này',
      message,
      detail,
      path: `${location.pathname}${location.search}`,
      timestamp: Date.now(),
    }
    saveLastErrorContext(payload)
    return <Navigate to="/403" replace state={payload} />
  }

  if (roles && roles.length > 0 && !authStorage.hasAnyRole(roles)) {
    const roleList = roles.join(', ')
    return buildForbiddenRedirect(
      'Route.RoleRequired',
      `Tài khoản của bạn không thuộc nhóm vai trò được phép truy cập trang ${label}.`,
      `Trang này yêu cầu một trong các vai trò: ${roleList}. Vui lòng liên hệ quản trị viên nếu bạn cần được cấp quyền.`,
    )
  }

  if (permission && !authStorage.hasPermission(permission)) {
    return buildForbiddenRedirect(
      'Route.PermissionRequired',
      `Tài khoản của bạn không có quyền truy cập trang ${label} (thiếu quyền: ${permission}).`,
      `Hệ thống yêu cầu quyền "${permission}" để mở chức năng này. Vui lòng liên hệ quản trị viên để được phân quyền.`,
    )
  }

  if (permissions && permissions.length > 0 && !authStorage.hasAnyPermission(permissions)) {
    const permList = permissions.join(', ')
    return buildForbiddenRedirect(
      'Route.PermissionRequired',
      `Tài khoản của bạn không có quyền truy cập trang ${label} (yêu cầu một trong các quyền: ${permList}).`,
      `Vui lòng liên hệ quản trị viên nếu tài khoản của bạn cần được cấp quyền truy cập.`,
    )
  }

  return <>{children}</>
}

/**
 * Render route tree recursively.
 *
 * Supports:
 * - Normal routes
 * - Index routes (route.index = true)
 * - Nested routes with <Outlet />
 * - Lazy-loaded components
 * - Role / Permission route guards
 */
const renderRoutes = (routeList: any[]) => {
  return routeList.map((route, idx) => {
    if (!route.element) {
      return null
    }

    const Element = route.element
    const guardedElement =
      route.roles || route.permission || route.permissions ? (
        <RouteAccessGuard
          routeName={route.name}
          roles={route.roles}
          permission={route.permission}
          permissions={route.permissions}
        >
          <Element />
        </RouteAccessGuard>
      ) : (
        <Element />
      )

    if (route.index) {
      return <Route key={idx} index element={guardedElement} />
    }

    return (
      <Route key={route.path || idx} path={route.path} element={guardedElement}>
        {route.children && renderRoutes(route.children)}
      </Route>
    )
  })
}

const AppContent = () => {
  return (
    <CContainer className="px-4" lg>
      <Suspense fallback={<CSpinner color="primary" />}>
        <Routes>
          {renderRoutes(routes)}
          <Route path="/profile" element={<Navigate to="/settings" replace />} />
          <Route path="/setting" element={<Navigate to="/settings" replace />} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Page404 embedded />} />
        </Routes>
      </Suspense>
    </CContainer>
  )
}

export default React.memo(AppContent)
