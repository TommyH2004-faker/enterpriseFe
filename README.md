<div align="center">

# MH Work — Frontend Web (Enterprise Task Management)

**Giao diện web quản lý tổ chức, dự án, bảng Kanban thời gian thực, báo cáo trực quan & giám sát hệ thống**

<p>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5%2B-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/CoreUI-5-321FDB?style=for-the-badge" alt="CoreUI 5" />
  <img src="https://img.shields.io/badge/SignalR-Realtime-0078D4?style=for-the-badge&logo=microsoft&logoColor=white" alt="SignalR" />
  <img src="https://img.shields.io/badge/Chart.js-4.5-FF6384?style=for-the-badge&logo=chartdotjs&logoColor=white" alt="Chart.js" />
  <img src="https://img.shields.io/badge/Deploy-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel" />
</p>

<p>
  <a href="#-tính-năng-trên-giao-diện">Tính năng</a> •
  <a href="#-kiến-trúc-frontend">Kiến trúc</a> •
  <a href="#-cài-đặt--chạy-local">Chạy Local</a> •
  <a href="#-vai-trò--phạm-vi-truy-cập">Phân quyền</a> •
  <a href="https://github.com/TommyH2004-faker/managementBe">Backend Repo</a>
</p>

</div>

---

## ✨ Giới thiệu

