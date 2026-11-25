import React from 'react'
import ErrorStatusPage from '../../../components/ErrorStatusPage'

interface Page404Props {
  embedded?: boolean
}

const Page404: React.FC<Page404Props> = ({ embedded = false }) => {
  return (
    <ErrorStatusPage
      statusCode={404}
      defaultTitle="Không tìm thấy trang yêu cầu"
      defaultMessage="Trang hoặc tài nguyên bạn đang tìm kiếm không tồn tại, đã bị xóa hoặc bạn không có quyền xem."
      accentColor="warning"
      embedded={embedded}
    />
  )
}

export default Page404
