// src/views/ProjectDetail/tabs/ProjectFiles.tsx

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  CAlert,
  CBadge,
  CButton,
  CCard,
  CCardBody,
  CFormInput,
  CFormLabel,
  CFormSelect,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CSpinner,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import {
  cilCloudDownload,
  cilCloudUpload,
  cilFile,
  cilFolder,
  cilSearch,
  cilTrash,
} from '@coreui/icons'
import toast from 'react-hot-toast'
import AppPagination from 'src/components/common/AppPagination'
import { useClientPagination } from 'src/hooks/usePagination'
import { authStorage } from 'src/services/authStorage'
import attachmentService from 'src/services/attachmentService'
import { taskService } from 'src/services/taskService'
import type { ProjectDetail } from 'src/types/ProjectType/project'
import type { TaskAttachmentResponse } from 'src/types/TaskDetailType/attachment'
import type { TaskDetailResponse } from 'src/types/task'
import { confirmToast } from 'src/utils/confirmToast'

interface ProjectDetailContext {
  project: ProjectDetail | null
}

const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
}

const getExtension = (fileName: string) => {
  const idx = fileName.lastIndexOf('.')
  return idx === -1 ? '' : fileName.slice(idx + 1).toLowerCase()
}

const getTypeBadge = (fileName: string): { label: string; color: string } => {
  const ext = getExtension(fileName)
  if (ext === 'pdf') return { label: 'PDF', color: 'danger' }
  if (['doc', 'docx'].includes(ext)) return { label: 'Word', color: 'primary' }
  if (['xls', 'xlsx', 'csv'].includes(ext)) return { label: 'Excel', color: 'success' }
  if (['ppt', 'pptx'].includes(ext)) return { label: 'Slide', color: 'warning' }
  if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp'].includes(ext)) {
    return { label: 'Ảnh', color: 'info' }
  }
  return { label: ext ? ext.toUpperCase() : 'Tệp', color: 'secondary' }
}

const SAFE_INLINE_CONTENT_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'image/bmp',
])

const MAX_UPLOAD_SIZE = 25 * 1024 * 1024