**MH Work Frontend** là ứng dụng Single Page Application (SPA) xây dựng bằng **React 19 + TypeScript + Vite**, triển khai tự động trên **Vercel**. Ứng dụng kết nối trực tiếp với [MH Work Backend API](https://github.com/TommyH2004-faker/managementBe) qua REST HTTPS và SignalR WebSocket, hỗ trợ trải nghiệm mượt mà không nháy trang, chống trùng thông báo toàn cục, thông báo đẩy Web Push và giao diện quản trị trực quan cho doanh nghiệp vừa và nhỏ (SME).

---

## 🚀 Tính năng trên giao diện

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>📊 Tổng quan, Báo cáo &amp; Giám sát</h3>
      <ul>
        <li><strong>Dashboard (<code>/dashboard</code>)</strong> theo vai trò người dùng.</li>
        <li><strong>Báo cáo (<code>/reports</code>)</strong>: biểu đồ Chart.js 4 tab (Tổng quan, Dự án, Nhân viên, Phòng ban), lọc động, xuất <code>.xlsx</code> / <code>.csv</code> và in PDF A4 ngang kèm biểu đồ.</li>
        <li><strong>Giám sát hệ thống (<code>/system-monitor</code> — <code>SUPER_ADMIN</code>)</strong>: theo dõi RAM, ổ đĩa VPS, kho dữ liệu, sao lưu tự động (Backblaze B2), kết nối dịch vụ (Grafana Cloud, Gmail, Cloudinary, Gemini, Web Push), biểu đồ realtime và bảng sự cố có phân trang + tìm kiếm.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>📋 Dự án, Kanban &amp; Lịch</h3>
      <ul>
        <li>Quản lý dự án (<code>/projects</code>) và Chi tiết dự án (Tổng quan, Kanban, Danh sách công việc, Thành viên, Tệp, Cài đặt).</li>
        <li><strong>Kanban 4 cột</strong> kéo thả thời gian thực (SignalR), lọc việc cá nhân, cảnh báo quá hạn theo giờ Việt Nam (UTC+7), luồng duyệt <code>Review → Done</code> và Chi tiết công việc (Checklist, Nhãn, Bình luận <code>@mention</code>, Tệp, Worklog, Người theo dõi).</li>
        <li><strong>Lịch công việc (<code>/calendar</code>)</strong>: 4 chế độ (Tháng, Tuần, Danh sách, Tải nhân sự), kéo thả dời hạn và gửi nhắc hạn.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>👥 Tổ chức, Phân quyền &amp; Bảo mật</h3>
      <ul>
        <li>Phòng ban (<code>/departments</code>), Nhân viên &amp; Chức vụ (<code>/employees</code>, <code>/positionuser</code>), duyệt tài khoản chờ, nhập CSV.</li>
        <li>Vai trò (<code>/roles</code>), Danh mục quyền (<code>/permissions</code>), Người dùng (<code>/users</code>) hỗ trợ sửa vai trò, xóa mềm &amp; mở lại tài khoản.</li>
        <li>Xác thực an toàn: Access Token lưu trong RAM, Refresh Token <code>HttpOnly Cookie</code>, đồng bộ đa tab, gửi lại link kích hoạt (<code>/resend-verification</code>) và quản lý phiên theo thiết bị (<code>/sessions</code>).</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>💬 Giao tiếp, Thông báo &amp; Trợ lý AI</h3>
      <ul>
        <li>Chat nội bộ 1-1 &amp; nhóm thời gian thực (<code>/messages</code>), đính kèm tệp, thả cảm xúc.</li>
        <li>Trung tâm thông báo (<code>/notifications</code>), chuông realtime, cài đặt Email &amp; Web Push (<code>/settings</code>), và cơ chế chống trùng toast toàn cục (<code>toastDedupe</code>).</li>
        <li>Trợ lý AI: hỏi đáp theo phạm vi quyền, tạo việc nhanh, phân rã checklist, tóm tắt thảo luận, dự báo rủi ro dự án và tổng hợp lịch.</li>
        <li>Nhật ký hoạt động (<code>/activities</code>), Kiểm toán (<code>/audit</code>) và Thùng rác (<code>/recycle-bin</code>).</li>
      </ul>
    </td>
  </tr>
</table>

---

## 🏗️ Kiến trúc Frontend

```mermaid
flowchart TD
    Views["Views & Components<br/>(src/views · src/components · src/layout)"]
    Routes["Route Guards<br/>(ProtectedRoute · RBAC Permissions)"]
    Hooks["Custom Hooks<br/>(SignalR Realtime · Silent Reload · Web Push)"]
    Services["API & Services<br/>(src/services · authStorage in RAM)"]
    Axios["Axios Client & Interceptors<br/>(Auto Refresh · toastDedupe)"]
    SignalR["SignalR Client<br/>(@microsoft/signalr → /hubs/chat)"]
    SW["Service Worker<br/>(public/sw.js · Web Push)"]
    BE["MH Work Backend API<br/>(.NET 10 + PostgreSQL 16)"]

    Routes --> Views
    Views --> Hooks
    Views --> Services
    Hooks --> Services
    Hooks --> SignalR
    Services --> Axios
    Axios -- "HTTPS + Bearer JWT (RAM) + HttpOnly Cookie" --> BE
    SignalR -- "WebSocket" --> BE
    SW -- "Push Event" --> Views
```

<details>
<summary><strong>📁 Xem cấu trúc thư mục mã nguồn</strong></summary>

```text
FeManagement/
├── public/               # Tài nguyên tĩnh, manifest.json, sw.js (Service Worker Web Push)
├── src/
│   ├── api/              # axiosClient.ts (interceptors + auto refresh) và các module gọi API
│   ├── components/       # Thành phần dùng chung (AppPagination, ToastAlert, ...)
│   ├── config/           # env.ts (đọc VITE_API_BASE_URL và dựng CHAT_HUB_URL)
│   ├── constants/        # Nhãn trạng thái, metadata phân quyền RBAC
│   ├── hooks/            # Custom hooks (SignalR, phân trang client, tải lại ngầm, Web Push)
│   ├── layout/           # Khung bố cục chính (Sidebar, Header, Footer)
│   ├── routes/           # ProtectedRoute.tsx (khôi phục phiên F5, kiểm tra đổi mật khẩu)
│   ├── scss/             # Style toàn cục và tùy biến CoreUI
│   ├── services/         # authStorage.ts (Access Token RAM, đồng bộ đa tab) & services gọi API
│   ├── types/            # Định nghĩa kiểu TypeScript
│   ├── utils/            # Chuẩn hóa lỗi API, toastDedupe.ts, tính quá hạn UTC+7
│   ├── views/            # Toàn bộ màn hình chức năng (Dashboard, Reports, SystemMonitor, Kanban, ...)
│   ├── App.tsx           # Định nghĩa route public/private & Toaster
│   └── routes.ts         # Cấu hình danh sách route nội bộ và quyền/vai trò truy cập
├── vercel.json           # Cấu hình rewrite SPA và security headers trên Vercel
└── vite.config.ts
```

</details>

---

## 🧰 Công nghệ & Phiên bản

| Nhóm | Công nghệ & Phiên bản |
|---|---|
| **Core & Build** | `react` `^19.2.4`, `react-dom` `^19.2.4`, `typescript` `^7.0.2`, `vite` `^8.0.3`, `@vitejs/plugin-react` `^6.0.1` |
| **Điều hướng & Trạng thái** | `react-router-dom` `^7.13.2`, `redux` `5.0.1`, `react-redux` `^9.2.0` |
| **UI & Biểu tượng** | `@coreui/react` `^5.13.0`, `@coreui/coreui` `^5.6.1`, `sass` `^1.98.0`, `lucide-react` `^1.24.0`, `framer-motion` `^12.42.2`, `react-hot-toast` `^2.6.0` |
| **API & Realtime** | `axios` `^1.19.0`, `@microsoft/signalr` `^10.0.11` |
| **Kanban, Biểu đồ & Nội dung** | `@hello-pangea/dnd` `^18.0.1`, `chart.js` `^4.5.1`, `@coreui/react-chartjs` `^3.0.0`, `date-fns` `^4.4.0`, `react-markdown` `^10.1.0`, `remark-gfm` `^4.0.1` |

---

## ⚙️ Cài đặt & Chạy Local

### Yêu cầu
- **Node.js ≥ 20** và **npm**
- **Backend API** (`managementBe`) đang chạy tại `http://localhost:5000` (có cấu hình `Cors:AllowedOrigins` chứa `http://localhost:5173`).

### Biến môi trường (`.env.local` — tùy chọn)

```env
VITE_API_BASE_URL=http://localhost:5000
# Tùy chọn: gắn link mở nhanh Grafana Cloud trong trang Giám sát hệ thống (/system-monitor)
VITE_GRAFANA_URL=https://YOUR_STACK.grafana.net
```

### Lệnh chạy & kiểm tra

```bash
# Cài thư viện và chạy dev server (http://localhost:5173)
npm install
npm start

# Kiểm tra kiểu TypeScript
npx tsc --noEmit

# Build bản production (dist/)
npm run build
```

---

## 👥 Vai trò & Phạm vi truy cập

| Vai trò | Phạm vi trên giao diện |
|---|---|
| `SUPER_ADMIN` | Toàn bộ màn hình quản trị, **Giám sát hệ thống (`/system-monitor`)**, Báo cáo toàn hệ thống, Kiểm toán, Quản lý phiên, Thùng rác và mọi Dự án. |
| `ORG_ADMIN` | Quản trị tổ chức, phòng ban, nhân sự, dự án, báo cáo toàn tổ chức và quản lý phiên đăng nhập. |
| `HR` | Quản lý Nhân viên, duyệt tài khoản chờ, xem chức vụ và danh sách người dùng. |
| `EMPLOYEE` | Dashboard cá nhân, Dự án/Công việc được giao, Lịch, Chat, Thông báo và Cài đặt cá nhân. |
| **Trưởng phòng / Phó phòng** *(ngữ cảnh phòng ban)* | Mở thêm Phòng ban, Nhân sự, Báo cáo trong phạm vi phụ trách và khởi tạo dự án của phòng. |
| **PM / Thành viên / Chỉ xem** *(ngữ cảnh dự án)* | PM điều hành dự án, xem báo cáo dự án và duyệt công việc; Thành viên thao tác việc được giao; Viewer chỉ xem. |

---

## 🔗 Liên kết

- **Backend API Repository:** [TommyH2004-faker/managementBe](https://github.com/TommyH2004-faker/managementBe)
