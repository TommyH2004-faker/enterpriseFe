import React, { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { CSpinner } from '@coreui/react'

import {
  AUTH_LOGOUT_EVENT,
  AUTH_TOKEN_UPDATED_EVENT,
  authStorage,
} from 'src/services/authStorage'

interface ProtectedRouteProps {
  children: React.ReactNode
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
}) => {
  const location = useLocation()
  const [bootstrapping, setBootstrapping] = useState<boolean>(
    () => !authStorage.isAuthenticated(),
  )
  const [, setAuthTick] = useState(0)

  useEffect(() => {
    let active = true

    if (!authStorage.isAuthenticated()) {
      setBootstrapping(true)
      void authStorage.bootstrap().finally(() => {
        if (active) {
          setBootstrapping(false)
        }
      })
    } else {
      setBootstrapping(false)
    }

    const rerender = () => {
      if (active) {
        setAuthTick((n) => n + 1)
      }
    }

    window.addEventListener(AUTH_TOKEN_UPDATED_EVENT, rerender)
    window.addEventListener(AUTH_LOGOUT_EVENT, rerender)

    return () => {
      active = false
      window.removeEventListener(AUTH_TOKEN_UPDATED_EVENT, rerender)
      window.removeEventListener(AUTH_LOGOUT_EVENT, rerender)
    }
  }, [])

  if (bootstrapping) {
    return (
      <div className="pt-3 text-center">
        <CSpinner color="primary" variant="grow" />
      </div>
    )
  }

  if (!authStorage.isAuthenticated()) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: `${location.pathname}${location.search}`,
        }}
      />
    )
  }

  if (authStorage.mustChangePassword() && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />
  }

  if (!authStorage.mustChangePassword() && location.pathname === '/change-password') {
    return <Navigate to="/dashboard" replace />
  }

  return <>{children}</>
}

export default ProtectedRoute
