import React from 'react'
import ErrorStatusPage from '../../../components/ErrorStatusPage'

interface Page500Props {
  embedded?: boolean
}

const Page500: React.FC<Page500Props> = ({ embedded = false }) => {
  return (
    <ErrorStatusPage
      statusCode={500}
      defaultTitle="Hệ thống gặp sự cố máy chủ"
      defaultMessage="Máy chủ gặp lỗi nội bộ khi xử lý yêu cầu của bạn. Vui lòng thử tải lại trang hoặc quay về Dashboard."
      accentColor="danger"
      embedded={embedded}
      showReload
    />
  )
}

export default Page500
