import React from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import 'core-js'

import App from './App'
import store from './store'
import { installToastDedupe } from './utils/toastDedupe'

installToastDedupe()

// Tự động tải lại trang 1 lần khi Vite không tìm thấy file chunk cũ sau khi deploy bản mới
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault()
  const key = 'etm_chunk_reload_at'
  try {
    const last = Number(sessionStorage.getItem(key) || '0')
    if (Date.now() - last < 15_000) return
    sessionStorage.setItem(key, String(Date.now()))
  } catch {
    // Bỏ qua nếu trình duyệt chặn storage
  }
  window.location.reload()
})

createRoot(document.getElementById('root')!).render(
  <Provider store={store}>
    <App />
  </Provider>,
)
