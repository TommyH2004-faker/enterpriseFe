import React from 'react'
import { Link } from 'react-router-dom'
import {
  KanbanSquare,
  LayoutDashboard,
  ShieldCheck,
  Users,
} from 'lucide-react'

const FEATURES = [
  {
    icon: LayoutDashboard,
    title: 'Dashboard trực quan',
    desc: 'Theo dõi tiến độ dự án, hiệu suất phòng ban và chỉ số KPI theo thời gian thực.',
  },
  {
    icon: KanbanSquare,
    title: 'Kanban Board',
    desc: 'Quản lý công việc rõ ràng theo luồng trạng thái, kéo thả và kiểm soát deadline.',
  },
  {
    icon: Users,
    title: 'Cộng tác nhóm',
    desc: 'Phân công nhân sự, trao đổi tức thời và đồng bộ thông báo trên mọi thiết bị.',
  },
] as const

const AuthBrandPanel: React.FC = () => {
  return (
    <section className="auth-brand-panel" aria-label="Giới thiệu TaskFlow">
      <div className="auth-brand-inner">
        <div className="auth-brand-badge">
          <ShieldCheck size={15} />
          <span>Enterprise Project &amp; Task Management</span>
        </div>

        <div className="auth-brand-header">
          <Link to="/login" className="auth-brand-logo" aria-label="Trang đăng nhập TaskFlow">
            <KanbanSquare size={26} strokeWidth={2.3} />
          </Link>

          <div>
            <h1 className="auth-brand-title">TaskFlow</h1>
            <p className="auth-brand-subtitle">
              Nền tảng Quản lý Dự án &amp; Công việc doanh nghiệp
            </p>
          </div>
        </div>

        <div className="auth-features">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="auth-feature-card">
              <span className="auth-feature-icon" aria-hidden="true">
                <Icon size={18} />
              </span>
              <div>
                <div className="auth-feature-title">{title}</div>
                <div className="auth-feature-desc">{desc}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="auth-brand-footer">
          <ShieldCheck size={16} />
          <span>Bảo mật phiên đăng nhập đa thiết bị &amp; phân quyền chặt chẽ</span>
        </div>
      </div>
    </section>
  )
}

export default AuthBrandPanel
