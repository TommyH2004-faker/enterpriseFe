import React from 'react'
import { Sparkles } from 'lucide-react'
import CIcon from '@coreui/icons-react'
import {
  cilSpeedometer,
  cilTask,
  cilBuilding,
  cilPeople,
  cilBriefcase,
  cilBell,
  cilChartPie,
  cilFolder,
  cilHistory,
  cilShieldAlt,
  cilSettings,
  cilCalendar,
  cilTrash,
  cilEnvelopeOpen,
} from '@coreui/icons'
import { CNavGroup, CNavItem, CNavTitle } from '@coreui/react'

const _nav = [
  {
    component: CNavItem,
    name: 'Tổng quan',
    to: '/dashboard',
    icon: <CIcon icon={cilSpeedometer} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: 'Báo cáo',
    to: '/reports',
    icon: <CIcon icon={cilChartPie} customClassName="nav-icon" />,
    permission: 'REPORT.VIEW',
  },
  {
    component: CNavItem,
    name: 'Trợ lý AI',
    to: '/ai-assistant',
    icon: <Sparkles size={18} className="nav-icon" />,
  },
  {
    component: CNavItem,
    name: 'Giám sát hệ thống',
    to: '/system-monitor',
    icon: <CIcon icon={cilSpeedometer} customClassName="nav-icon" />,
    roles: ['SUPER_ADMIN'],
  },
  {
    component: CNavTitle,
    name: 'Quản lý',
  },
  {
    component: CNavItem,
    name: 'Phòng ban',
    to: '/departments',
    icon: <CIcon icon={cilBuilding} customClassName="nav-icon" />,
    permissions: ['DEPARTMENT.CREATE', 'DEPARTMENT.UPDATE', 'DEPARTMENT.DELETE', 'DEPARTMENT_MEMBER.ADD'],
  },
  {
    component: CNavItem,
    name: 'Nhân viên',
    to: '/employees',
    icon: <CIcon icon={cilPeople} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: 'Dự án',
    to: '/projects',
    icon: <CIcon icon={cilBriefcase} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: 'Công việc',
    to: '/tasks',
    icon: <CIcon icon={cilTask} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: 'Lịch công việc',
    to: '/calendar',
    icon: <CIcon icon={cilCalendar} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: 'Chức vụ phòng ban',
    to: '/positionuser',
    icon: <CIcon icon={cilPeople} customClassName="nav-icon" />,
    roles: ['SUPER_ADMIN', 'ORG_ADMIN'],
    permission: 'POSITION.VIEW',
  },
  {
    component: CNavGroup,
    name: 'Quản lý phân quyền',
    icon: <CIcon icon={cilPeople} customClassName="nav-icon" />,
    items: [
      {
        component: CNavItem,
        name: 'Vai trò hệ thống',
        to: '/roles',
        permission: 'ROLE.VIEW',
      },
      {
        component: CNavItem,
        name: 'Danh mục quyền',
        to: '/permissions',
        permission: 'PERMISSION.VIEW',
      },
      {
        component: CNavItem,
        name: 'Quản lý người dùng',
        to: '/users',
        permission: 'USER.VIEW',
      },
    ],
  },
  {
    component: CNavTitle,
    name: 'Hệ thống',
  },
  {
    component: CNavItem,
    name: 'Tệp',
    to: '/files',
    icon: <CIcon icon={cilFolder} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: 'Quản lý phiên',
    to: '/sessions',
    icon: <CIcon icon={cilHistory} customClassName="nav-icon" />,
    roles: ['SUPER_ADMIN', 'ORG_ADMIN'],
  },
  {
    component: CNavItem,
    name: 'Hoạt động',
    to: '/activities',
    icon: <CIcon icon={cilHistory} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: 'Nhật ký kiểm toán',
    to: '/audit',
    icon: <CIcon icon={cilShieldAlt} customClassName="nav-icon" />,
    permission: 'AUDIT_LOG.VIEW',
  },
  {
    component: CNavItem,
    name: 'Tin nhắn',
    to: '/messages',
    icon: <CIcon icon={cilEnvelopeOpen} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: 'Thông báo',
    to: '/notifications',
    icon: <CIcon icon={cilBell} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: 'Thùng rác',
    to: '/recycle-bin',
    icon: <CIcon icon={cilTrash} customClassName="nav-icon" />,
    permissions: ['PROJECT.RESTORE', 'PROJECT.DELETE', 'TASK.DELETE'],
  },
  {
    component: CNavItem,
    name: 'Cài đặt',
    to: '/settings',
    icon: <CIcon icon={cilSettings} customClassName="nav-icon" />,
  },
]

export default _nav
