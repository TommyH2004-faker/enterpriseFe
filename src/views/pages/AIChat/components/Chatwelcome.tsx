import { useEffect, useState } from 'react'
import {
  BookOpen,
  Building2,
  CheckSquare,
  ChevronRight,
  FolderKanban,
  Globe,
  Info,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import {
  getFallbackClientScope,
  getSuggestionGroupsForScope,
  type SuggestionIconKey,
} from 'src/api/Aichat.config'
import type { AIChatScope } from 'src/types/Aichat'

interface Props {
  scope?: AIChatScope
  onPick: (question: string) => void
  disabled?: boolean
}

const renderGroupIcon = (iconKey: SuggestionIconKey) => {
  switch (iconKey) {
    case 'tasks':
      return <CheckSquare size={14} />
    case 'project':
      return <FolderKanban size={14} />
    case 'department':
      return <Building2 size={14} />
    case 'company':
      return <Globe size={14} />
    case 'team':
      return <Users size={14} />
    case 'guide':
    default:
      return <BookOpen size={14} />
  }
}

export default function ChatWelcome({ scope, onPick, disabled }: Props) {
  const effectiveScope = scope ?? getFallbackClientScope()
  const groups = getSuggestionGroupsForScope(effectiveScope.scopeLevel)
  const [selectedGroupId, setSelectedGroupId] = useState<string>(groups[0]?.id || '')

  useEffect(() => {
    if (!groups.some((g) => g.id === selectedGroupId)) {
      setSelectedGroupId(groups[0]?.id || '')
    }
  }, [effectiveScope.scopeLevel, groups, selectedGroupId])

  const activeGroup = groups.find((g) => g.id === selectedGroupId) || groups[0]

  return (
    <div className="aicw-welcome">
      <div className="aicw-welcome__header">
        <div className="d-flex align-items-center gap-2 mb-1">
          <span className="aicw-welcome__hero-icon">
            <Sparkles size={16} />
          </span>
          <h2 className="aicw-welcome__title mb-0">Trợ lý AI Doanh nghiệp</h2>
        </div>
        <p className="aicw-welcome__text mb-2">
          Hỗ trợ tra cứu dữ liệu công việc, tiến độ dự án và giải đáp nghiệp vụ theo đúng phạm vi phân quyền của bạn.
        </p>

        {/* Role & Data Scope Transparency Card */}
        <div className="aicw-scope-card">
          <div className="aicw-scope-card__top">
            <ShieldCheck size={14} className="aicw-scope-card__icon" />
            <span className="aicw-scope-card__label">Phạm vi quyền tra cứu:</span>
            <span className="aicw-scope-card__badge">{effectiveScope.roleLabel}</span>
          </div>
          <div className="aicw-scope-card__desc">{effectiveScope.scopeSummary}</div>
        </div>
      </div>

      {groups.length > 0 && (
        <div className="aicw-welcome__tabs" role="tablist">
          {groups.map((group) => {
            const isActive = group.id === activeGroup?.id
            return (
              <button
                key={group.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`aicw-welcome__tab ${isActive ? 'is-active' : ''}`}
                onClick={() => setSelectedGroupId(group.id)}
              >
                <span className="aicw-welcome__tab-icon">{renderGroupIcon(group.iconKey)}</span>
                <span className="aicw-welcome__tab-title">{group.title}</span>
              </button>
            )
          })}
        </div>
      )}

      {activeGroup?.answerHint && (
        <div className="aicw-welcome__hint">
          <Info size={13} className="flex-shrink-0 mt-0.5" />
          <span>{activeGroup.answerHint}</span>
        </div>
      )}

      <div className="aicw-welcome__list" role="tabpanel">
        {activeGroup?.items.map((q) => (
          <button
            key={q}
            type="button"
            className="aicw-welcome__item"
            disabled={disabled}
            onClick={() => onPick(q)}
          >
            <span className="aicw-welcome__item-text">{q}</span>
            <ChevronRight size={15} className="aicw-welcome__item-arrow" />
          </button>
        ))}
      </div>
    </div>
  )
}
