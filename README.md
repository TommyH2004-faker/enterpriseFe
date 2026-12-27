# MH Work — Frontend Web (Enterprise Task Management)

**MH Work** là ứng dụng web quản lý tổ chức, dự án và công việc nội bộ dành cho doanh nghiệp vừa và nhỏ. Kho mã nguồn này chứa phần **Frontend (React + TypeScript + Vite)** cung cấp giao diện bảng Kanban thời gian thực, lịch công việc, chat nội bộ, trung tâm thông báo, báo cáo và trợ lý AI kết nối tới Backend API.

---

## 1. Chức năng chính

Các màn hình và luồng dưới đây đã kết nối và chạy đầy đủ với Backend API:

- Đăng nhập, đăng ký (khi Backend bật), xác thực email, gửi lại liên kết xác thực (`/resend-verification`), quên/đặt lại mật khẩu, đổi mật khẩu và quản lý phiên đăng nhập theo thiết bị (`/sessions`).
- Quản lý Phòng ban (`/departments`), Nhân viên & Chức vụ (`/employees`, `/positionuser`), duyệt tài khoản chờ và nhập danh sách nhân viên từ CSV.
- Quản lý Vai trò (`/roles`), Danh mục quyền (`/permissions`) và gán vai trò/trạng thái người dùng (`/users`).
- Danh sách dự án (`/projects`) và Chi tiết dự án (`/projects/:projectId`) gồm các tab: Tổng quan, Kanban, Danh sách công việc, Thành viên (có chuyển giao Quản lý dự án), Tệp và Cài đặt.
- Bảng Kanban 4 cột kéo thả thời gian thực (SignalR), lọc việc cá nhân, cảnh báo quá hạn theo giờ Việt Nam (UTC+7), luồng duyệt `Review → Done` và hộp thoại Chi tiết công việc (Checklist, Nhãn, Bình luận `@mention`, Tệp đính kèm, Worklog, Người theo dõi).
- Lịch công việc (`/calendar`) với 4 chế độ xem (Tháng, Tuần, Danh sách, Phân bổ tải nhân sự), kéo thả dời hạn và gửi nhắc hạn.
- Nhắn tin nội bộ thời gian thực (`/messages`: chat 1-1, chat nhóm, đính kèm tệp, thả cảm xúc) và Trung tâm thông báo (`/notifications`, chuông realtime, cài đặt Email & Web Push tại `/settings`).
- Dashboard tổng quan theo vai trò (`/dashboard`) và Báo cáo biểu đồ + bảng tiến độ dự án, hiệu suất nhân viên, phòng ban (`/reports`, hỗ trợ lọc và xuất `.xlsx`/`.csv`/in PDF A4 ngang).
- Nhật ký hoạt động (`/activities`), Nhật ký kiểm toán (`/audit`) và Thùng rác khôi phục/xóa vĩnh viễn (`/recycle-bin`).
- Trợ lý AI tích hợp: hộp thoại hỏi đáp theo phạm vi quyền, tạo công việc nhanh, phân rã checklist, tóm tắt thảo luận, dự báo rủi ro dự án và tổng hợp lịch công việc.

---

## 2. Công nghệ và phiên bản

Lấy trực tiếp từ `package.json`:

| Nhóm | Công nghệ & Phiên bản |
|---|---|
| Core & Build | `react` `^19.2.4`, `react-dom` `^19.2.4`, `typescript` `^7.0.2`, `vite` `^8.0.3`, `@vitejs/plugin-react` `^6.0.1` |
| Điều hướng & Trạng thái | `react-router-dom` `^7.13.2`, `redux` `5.0.1`, `react-redux` `^9.2.0` |
| Giao diện & Biểu tượng | `@coreui/react` `^5.13.0`, `@coreui/coreui` `^5.6.1`, `sass` `^1.98.0`, `lucide-react` `^1.24.0`, `framer-motion` `^12.42.2`, `react-hot-toast` `^2.6.0` |
| Kết nối API & Realtime | `axios` `^1.19.0`, `@microsoft/signalr` `^10.0.11` |
| Kanban, Biểu đồ & Nội dung | `@hello-pangea/dnd` `^18.0.1`, `chart.js` `^4.5.1`, `@coreui/react-chartjs` `^3.0.0`, `date-fns` `^4.4.0`, `react-markdown` `^10.1.0`, `remark-gfm` `^4.0.1` |
| Định dạng mã nguồn | `eslint` `^9.39.2`, `prettier` `^3.8.1` |

