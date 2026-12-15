import React, { useState } from 'react'
import {
  CBadge,
  CButton,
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
import { cilCloudDownload, cilCloudUpload, cilWarning, cilCheckCircle } from '@coreui/icons'
import toast from 'react-hot-toast'
import { employeeService } from 'src/services/employeeService'
import { BulkImportResultDto } from 'src/types/Employee'

interface ImportEmployeeModalProps {
  visible: boolean
  onClose: () => void
  onSuccess: () => void
}

export const ImportEmployeeModal: React.FC<ImportEmployeeModalProps> = ({
  visible,
  onClose,
  onSuccess,
}) => {
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [downloadingTemplate, setDownloadingTemplate] = useState(false)
  const [result, setResult] = useState<BulkImportResultDto | null>(null)

  const handleDownloadTemplate = async () => {
    try {
      setDownloadingTemplate(true)
      const blob = await employeeService.downloadImportTemplate()
      const url = window.URL.createObjectURL(new Blob([blob]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', 'Template_NhanVien.csv')
      document.body.appendChild(link)
      link.click()
      link.parentNode?.removeChild(link)
      window.URL.revokeObjectURL(url)
      toast.success('Đã tải xuống file mẫu thành công')
    } catch (err: any) {
      toast.error('Không thể tải file mẫu. Vui lòng thử lại.')
    } finally {
      setDownloadingTemplate(false)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0])
      setResult(null)
    }
  }

  const handleUpload = async () => {
    if (!file) {
      toast.error('Vui lòng chọn file dữ liệu để tải lên.')
      return
    }

    try {
      setLoading(true)
      const res = await employeeService.bulkImport(file)
      setResult(res)

      if (res.successCount > 0) {
        toast.success(`Đã thêm thành công ${res.successCount} nhân viên!`)
        onSuccess()
      }
      if (res.failedCount > 0) {
        toast.error(`Có ${res.failedCount} dòng bị lỗi, vui lòng kiểm tra chi tiết bên dưới.`)
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Có lỗi xảy ra khi tải dữ liệu lên.')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setFile(null)
    setResult(null)
    onClose()
  }

  return (
    <CModal visible={visible} onClose={handleReset} size="lg" alignment="center" backdrop="static">
      <CModalHeader>
        <CModalTitle className="d-flex align-items-center gap-2">
          <CIcon icon={cilCloudUpload} className="text-primary" />
          <span>Nhập hàng loạt nhân viên (Excel / CSV)</span>
        </CModalTitle>
      </CModalHeader>

      <CModalBody>
        <div className="alert alert-info py-2 px-3 small d-flex justify-content-between align-items-center mb-3">
          <div>
            <strong>Hướng dẫn:</strong> Tải file mẫu 6 cột theo đúng thứ tự: Mã nhân viên, Họ tên,
            Email, Số điện thoại, Mã phòng ban, Mã chức vụ. Hệ thống tự động tạo tài khoản và phân
            quyền mặc định.
          </div>
          <CButton
            color="light"
            size="sm"
            className="text-nowrap ms-2 border"
            onClick={handleDownloadTemplate}
            disabled={downloadingTemplate}
          >
            {downloadingTemplate ? (
              <CSpinner size="sm" className="me-1" />
            ) : (
              <CIcon icon={cilCloudDownload} className="me-1" />
            )}
            Tải file mẫu
          </CButton>
        </div>

        <div className="mb-3">
          <label className="form-label fw-semibold">Chọn file dữ liệu (.csv, .xlsx)</label>
          <input
            type="file"
            className="form-control"
            accept=".csv, .xlsx"
            onChange={handleFileChange}
            disabled={loading}
          />
          {file && (
            <div className="form-text text-success mt-1">
              Đã chọn: <strong>{file.name}</strong> ({(file.size / 1024).toFixed(1)} KB)
            </div>
          )}
        </div>

        {result && (
          <div className="mt-4 pt-3 border-top">
            <h6 className="fw-bold mb-3 d-flex align-items-center gap-2">
              <span>Kết quả xử lý:</span>
              <CBadge color="secondary">Tổng: {result.totalRows}</CBadge>
              <CBadge color="success">Thành công: {result.successCount}</CBadge>
              {result.failedCount > 0 && <CBadge color="danger">Lỗi: {result.failedCount}</CBadge>}
            </h6>

            {result.errors.length > 0 && (
              <div className="table-responsive" style={{ maxHeight: '240px', overflowY: 'auto' }}>
                <CTable small hover bordered className="mb-0">
                  <CTableHead color="light">
                    <CTableRow>
                      <CTableHeaderCell style={{ width: '80px' }}>Dòng</CTableHeaderCell>
                      <CTableHeaderCell style={{ width: '160px' }}>Mã / Email</CTableHeaderCell>
                      <CTableHeaderCell>Lý do lỗi</CTableHeaderCell>
                    </CTableRow>
                  </CTableHead>
                  <CTableBody>
                    {result.errors.map((err, idx) => (
                      <CTableRow key={idx} className="table-danger">
                        <CTableDataCell className="fw-semibold text-center">#{err.rowNumber}</CTableDataCell>
                        <CTableDataCell>
                          <code>{err.identifier || 'N/A'}</code>
                        </CTableDataCell>
                        <CTableDataCell className="text-danger small">{err.reason}</CTableDataCell>
                      </CTableRow>
                    ))}
                  </CTableBody>
                </CTable>
              </div>
            )}
          </div>
        )}
      </CModalBody>

      <CModalFooter>
        <CButton color="secondary" variant="ghost" onClick={handleReset} disabled={loading}>
          Đóng
        </CButton>
        <CButton color="primary" onClick={handleUpload} disabled={!file || loading}>
          {loading && <CSpinner size="sm" className="me-2" />}
          Bắt đầu nhập dữ liệu
        </CButton>
      </CModalFooter>
    </CModal>
  )
}
export default ImportEmployeeModal
