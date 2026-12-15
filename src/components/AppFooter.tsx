import React from 'react'
import { CFooter } from '@coreui/react'

const AppFooter = () => {
  return (
    <CFooter className="px-2 px-sm-3 px-xl-4 py-2 d-flex flex-wrap justify-content-between align-items-center gap-2 small">
      <div>
        <span className="fw-semibold">Enterprise Task Management</span>
        <span className="ms-1">&copy; {new Date().getFullYear()}</span>
      </div>
      <div className="text-body-secondary">
        <span>Hệ thống quản lý công việc doanh nghiệp</span>
      </div>
    </CFooter>
  )
}

export default React.memo(AppFooter)