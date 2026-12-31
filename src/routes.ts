import React from 'react'

// Dashboard
const Dashboard = React.lazy(() => import('./views/dashboard/Dashboard'))


// Quản lý
const Departments = React.lazy(() => import('./views/departments/Departments.tsx'))
const Employees = React.lazy(() => import('./views/employees/Employees'))
const Projects = React.lazy(() => import('./views/projects/Projects.tsx'))
const Tasks = React.lazy(() => import('./views/tasks/Tasks'))
const TaskDetailPage = React.lazy(() => import('./views/tasks/TaskDetailPage'))
const ProjectDetail = React.lazy(() => import('./views/ProjectDetail/ProjectDetail.tsx'))
const Files = React.lazy(() => import('./views/files/Files'))

// Project Detail Tabs
const ProjectOverview = React.lazy(() => import('./views/ProjectDetail/tabs/ProjectOverview'))
const ProjectKanban = React.lazy(() => import('./views/ProjectDetail/tabs/ProjectKanban'))
const ProjectTasks = React.lazy(() => import('./views/ProjectDetail/tabs/ProjectTasks'))
const ProjectMembers = React.lazy(() => import('./views/ProjectDetail/tabs/ProjectMembers'))

const ProjectFiles = React.lazy(() => import('./views/ProjectDetail/tabs/ProjectFiles'))
const ProjectSettings = React.lazy(() => import('./views/ProjectDetail/components/settings/ProjectSettings'))

// Hệ thống
const Notifications = React.lazy(() => import('./views/NotificationPage/NotificationPage'))
const Messages = React.lazy(() => import('./views/messages/Messages'))
const Reports = React.lazy(() => import('./views/reports/Reports'))
const Settings = React.lazy(() => import('./views/settings/Settings'))
const Activities = React.lazy(() => import('./views/activities/ActivityLogsPage.tsx'))
const AuditLog = React.lazy(() => import('./views/audit/AuditLogsPage.tsx'))
const PositionRoleUser = React.lazy(() => import('./views/PositionPage/PositonRoleUser.tsx'))
const RoleUser = React.lazy(() => import('./views/RolePage/RolePage.tsx'))
const UserPage = React.lazy(() => import('./views/UserDetailPage/UserPage.tsx'))
const PermissionPage = React.lazy(() => import('./views/PermissionPage/PermissionPage.tsx'))
const SessionManagementPage = React.lazy(() => import('./views/pages/SessionManagement/SessionManagementPage.tsx'))
const SystemMonitorPage = React.lazy(() => import('./views/systemMonitor/SystemMonitorPage'))
const CalendarPage = React.lazy(() => import('./views/calendar/CalendarPage'))
const RecycleBinPage = React.lazy(() => import('./views/recycleBin/RecycleBinPage'))
const AIChatWorkspacePage = React.lazy(() => import('./views/pages/AIChat/AIChatWorkspacePage'))

const ADMIN_ROLES = ['SUPER_ADMIN', 'ORG_ADMIN']
const RECYCLE_BIN_PERMISSIONS = ['PROJECT.RESTORE', 'PROJECT.DELETE', 'TASK.DELETE']

export const routes = [
  { path: '/', exact: true, name: 'Trang chủ' },
  { path: '/dashboard', name: 'Tổng quan', element: Dashboard },

  {
    path: '/departments',
    name: 'Phòng ban',
    element: Departments,
    permissions: ['DEPARTMENT.CREATE', 'DEPARTMENT.UPDATE', 'DEPARTMENT.DELETE', 'DEPARTMENT_MEMBER.ADD'],
  },
  {
    path: '/employees',
    name: 'Nhân viên',
    element: Employees,
  },
  { path: '/files', name: 'Tệp', element: Files },
  { path: '/activities', name: 'Hoạt động', element: Activities },
  { path: '/audit', name: 'Nhật ký kiểm toán', element: AuditLog, permission: 'AUDIT_LOG.VIEW' },
  { path: '/notifications', name: 'Thông báo', element: Notifications },
  { path: '/messages', name: 'Tin nhắn', element: Messages },
  { path: '/reports', name: 'Báo cáo', element: Reports, permission: 'REPORT.VIEW' },
  { path: '/ai-assistant', name: 'Trợ lý AI', element: AIChatWorkspacePage },
  { path: '/settings', name: 'Cài đặt', element: Settings },
  { path: '/calendar', name: 'Lịch công việc', element: CalendarPage },
  {
    path: '/recycle-bin',
    name: 'Thùng rác',
    element: RecycleBinPage,
    permissions: RECYCLE_BIN_PERMISSIONS,
  },
  { path: '/sessions', name: 'Quản lý phiên', element: SessionManagementPage, roles: ADMIN_ROLES },
  {
    path: '/system-monitor',
    name: 'Giám sát hệ thống',
    element: SystemMonitorPage,
    roles: ['SUPER_ADMIN'],
  },
  {
    path: '/positionuser',
    name: 'Chức vụ',
    element: PositionRoleUser,
    roles: ADMIN_ROLES,
    permission: 'POSITION.VIEW',
  },
  {
    path: '/roles',
    name: 'Vai trò hệ thống',
    element: RoleUser,
    permission: 'ROLE.VIEW',
  },
  {
    path: '/permissions',
    name: 'Danh mục quyền',
    element: PermissionPage,
    permission: 'PERMISSION.VIEW',
  },
  {
    path: '/users',
    name: 'Quản lý người dùng',
    element: UserPage,
    permission: 'USER.VIEW',
  },
  {
    path: '/projects',
    name: 'Dự án',
    element: Projects,
  },
  {
    path: '/tasks',
    name: 'Công việc',
    element: Tasks,
  },
  {
    path: '/tasks/:taskId',
    name: 'Chi tiết công việc',
    element: TaskDetailPage,
  },
  {
    path: '/projects/:projectId',
    name: 'Chi tiết dự án',
    element: ProjectDetail,
    children: [
      {
        index: true,
        name: 'Tổng quan',
        element: ProjectOverview,
      },
      {
        path: 'kanban',
        name: 'Kanban',
        element: ProjectKanban,
      },
      {
        path: 'tasks',
        name: 'Công việc',
        element: ProjectTasks,
      },
      {
        path: 'members',
        name: 'Thành viên',
        element: ProjectMembers,
      },
      
      {
        path: 'files',
        name: 'Tài liệu',
        element: ProjectFiles,
      },
      {
        path: 'settings',
        name: 'Cài đặt',
        element: ProjectSettings,
      },
    ],
  },
]

export default routes
