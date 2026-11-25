import React, { Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { CContainer, CSpinner } from '@coreui/react'

// routes config
import { routes } from '../routes'
import { authStorage } from '../services/authStorage'

const Page404 = React.lazy(() => import('../views/pages/page404/Page404'))

/**
 * Guard cho route quản trị: kiểm tra roles và/hoặc permission trước khi render.
 * Nếu không đủ quyền (ví dụ Employee tự gõ /users, /roles, /audit, /employees...) -> chuyển /403.
 */
const RouteAccessGuard: React.FC<{
  roles?: string[]
  permission?: string
  permissions?: string[]
  children: React.ReactNode
}> = ({ roles, permission, permissions, children }) => {
  if (roles && roles.length > 0 && !authStorage.hasAnyRole(roles)) {
    return <Navigate to="/403" replace />
  }
  if (permission && !authStorage.hasPermission(permission)) {
    return <Navigate to="/403" replace />
  }
  if (permissions && permissions.length > 0 && !authStorage.hasAnyPermission(permissions)) {
    return <Navigate to="/403" replace />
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
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Page404 />} />
        </Routes>
      </Suspense>
    </CContainer>
  )
}

export default React.memo(AppContent)