---

## 3. Kiến trúc và cấu trúc thư mục

```mermaid
flowchart TD
    Views["Views & Components (src/views, src/components, src/layout)"]
    Routes["Route Guards (src/routes/ProtectedRoute.tsx, src/routes.ts)"]
    Hooks["Custom Hooks (src/hooks: Realtime, Silent Reload, Web Push)"]
    Services["API & Services (src/api/*, src/services/authStorage.ts)"]
    Axios["Axios Client & Interceptors (src/api/axiosClient.ts)"]
    SignalR["SignalR Client (@microsoft/signalr -> /hubs/chat)"]
    SW["Service Worker (public/sw.js - Web Push)"]
    BE["Backend API (.NET 10 + PostgreSQL)"]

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

```text
FeManagement/
├── public/               # Tài nguyên tĩnh, manifest.json, sw.js (Service Worker Web Push)
├── src/
│   ├── api/              # axiosClient.ts (interceptors + auto refresh) và các module gọi API
│   ├── components/       # Thành phần giao diện dùng chung
│   ├── config/           # env.ts (đọc VITE_API_BASE_URL và dựng CHAT_HUB_URL)
│   ├── constants/        # Hằng số giao diện, nhãn trạng thái
│   ├── hooks/            # Custom hooks (kết nối SignalR, tải lại ngầm, hỏi quyền thông báo)
│   ├── layout/           # Khung bố cục chính (Sidebar, Header, Footer)
│   ├── routes/           # ProtectedRoute.tsx (khôi phục phiên F5, kiểm tra đổi mật khẩu)
│   ├── scss/             # Style toàn cục và tùy biến CoreUI
│   ├── services/         # authStorage.ts (lưu Access Token trong RAM, đồng bộ đa tab) & nghiệp vụ client
│   ├── types/            # Định nghĩa kiểu TypeScript
│   ├── utils/            # Chuẩn hóa lỗi API, tính quá hạn UTC+7, hàm tiện ích
│   ├── views/            # Toàn bộ trang chức năng (Dashboard, Projects, Kanban, Calendar, Messages, ...)
│   ├── App.tsx           # Định nghĩa route public/private
│   └── routes.ts         # Cấu hình danh sách route nội bộ và quyền/vai trò truy cập
├── index.html
├── package.json
├── tsconfig.json
├── vercel.json           # Cấu hình rewrite SPA và security headers trên Vercel
└── vite.config.ts
```

---

## 4. Chạy dự án trên máy local

### Yêu cầu cài đặt
- **Node.js** 20 trở lên và **npm** (đã kiểm tra trên Node `v20.19.5`, npm `10.8.2`).
- **Backend API** (`managementBe`) đang chạy (xem hướng dẫn chạy Backend bên dưới hoặc trong repo Backend).

### Biến cấu hình

Tạo file `.env.local` ở thư mục gốc của repo (được `.gitignore` bỏ qua). **Giá trị dưới đây chỉ là cấu hình mẫu khi chạy local:**

```env
VITE_API_BASE_URL=http://localhost:5000
```

- File `src/config/env.ts` đọc `VITE_API_BASE_URL` cho cả Axios REST API và tự suy ra URL kết nối SignalR Hub (`/hubs/chat`).
- Nếu không tạo `.env.local`, `src/config/env.ts` sẽ dùng URL mặc định đã khai báo sẵn trong mã nguồn.

### Cơ sở dữ liệu & chạy Backend đi kèm

Frontend không kết nối trực tiếp cơ sở dữ liệu; cần chạy repo Backend (`managementBe`) trước (PostgreSQL 16 + .NET 10, Backend tự áp dụng EF Core Migrations khi khởi động):

```bash
# Chạy tại thư mục repo Backend
dotnet run --project EnterpriseTaskManagement.API --launch-profile http
```

### Lệnh chạy Frontend

```bash
npm install
npm start
```
- Ứng dụng chạy bằng Vite dev server (mặc định tại `http://localhost:5173`).
- Đảm bảo `Cors:AllowedOrigins` ở Backend có chứa `http://localhost:5173` để trình duyệt gửi được cookie `refresh_token`.

