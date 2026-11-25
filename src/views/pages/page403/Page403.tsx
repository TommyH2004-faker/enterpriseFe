import React from 'react'
import ErrorStatusPage from '../../../components/ErrorStatusPage'

interface Page403Props {
  embedded?: boolean
}

const Page403: React.FC<Page403Props> = ({ embedded = false }) => {
  return (
    <ErrorStatusPage
      statusCode={403}
      defaultTitle="Bạn không có quyền truy cập"
      defaultMessage="Tài khoản của bạn chưa được cấp quyền truy cập trang này hoặc thực hiện thao tác yêu cầu."
      accentColor="danger"
      embedded={embedded}
    />
  )
}

export default Page403
