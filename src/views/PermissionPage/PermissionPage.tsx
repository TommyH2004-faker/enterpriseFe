import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CAlert,
  CButton,
  CCard,
  CCardBody,
  CCol,
  CFormInput,
  CFormSelect,
  CRow,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import {
  cilChevronBottom,
  cilChevronRight,
  cilFolder,
  cilInfo,
  cilLayers,
  cilSearch,
  cilShieldAlt,
} from '@coreui/icons'
import ToastAlert from 'src/components/ToastAlert'
import PermissionTable from './components/PermissionTable'
import { usePermission } from './hooks/usePermission'

const PermissionPage: React.FC = () => {
  const navigate = useNavigate()

  const {
    groupedModules,
    totalCount,
    totalSystemPermissions,
    totalSystemModules,
    moduleOptions,
    loading,
    error,

    search,
    setSearch,
    moduleFilter,
    setModuleFilter,
  } = usePermission()

  const [collapsedModules, setCollapsedModules] = useState<Set<string>>(new Set())

  const allCollapsed = useMemo(() => {
    if (groupedModules.length === 0) return false
    return groupedModules.every((g) => collapsedModules.has(g.key))
  }, [groupedModules, collapsedModules])

  const handleToggleModule = (moduleKey: string) => {
    setCollapsedModules((prev) => {
      const next = new Set(prev)
      if (next.has(moduleKey)) {
        next.delete(moduleKey)
      } else {
        next.add(moduleKey)
      }
      return next
    })
  }

  const handleToggleAll = () => {
    if (allCollapsed) {
      setCollapsedModules(new Set())
    } else {
      setCollapsedModules(new Set(groupedModules.map((g) => g.key)))
    }
  }

  return (
    <CRow>
      <CCol xs={12}>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <div>
            <h3 className="mb-1 fw-semibold">Danh mục quyền hệ thống</h3>
            <p className="text-body-secondary mb-0">
              Tra cứu toàn bộ quyền chức năng được phân nhóm khoa học theo từng phân hệ nghiệp vụ
            </p>
          </div>

          <CButton
            color="primary"
            variant="outline"
            onClick={() => navigate('/roles')}
          >
            <CIcon icon={cilShieldAlt} className="me-2" />
            Quản lý vai trò
          </CButton>
        </div>

        {/* Summary KPIs */}
        <CRow className="g-3 mb-3">
          <CCol xs={12} sm={6} lg={4}>
            <CCard className="border-0 shadow-sm h-100">
              <CCardBody className="d-flex align-items-center">
                <div className="bg-primary bg-opacity-10 rounded p-3 me-3">
                  <CIcon icon={cilLayers} size="xl" className="text-primary" />
                </div>
                <div>
                  <div className="small text-body-secondary">Tổng số quyền hệ thống</div>
                  <div className="fs-4 fw-semibold">{totalSystemPermissions}</div>
                </div>
              </CCardBody>
            </CCard>
          </CCol>

          <CCol xs={12} sm={6} lg={4}>
            <CCard className="border-0 shadow-sm h-100">
              <CCardBody className="d-flex align-items-center">
                <div className="bg-info bg-opacity-10 rounded p-3 me-3">
                  <CIcon icon={cilFolder} size="xl" className="text-info" />
                </div>
                <div>
                  <div className="small text-body-secondary">Số phân hệ nghiệp vụ</div>
                  <div className="fs-4 fw-semibold">{totalSystemModules}</div>
                </div>
              </CCardBody>
            </CCard>
          </CCol>
        </CRow>

        <CAlert color="info" className="d-flex align-items-start gap-2 mb-3">
          <CIcon icon={cilInfo} className="mt-1 flex-shrink-0" />
          <div className="small">
            Danh mục quyền gắn trực tiếp với từng API bảo mật của hệ thống nên được quản trị ở chế độ tra cứu để tránh sai lệch phân quyền.
            Để gán hoặc tùy chỉnh quyền cho nhân sự, vui lòng thao tác tại mục <strong>Quản lý vai trò</strong>.
          </div>
        </CAlert>

        {/* Search & Filter bar */}
        <CCard className="border-0 shadow-sm mb-3">
          <CCardBody className="py-3">
            <CRow className="g-2 align-items-center">
              <CCol xs={12} md={5}>
                <div className="position-relative">
                  <CIcon
                    icon={cilSearch}
                    className="position-absolute text-body-secondary"
                    style={{ left: '12px', top: '11px' }}
                  />
                  <CFormInput
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tìm theo tên quyền, mô tả hoặc phân hệ..."
                    style={{ paddingLeft: '36px' }}
                  />
                </div>
              </CCol>

              <CCol xs={12} sm={7} md={4}>
                <CFormSelect
                  value={moduleFilter}
                  onChange={(e) => setModuleFilter(e.target.value)}
                  aria-label="Lọc theo phân hệ nghiệp vụ"
                >
                  <option value="ALL">
                    Tất cả phân hệ ({totalSystemPermissions} quyền)
                  </option>
                  {moduleOptions.map((mod) => (
                    <option key={mod.key} value={mod.key}>
                      {mod.label} ({mod.count})
                    </option>
                  ))}
                </CFormSelect>
              </CCol>

              <CCol
                xs={12}
                sm={5}
                md={3}
                className="d-flex align-items-center justify-content-sm-end gap-2"
              >
                <span className="small text-body-secondary text-nowrap">
                  <strong>{totalCount}</strong> quyền / <strong>{groupedModules.length}</strong> nhóm
                </span>
                {groupedModules.length > 0 && (
                  <CButton
                    color="secondary"
                    variant="outline"
                    size="sm"
                    onClick={handleToggleAll}
                    className="text-nowrap"
                  >
                    <CIcon
                      icon={allCollapsed ? cilChevronRight : cilChevronBottom}
                      size="sm"
                      className="me-1"
                    />
                    {allCollapsed ? 'Mở tất cả' : 'Thu gọn'}
                  </CButton>
                )}
              </CCol>
            </CRow>
          </CCardBody>
        </CCard>

        <ToastAlert message={error} />

        <div className="mb-4">
          <PermissionTable
            groups={groupedModules}
            loading={loading}
            collapsedModules={collapsedModules}
            onToggleModule={handleToggleModule}
          />
        </div>
      </CCol>
    </CRow>
  )
}

export default PermissionPage