### Lệnh kiểm tra & build

```bash
# Kiểm tra kiểu TypeScript
npx tsc --noEmit

# Build bản production (xuất ra thư mục dist/)
npm run build

# Xem trước bản build production cục bộ
npm run serve
```

---

## 5. Vai trò người dùng và quyền chính

Giao diện tự ẩn/hiện menu, nút thao tác và bảo vệ route dựa trên vai trò và danh sách quyền Backend trả về sau khi đăng nhập/refresh:

| Vai trò | Phạm vi trên giao diện |
|---|---|
| `SUPER_ADMIN` | Truy cập toàn bộ màn hình quản trị (Phòng ban, Nhân viên, Vai trò, Quyền, Người dùng, Nhật ký kiểm toán, Quản lý phiên, Báo cáo, Thùng rác và mọi Dự án). |
| `ORG_ADMIN` | Quản trị tổ chức, phòng ban, nhân sự, dự án, báo cáo và quản lý phiên đăng nhập. |
| `HR` | Quản lý Nhân viên, duyệt tài khoản chờ, xem chức vụ và danh sách người dùng. |
| `EMPLOYEE` | Xem Dashboard cá nhân, Dự án/Công việc được giao, Lịch, Chat, Thông báo và Cài đặt cá nhân. |
| **Trưởng phòng / Phó phòng** *(ngữ cảnh phòng ban)* | Mở thêm màn hình Phòng ban/Nhân sự trong phạm vi phụ trách và khởi tạo dự án của phòng. |
| **PM / Thành viên / Chỉ xem (Viewer)** *(ngữ cảnh dự án)* | PM điều hành dự án và duyệt công việc; Thành viên thao tác trên việc được giao; Viewer chỉ có chế độ xem. |

---

## 6. Hạn chế đã biết

- **Quản lý người dùng (`/users`):** giao diện còn nút tạo mới và xóa người dùng nhưng Backend hiện chưa có 2 endpoint này (hiện tạo tài khoản nhân sự qua trang Nhân viên `/employees`).
- **Sửa quyền trực tiếp từ form người dùng:** thay đổi tập quyền của vai trò cần thực hiện tại trang Vai trò (`/roles`).
- **Task Dependency:** chưa có giao diện quản lý quan hệ phụ thuộc giữa các công việc.
- **Lint & Test tự động ở Frontend:** repo hiện chưa có bộ test tự động (dùng `npx tsc --noEmit` và `npm run build` để kiểm tra); lệnh `npm run lint` hiện lỗi do ESLint 9 chưa có file cấu hình `eslint.config.*`.

---

## 7. Liên kết liên quan

- **Kho mã nguồn Backend:** [TommyH2004-faker/managementBe](https://github.com/TommyH2004-faker/managementBe)
- **Tài liệu kỹ thuật & nghiệp vụ (nằm trong kho Backend):**
  - `docs/HIEU_HE_THONG.md` — Bản đồ kiến trúc và hướng dẫn tự debug từng luồng.
  - `docs/THAY_DOI.md` — Nhật ký đối chiếu mã nguồn và tài liệu.
  - `docs/KE_HOACH_TEST_PRODUCTION.md` — Kế hoạch kiểm thử các phân hệ sau triển khai.
  - `TAI_LIEU_NGHIEP_VU.md` — Đặc tả nghiệp vụ đầy đủ.
  - `DEPLOYMENT_GUIDE.md` — Hướng dẫn triển khai hệ thống.
