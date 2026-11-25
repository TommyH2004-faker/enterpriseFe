import React from 'react'

interface Props {
  title: string
  subtitle: string
  badge?: React.ReactNode
}

export default function PageHeader({ title, subtitle, badge }: Props) {
  return (
    <div className="mb-4 pb-2 border-bottom">
      <div className="d-flex align-items-center gap-2 mb-2 flex-wrap">
        <h3 className="fw-bold mb-0">{title}</h3>
        {badge}
      </div>
      <p className="text-body-secondary mb-0">{subtitle}</p>
    </div>
  )
}
