import React from 'react'
import { CCard, CCardBody } from '@coreui/react'
import { useNotifications } from './hooks/useNotifications'
import { NotificationHeader } from './components/NotificationHeader'
import { NotificationStats } from './components/NotificationStats'
import { NotificationTabs } from './components/NotificationTabs'
import { NotificationFilters } from './components/NotificationFilters'
import { NotificationList } from './components/NotificationList'
import AppPagination from 'src/components/common/AppPagination'
import './NotificationPage.css'

const NotificationPage: React.FC = () => {
  const {
    tab,
    filteredItems,
    total,
    page,
    pageSize,
    loading,
    error,
    unread,
    totalUnreadAll,
    search,
    statusFilter,
    typeFilter,
    soundOn,
    actionLoading,
    totalPages,
    startItemIndex,
    endItemIndex,
    hasActiveFilters,
    setSearch,
    setStatusFilter,
    setTypeFilter,
    setPage,
    setPageSize,
    handleTabChange,
    handleItemClick,
    handleMarkSingle,
    handleMarkAll,
    toggleSound,
    clearFilters,
    reload,
  } = useNotifications()

  return (
    <div className="notification-center pb-5">
      {/* 1. Page Header & Global Actions */}
      <NotificationHeader
        totalUnreadAll={totalUnreadAll}
        soundOn={soundOn}
        loading={loading}
        actionLoading={actionLoading}
        currentTabUnread={unread[tab]}
        onToggleSound={toggleSound}
        onReload={reload}
        onMarkAll={() => void handleMarkAll()}
      />

      {/* 2. Metric & Status Cards */}
      <NotificationStats
        totalUnreadAll={totalUnreadAll}
        unread={unread}
        total={total}
        tab={tab}
      />

      {/* 3. Main Center Card with Tabs, Filters, List, and Pagination */}
      <CCard className="border-0 shadow-sm rounded-4 overflow-hidden mb-4">
        {/* Navigation Tabs */}
        <NotificationTabs
          tab={tab}
          unread={unread}
          total={total}
          startItemIndex={startItemIndex}
          endItemIndex={endItemIndex}
          onTabChange={handleTabChange}
        />

        {/* Toolbar & Filters */}
        <NotificationFilters
          tab={tab}
          search={search}
          statusFilter={statusFilter}
          typeFilter={typeFilter}
          pageSize={pageSize}
          onSearchChange={setSearch}
          onStatusFilterChange={setStatusFilter}
          onTypeFilterChange={setTypeFilter}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize)
            setPage(1)
          }}
        />

        {/* Notification List Content */}
        <CCardBody className="p-3">
          <NotificationList
            loading={loading}
            error={error}
            items={filteredItems}
            tab={tab}
            hasActiveFilters={hasActiveFilters}
            actionLoading={actionLoading}
            onRetry={reload}
            onClearFilters={clearFilters}
            onItemClick={(item) => void handleItemClick(item)}
            onMarkSingle={(e, item) => void handleMarkSingle(e, item)}
          />

          {/* Pagination Controls */}
          {!loading && (
            <AppPagination
              page={page}
              pageSize={pageSize}
              totalCount={total}
              totalPages={totalPages}
              unitLabel="thông báo"
              loading={loading}
              className="px-0 pb-0 mt-3"
              onPageChange={setPage}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize)
                setPage(1)
              }}
            />
          )}
        </CCardBody>
      </CCard>
    </div>
  )
}

export default NotificationPage
