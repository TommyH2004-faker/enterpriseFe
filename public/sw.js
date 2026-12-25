self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('push', (event) => {
  let data = {}
  if (event.data) {
    try {
      data = event.data.json()
    } catch {
      data = { title: 'Enterprise Task Management', body: event.data.text() }
    }
  }

  const title = data.title || 'Enterprise Task Management'
  const body = data.body || data.message || 'Bạn có thông báo công việc mới.'
  const url = data.url || '/notifications'
  const tag = data.tag || (data.notificationId ? `notif-${data.notificationId}` : 'etm-general')

  const options = {
    body,
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    tag,
    renotify: true,
    data: {
      url,
      notificationId: data.notificationId || null,
    },
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Tránh trùng với Toast SignalR khi người dùng đang mở và nhìn trực tiếp tab ứng dụng
      const hasFocusedAppTab = clientList.some(
        (client) =>
          client.url.startsWith(self.location.origin) &&
          client.visibilityState === 'visible' &&
          client.focused,
      )
      if (hasFocusedAppTab) {
        return undefined
      }
      return self.registration.showNotification(title, options)
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const rawUrl = event.notification.data?.url || '/notifications'
  let targetUrl = new URL('/notifications', self.location.origin).href
  try {
    const parsedUrl = new URL(rawUrl, self.location.origin)
    if (parsedUrl.origin === self.location.origin) {
      targetUrl = parsedUrl.href
    }
  } catch {
    // Giữ fallback '/notifications' cùng origin
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (clientList) => {
      for (const client of clientList) {
        if (client.url === targetUrl && 'focus' in client) {
          return client.focus()
        }
      }

      // Nếu đang có tab của app mở, focus tab đó và điều hướng sang URL đích
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          await client.focus()
          if ('navigate' in client) {
            return client.navigate(targetUrl)
          }
          return client
        }
      }

      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl)
      }
      return undefined
    }),
  )
})
