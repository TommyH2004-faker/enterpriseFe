import React, { Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { CContainer, CSpinner } from '@coreui/react'

// routes config
import { routes } from '../routes'
import { authStorage } from '../services/authStorage'
import { saveLastErrorContext, type ErrorContextPayload } from '../utils/errorContext'

const Page404 = React.lazy(() => import('../views/pages/page404/Page404'))

/**
 * Guard cho route quản trị: kiểm tra quyền truy cập trước khi render.
 * Nếu không đủ quyền -> chuyển /403 với thông báo thân thiện, không lộ mã quyền hay vai trò nội bộ.
 */
const RouteAccessGuard: React.FC<{
  routeName?: string
  roles?: string[]
  permission?: string
  permissions?: string[]
  children: React.ReactNode
}> = ({ routeName, roles, permission, permissions, children }) => {
  const location = useLocation()
  const label = routeName ? `"${routeName}"` : 'này'

  const isForbiddenByRole = Boolean(roles && roles.length > 0 && !authStorage.hasAnyRole(roles))
  const isForbiddenByPermission = Boolean(permission && !authStorage.hasPermission(permission))
  const isForbiddenByPermissions = Boolean(
    permissions && permissions.length > 0 && !authStorage.hasAnyPermission(permissions),
  )

  if (isForbiddenByRole || isForbiddenByPermission || isForbiddenByPermissions) {
    const payload: ErrorContextPayload = {
      status: 403,
      code: 'Auth.Forbidden',
      title: 'Bạn không có quyền truy cập trang này',
      message:
        label === 'này'
          ? 'Tài khoản của bạn không có quyền truy cập trang này.'
          : `Tài khoản của bạn không có quyền truy cập trang ${label}.`,
      detail: 'Vui lòng liên hệ quản trị viên nếu bạn cần được hỗ trợ.',
      path: `${location.pathname}${location.search}`,
      timestamp: Date.now(),
    }
    saveLastErrorContext(payload)
    return <Navigate to="/403" replace state={payload} />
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
    <CContainer fluid className="app-content-container px-2 px-sm-3 px-xl-4">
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