const ProjectFiles: React.FC = () => {
  const context = useOutletContext<ProjectDetailContext | null>()
  const project = context?.project

  const [files, setFiles] = useState<TaskAttachmentResponse[]>([])
  const [tasks, setTasks] = useState<TaskDetailResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState('')

  const [showUploadModal, setShowUploadModal] = useState(false)
  const [selectedTaskId, setSelectedTaskId] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const currentUserId = authStorage.getCurrentUserId()?.toLowerCase() ?? ''
  const isAdmin = authStorage.isAdmin()
  const isProjectManager =
    Boolean(currentUserId) &&
    (project?.managerId?.toLowerCase() === currentUserId ||
      project?.manager?.id?.toLowerCase() === currentUserId)
  const canManageAllFiles = isAdmin || isProjectManager

  const statusLower = String(project?.status ?? '').toLowerCase()
  const isProjectReadOnly =
    statusLower === 'onhold' || statusLower === 'completed' || statusLower === 'cancelled'

  const loadData = useCallback(async (silent = false) => {
    if (!project?.id) return
    try {
      if (!silent) {
        setLoading(true)
      }
      const [attPage, projectTasks] = await Promise.all([
        attachmentService.getAllAttachments({
          projectId: project.id,
          page: 1,
          pageSize: 100,
          sortBy: 'UploadedAt',
          sortDirection: 'desc',
        }),
        taskService.getTaskByProjectId(project.id).catch(() => [] as TaskDetailResponse[]),
      ])

      setFiles(attPage.items ?? [])
      setTasks(projectTasks ?? [])
      if ((projectTasks ?? []).length > 0) {
        setSelectedTaskId((prev) => prev || projectTasks[0].id)
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể tải danh sách tài liệu dự án.')
      if (!silent) {
        setFiles([])
      }
    } finally {
      if (!silent) {
        setLoading(false)
      }
    }
  }, [project?.id])

  useEffect(() => {
    void loadData(false)
  }, [loadData])

  const taskTitleById = useMemo(() => {
    const map = new Map<string, string>()
    for (const t of tasks) {
      map.set(t.id.toLowerCase(), t.title)
    }
    return map
  }, [tasks])

  const filteredFiles = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    if (!q) return files
    return files.filter((file) => {
      const taskTitle = taskTitleById.get(file.taskId.toLowerCase()) || ''
      return (
        file.originalFileName.toLowerCase().includes(q) ||
        taskTitle.toLowerCase().includes(q)
      )
    })
  }, [files, keyword, taskTitleById])

  const pagination = useClientPagination(filteredFiles, 10)

  const handleDownload = async (file: TaskAttachmentResponse) => {
    try {
      const blob = await attachmentService.getAttachmentContent(file.taskId, file.id)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = file.originalFileName
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể tải tệp về.')
    }
  }

  const handleOpenOrDownload = async (file: TaskAttachmentResponse) => {
    const normalizedType = (file.contentType || '').split(';')[0].trim().toLowerCase()
    if (!SAFE_INLINE_CONTENT_TYPES.has(normalizedType)) {
      await handleDownload(file)
      return
    }
    try {
      const data = await attachmentService.getAttachmentContent(file.taskId, file.id)
      const blobUrl = URL.createObjectURL(new Blob([data], { type: normalizedType }))
      window.open(blobUrl, '_blank', 'noopener,noreferrer')
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể mở tệp. Vui lòng thử tải về.')
    }
  }

  const handleUpload = async () => {
    if (!selectedTaskId) {
      toast.error('Vui lòng chọn công việc để đính kèm tài liệu.')
      return
    }
    if (!selectedFile) {
      toast.error('Vui lòng chọn tệp từ thiết bị của bạn.')
      return
    }
    if (selectedFile.size > MAX_UPLOAD_SIZE) {
      toast.error('Kích thước tệp vượt quá giới hạn tối đa 25MB.')
      return
    }

    try {
      setUploading(true)
      await attachmentService.uploadAttachment(selectedTaskId, { file: selectedFile })
      toast.success(`Đã tải lên tài liệu "${selectedFile.name}".`)
      setSelectedFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      setShowUploadModal(false)
      await loadData(true)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể tải lên tài liệu.')
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (file: TaskAttachmentResponse) => {
    const confirmed = await confirmToast({
      title: 'Xóa tài liệu khỏi dự án?',
      description: `Tệp "${file.originalFileName}" sẽ bị xóa khỏi công việc liên quan.`,
      confirmText: 'Xóa tệp',
      cancelText: 'Hủy',
      variant: 'danger',
    })
    if (!confirmed) return

    try {
      setDeletingId(file.id)
      await attachmentService.deleteAttachment(file.id)
      toast.success(`Đã xóa tài liệu "${file.originalFileName}".`)
      await loadData(true)
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể xóa tài liệu.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div>
      <CCard className="shadow-sm border-0">
        <CCardBody>
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div>
              <h5 className="mb-1 fw-bold">Tài liệu dự án</h5>
              <div className="text-body-secondary small">
                Tổng hợp toàn bộ tệp đính kèm thực tế từ các công việc trong dự án này.
              </div>
            </div>

            <div className="d-flex flex-wrap align-items-center gap-2">
              <div className="position-relative" style={{ minWidth: '220px' }}>
                <CIcon
                  icon={cilSearch}
                  size="sm"
                  className="text-secondary position-absolute"
                  style={{ left: '10px', top: '10px' }}
                />
                <CFormInput
                  size="sm"
                  placeholder="Tìm tên tệp hoặc công việc..."
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  style={{ paddingLeft: '30px' }}
                />
              </div>

              <CBadge color="primary" className="px-3 py-2">
                {filteredFiles.length} Tệp
              </CBadge>

              {!isProjectReadOnly && (
                <CButton
                  color="primary"
                  size="sm"
                  onClick={() => {
                    if (!selectedTaskId && tasks.length > 0) {
                      setSelectedTaskId(tasks[0].id)
                    }
                    setShowUploadModal(true)
                  }}
                >
                  <CIcon icon={cilCloudUpload} className="me-1" /> Tải lên tệp mới
                </CButton>
              )}
            </div>
          </div>

          {loading ? (
            <div className="text-center py-5">
              <CSpinner color="primary" />
              <div className="small text-body-secondary mt-2">Đang tải tài liệu dự án...</div>
            </div>
          ) : filteredFiles.length === 0 ? (
            <div className="text-center py-5 text-body-secondary rounded bg-light">
              <CIcon icon={cilFolder} size="3xl" className="mb-3 text-secondary" />
              <div className="fw-semibold mb-1">
                {keyword.trim()
                  ? 'Không tìm thấy tài liệu phù hợp.'
                  : 'Dự án chưa có tài liệu đính kèm nào.'}
              </div>
              {!keyword.trim() && !isProjectReadOnly && tasks.length > 0 && (
                <div className="small">
                  Nhấn &ldquo;Tải lên tệp mới&rdquo; hoặc đính kèm trực tiếp trong chi tiết công việc.
                </div>
              )}
            </div>
          ) : (
            <CTable align="middle" responsive hover className="mb-0 border">
              <CTableHead color="light">
                <CTableRow>
                  <CTableHeaderCell>Tên tệp</CTableHeaderCell>
                  <CTableHeaderCell>Công việc liên quan</CTableHeaderCell>
                  <CTableHeaderCell>Loại</CTableHeaderCell>
                  <CTableHeaderCell>Kích thước</CTableHeaderCell>
                  <CTableHeaderCell>Ngày tải lên</CTableHeaderCell>
                  <CTableHeaderCell className="text-end">Thao tác</CTableHeaderCell>
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {pagination.pagedItems.map((file) => {
                  const typeBadge = getTypeBadge(file.originalFileName)
                  const taskTitle =
                    taskTitleById.get(file.taskId.toLowerCase()) || 'Công việc trong dự án'
                  const canDelete =
                    !isProjectReadOnly &&
                    (canManageAllFiles ||
                      (Boolean(currentUserId) &&
                        file.uploadedBy?.toLowerCase() === currentUserId))

                  return (
                    <CTableRow key={file.id}>
                      <CTableDataCell className="fw-semibold">
                        <button
                          type="button"
                          onClick={() => void handleOpenOrDownload(file)}
                          className="border-0 bg-transparent p-0 text-start fw-semibold text-primary text-decoration-none d-inline-flex align-items-center gap-2"
                        >
                          <CIcon icon={cilFile} className="text-secondary flex-shrink-0" />
                          <span>{file.originalFileName}</span>
                        </button>
                      </CTableDataCell>
                      <CTableDataCell className="small text-body-secondary">
                        {taskTitle}
                      </CTableDataCell>
                      <CTableDataCell>
                        <CBadge color={typeBadge.color}>{typeBadge.label}</CBadge>
                      </CTableDataCell>
                      <CTableDataCell className="small">{formatBytes(file.fileSize)}</CTableDataCell>
                      <CTableDataCell className="small">
                        {new Date(file.uploadedAt).toLocaleDateString('vi-VN')}
                      </CTableDataCell>
                      <CTableDataCell className="text-end">
                        <CButton
                          size="sm"
                          color="light"
                          className="me-1"
                          onClick={() => void handleDownload(file)}
                          title="Tải xuống"
                        >
                          <CIcon icon={cilCloudDownload} size="sm" />
                        </CButton>
                        {canDelete && (
                          <CButton
                            size="sm"
                            color="danger"
                            variant="ghost"
                            disabled={deletingId === file.id}
                            onClick={() => void handleDelete(file)}
                            title="Xóa tài liệu"
                          >
                            {deletingId === file.id ? (
                              <CSpinner size="sm" />
                            ) : (
                              <CIcon icon={cilTrash} size="sm" />
                            )}
                          </CButton>
                        )}
                      </CTableDataCell>
                    </CTableRow>
                  )
                })}
              </CTableBody>
            </CTable>
          )}

          {filteredFiles.length > 0 && (
            <AppPagination
              page={pagination.page}
              pageSize={pagination.pageSize}
              totalCount={pagination.totalCount}
              totalPages={pagination.totalPages}
              unitLabel="tài liệu"
              className="px-0 pb-0"
              onPageChange={pagination.setPage}
              onPageSizeChange={pagination.setPageSize}
            />
          )}
        </CCardBody>
      </CCard>

      {/* Modal Tải lên tài liệu thật gắn vào công việc trong dự án */}
      <CModal
        visible={showUploadModal}
        onClose={() => !uploading && setShowUploadModal(false)}
        alignment="center"
      >
        <CModalHeader>
          <CModalTitle>Tải lên tài liệu dự án</CModalTitle>
        </CModalHeader>
        <CModalBody>
          {tasks.length === 0 ? (
            <CAlert color="info" className="mb-0">
              Dự án hiện chưa có công việc nào. Vui lòng tạo ít nhất một công việc trước khi tải lên
              tài liệu đính kèm.
            </CAlert>
          ) : (
            <>
              <div className="mb-3">
                <CFormLabel htmlFor="project-file-task-select" className="fw-semibold">
                  Đính kèm vào công việc <span className="text-danger">*</span>
                </CFormLabel>
                <CFormSelect
                  id="project-file-task-select"
                  value={selectedTaskId}
                  disabled={uploading}
                  onChange={(e) => setSelectedTaskId(e.target.value)}
                >
                  <option value="">-- Chọn công việc --</option>
                  {tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </CFormSelect>
              </div>

              <div>
                <CFormLabel htmlFor="project-file-input" className="fw-semibold">
                  Chọn tệp từ thiết bị (tối đa 25MB) <span className="text-danger">*</span>
                </CFormLabel>
                <CFormInput
                  id="project-file-input"
                  ref={fileInputRef}
                  type="file"
                  disabled={uploading}
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.png,.jpg,.jpeg,.gif,.webp,.bmp,.zip,.rar,.7z"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                />
                {selectedFile && (
                  <div className="small text-body-secondary mt-2">
                    Đã chọn: <strong>{selectedFile.name}</strong> ({formatBytes(selectedFile.size)})
                  </div>
                )}
              </div>
            </>
          )}
        </CModalBody>
        <CModalFooter>
          <CButton
            color="light"
            disabled={uploading}
            onClick={() => setShowUploadModal(false)}
          >
            Hủy
          </CButton>
          {tasks.length > 0 && (
            <CButton
              color="primary"
              disabled={uploading || !selectedTaskId || !selectedFile}
              onClick={() => void handleUpload()}
            >
              {uploading ? <CSpinner size="sm" /> : 'Tải lên'}
            </CButton>
          )}
        </CModalFooter>
      </CModal>
    </div>
  )
}

export default ProjectFiles
