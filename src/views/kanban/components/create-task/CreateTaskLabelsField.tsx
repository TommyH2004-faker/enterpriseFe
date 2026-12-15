import React, { useState } from 'react'
import { CButton, CFormInput, CFormLabel } from '@coreui/react'
import { Check, Plus, X } from 'lucide-react'
import type { TaskLabelOption } from '../CreateTaskModal'

interface CreateTaskLabelsFieldProps {
  labels: TaskLabelOption[]
  selectedIds: string[]
  onToggleLabel: (labelId: string) => void
  onCreateLabel?: (name: string, color: string) => Promise<void>
}

export const CreateTaskLabelsField: React.FC<CreateTaskLabelsFieldProps> = ({
  labels,
  selectedIds,
  onToggleLabel,
  onCreateLabel,
}) => {
  const [isCreatingLabel, setIsCreatingLabel] = useState(false)
  const [newLabelName, setNewLabelName] = useState('')
  const [newLabelColor, setNewLabelColor] = useState('#0d6efd')
  const [labelCreating, setLabelCreating] = useState(false)

  const handleCreateLabel = async () => {
    if (!newLabelName.trim() || !onCreateLabel) return
    setLabelCreating(true)
    try {
      await onCreateLabel(newLabelName.trim(), newLabelColor)
      setNewLabelName('')
      setNewLabelColor('#0d6efd')
      setIsCreatingLabel(false)
    } finally {
      setLabelCreating(false)
    }
  }

  return (
    <div className="mb-2">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <CFormLabel className="fw-semibold text-dark mb-0">Nhãn phân loại</CFormLabel>
        {onCreateLabel && !isCreatingLabel && (
          <span
            className="small text-primary fw-semibold d-inline-flex align-items-center gap-1"
            style={{ cursor: 'pointer' }}
            onClick={() => setIsCreatingLabel(true)}
          >
            <Plus size={13} />
            <span>Tạo nhãn mới</span>
          </span>
        )}
      </div>

      {selectedIds.length > 0 && (
        <div
          style={{
            maxHeight: 90,
            overflowY: 'auto',
            background: '#f0f4ff',
            border: '1px solid #d0d9f0',
            borderRadius: 6,
            padding: '4px 0',
            marginBottom: 8,
          }}
        >
          {selectedIds.map((id) => {
            const label = labels.find((l) => l.id === id)
            if (!label) return null
            const color = label.color || '#0d6efd'
            return (
              <div
                key={id}
                className="d-flex align-items-center justify-content-between px-2 py-1"
              >
                <div className="d-flex align-items-center gap-2">
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      backgroundColor: color,
                      display: 'inline-block',
                      flexShrink: 0,
                      border: '1.5px solid rgba(0,0,0,0.1)',
                    }}
                  />
                  <span className="small fw-semibold" style={{ color }}>
                    {label.name}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-link text-secondary p-0 d-inline-flex align-items-center justify-content-center"
                  onClick={() => onToggleLabel(id)}
                  title="Bỏ chọn"
                  aria-label="Bỏ chọn nhãn"
                >
                  <X size={14} />
                </button>
              </div>
            )
          })}
        </div>
      )}

      {isCreatingLabel ? (
        <div className="bg-white p-2 rounded-3 border shadow-sm mb-2">
          <div className="d-flex gap-2 align-items-center mb-2">
            <CFormInput
              type="color"
              size="sm"
              className="p-0 border-0 shadow-none"
              style={{ width: 30, height: 30, cursor: 'pointer' }}
              value={newLabelColor}
              onChange={(e) => setNewLabelColor(e.target.value)}
              title="Chọn màu nhãn"
            />
            <span
              className="d-inline-flex align-items-center px-2 py-1 rounded-pill small fw-semibold flex-shrink-0"
              style={{
                backgroundColor: newLabelColor,
                color: '#fff',
                fontSize: '12px',
                minWidth: 48,
                whiteSpace: 'nowrap',
              }}
            >
              {newLabelName || 'Nhãn mới'}
            </span>
            <CFormInput
              size="sm"
              placeholder="Tên nhãn mới..."
              className="border-0 bg-light flex-grow-1"
              value={newLabelName}
              onChange={(e) => setNewLabelName(e.target.value)}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  void handleCreateLabel()
                }
              }}
            />
          </div>
          <div className="d-flex justify-content-end gap-2">
            <CButton
              size="sm"
              color="light"
              className="border text-muted"
              type="button"
              onClick={() => {
                setIsCreatingLabel(false)
                setNewLabelName('')
                setNewLabelColor('#0d6efd')
              }}
            >
              Hủy
            </CButton>
            <CButton
              size="sm"
              color="primary"
              type="button"
              disabled={labelCreating || !newLabelName.trim()}
              onClick={() => void handleCreateLabel()}
            >
              Tạo nhãn
            </CButton>
          </div>
        </div>
      ) : (
        <div
          style={{
            maxHeight: 160,
            overflowY: 'auto',
            background: '#f8f9fa',
            border: '1px solid #dee2e6',
            borderRadius: 6,
            padding: '4px 0',
          }}
        >
          {labels.length === 0 ? (
            <div className="text-muted small px-3 py-1">
              Chưa có nhãn phân loại trong dự án.{' '}
              {onCreateLabel && (
                <span
                  className="text-primary fw-semibold"
                  style={{ cursor: 'pointer' }}
                  onClick={() => setIsCreatingLabel(true)}
                >
                  Tạo ngay
                </span>
              )}
            </div>
          ) : (
            labels.map((label) => {
              const isSelected = selectedIds.includes(label.id)
              const color = label.color || '#0d6efd'
              return (
                <div
                  key={label.id}
                  className="d-flex align-items-center justify-content-between px-3 py-1"
                  style={{
                    cursor: 'pointer',
                    background: isSelected ? `${color}18` : 'transparent',
                    transition: 'background 0.12s',
                  }}
                  onClick={() => onToggleLabel(label.id)}
                  title={isSelected ? 'Bỏ chọn nhãn này' : 'Chọn nhãn này'}
                  onMouseEnter={(e) => {
                    if (!isSelected) e.currentTarget.style.background = '#e9ecef'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = isSelected ? `${color}18` : 'transparent'
                  }}
                >
                  <div className="d-flex align-items-center gap-2">
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        backgroundColor: color,
                        display: 'inline-block',
                        flexShrink: 0,
                        border: '1.5px solid rgba(0,0,0,0.1)',
                      }}
                    />
                    <span className="small fw-semibold" style={{ color }}>
                      {label.name}
                    </span>
                  </div>
                  {isSelected && (
                    <span className="d-inline-flex align-items-center flex-shrink-0" style={{ color }}>
                      <Check size={14} strokeWidth={2.5} />
                    </span>
                  )}
                </div>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
