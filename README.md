# CinePulse — Frontend Web (`FE_Cinema`)

Ứng dụng Web SPA cho nền tảng đặt vé xem phim, quầy bán vé POS, soát vé QR và bảng điều khiển quản trị chuỗi rạp chiếu phim **CinePulse**, xây dựng bằng **React 19, TypeScript, Vite và Tailwind CSS**.

- **Website Production:** https://cinepulse-qlda.duckdns.org
- **Frontend Repository:** https://github.com/vanlh25/FE_Cinema
- **Backend Repository:** https://github.com/vanlh25/BE_Cinema

---

## 1. Tổng quan dự án & Phân hệ chức năng

**FE_Cinema** tổ chức giao diện theo 3 không gian riêng biệt ứng với 3 nhóm quyền (`CUSTOMER` / khách vãng lai, `STAFF`, `ADMIN`), áp dụng code-splitting (`React.lazy`) theo từng phân hệ để tối ưu tốc độ tải trang:

### Khách hàng & Khách vãng lai (`PublicLayout`)
- **Khám phá phim & lịch chiếu:** Trang chủ (`/`), danh sách & bộ lọc phim (`/movies`), chi tiết phim & đánh giá (`/movies/:movieId`), tra cứu lịch chiếu theo rạp (`/showtimes`), hệ thống rạp (`/cinemas`), ưu đãi (`/promotions`), tin tức (`/news`).
- **Đặt vé realtime 4 bước:** Chọn ghế với sơ đồ ghế đồng bộ tức thời qua Socket.IO (`/booking/seats`) → chọn bắp nước & combo (`/booking/concessions`) → áp mã giảm giá / đổi điểm thưởng & kiểm tra đơn (`/booking/review`) → thanh toán trực tuyến qua Stripe / PayPal / MoMo (`/booking/payment`, `/booking/payment-result`).
- **Đặt vé không cần đăng nhập & Tra cứu vé:** Hỗ trợ mua vé bằng email/SĐT và tra cứu vé điện tử QR mọi lúc tại `/ticket-lookup`.
- **Trợ lý phim AI:** Gợi ý phim, lịch chiếu và giải đáp quy định rạp tại `/assistant`.
- **Tài khoản thành viên (`/account/*`):** Đăng nhập / đăng ký / Google OAuth / quên mật khẩu, quản lý hồ sơ, xem vé điện tử QR, lịch sử đơn hàng, lịch sử điểm thưởng (Loyalty), phim yêu thích và trung tâm thông báo realtime.

### Nhân viên quầy vé (`StaffLayout` — `STAFF`, `ADMIN`)
- **Soát vé QR & giao bắp nước (`/staff/checkin`):** Quét mã QR trực tiếp bằng camera (`@zxing/browser`) hoặc nhập mã thủ công, xác nhận vào rạp và đánh dấu bàn giao bắp nước.
- **Bán vé tại quầy POS (`/staff/pos`):** Chọn suất chiếu, giữ ghế, thêm bắp nước và thu tiền tại quầy (tiền mặt, chuyển khoản, quẹt thẻ).
- **Quản lý ca làm việc & lịch sử (`/staff/shifts`, `/staff/history`):** Mở/đóng ca bán vé, đối soát doanh thu theo ca và tra cứu lịch sử soát vé.

### Quản trị viên (`AdminLayout` — `ADMIN`)
- **Dashboard & Báo cáo:** Tổng quan doanh thu/vé (`/admin`), báo cáo chi tiết & xuất Excel (`/admin/reports`), nhật ký kiểm toán hệ thống (`/admin/audit-logs`).
- **Quản lý danh mục & vận hành:** Phim (`/admin/movies`), cụm rạp & sơ đồ phòng chiếu (`/admin/cinemas`, `/admin/cinemas/:cinemaId/rooms`), suất chiếu (`/admin/showtimes`), bảng giá vé (`/admin/ticket-prices`), bắp nước & nhập kho theo từng rạp (`/admin/concessions`), khuyến mãi (`/admin/promotions`), đơn đặt vé (`/admin/bookings`), ca bán vé (`/admin/shifts`), người dùng (`/admin/users`), đánh giá (`/admin/reviews`), banner & tin tức (`/admin/banners`, `/admin/news`).

---

## 2. Công nghệ sử dụng

| Nhóm | Công nghệ / Thư viện |
| :--- | :--- |
| **Core Framework** | React 19, TypeScript 5.8, Vite 6 |
| **Giao diện & Styling** | Tailwind CSS 3.4, PostCSS, Autoprefixer, Lucide React, Font `@fontsource/be-vietnam-pro` & `@fontsource/jetbrains-mono` |
| **Định tuyến & Trạng thái** | React Router DOM 7, TanStack React Query 5 |
| **Giao tiếp API & Realtime** | Axios 1.9 (auto refresh token interceptor), Socket.IO Client 4.8 (`/seat`, `/notification`) |
| **Biểu mẫu & Xác thực dữ liệu** | React Hook Form 7, `@hookform/resolvers`, Zod 4 |
| **QR Code & Camera** | `qrcode` (hiển thị vé điện tử), `@zxing/browser` (quét QR soát vé bằng camera) |
| **Kiểm thử & Chất lượng mã** | Vitest 3, React Testing Library, `jsdom`, ESLint 9, TypeScript ESLint |
| **Đóng gói & Triển khai** | Multi-stage Dockerfile (`node:24-slim` → `nginx:1.29-alpine`), GitHub Actions CI/CD 4 chặng & GHCR |

---

## 3. Cấu trúc thư mục

```text
FE_Cinema/
├── .github/
│   └── workflows/
│       └── deploy-fe.yml          # CI/CD 4 chặng (Lint/Build -> Vitest -> Docker GHCR -> Deploy EC2 & Health Check)
├── public/                        # Tài nguyên tĩnh (favicon, ...)
├── src/
│   ├── app/
│   │   ├── App.tsx                # Khởi tạo Providers (QueryClient, Auth, Router)
│   │   ├── router.tsx             # Định tuyến trung tâm (Public / Staff / Admin + RouteGuards + Lazy Loading)
│   │   └── SystemPages.tsx        # Trang lỗi 403 / 404 & placeholder
│   ├── core/
│   │   ├── api/                   # Axios httpClient & interceptor tự động refresh access token
│   │   ├── auth/                  # AuthContext, tokenStore, RouteGuards (Protected/GuestOnly/Buyer)
│   │   ├── config/                # Chuẩn hóa biến môi trường VITE_* (env.ts)
│   │   ├── query/                 # Cấu hình TanStack QueryClient
│   │   ├── socket/                # Socket.IO client & hooks (/seat, /notification)
│   │   ├── types/                 # Kiểu dữ liệu dùng chung (API, Auth, Seat, Notification)
│   │   └── utils/                 # Định dạng tiền tệ VND, thời gian Việt Nam
│   ├── features/                  # Tổ chức theo từng tính năng (Feature-based Architecture)
│   │   ├── home/ movies/ showtimes/ cinemas/ promotions/ news/ info/
│   │   ├── booking/ payment/ guest-orders/ ai-advisor/
│   │   ├── auth/ account/ loyalty/ favorites/ reviews/ notifications/
│   │   ├── staff/ pos/ shifts/
│   │   └── admin-dashboard/ admin-movies/ admin-cinemas/ admin-showtimes/
│   │       admin-ticket-prices/ admin-concessions/ admin-promotions/
│   │       admin-bookings/ admin-users/ admin-reviews/ admin-content/
│   │       admin-reports/ admin-audit/
│   ├── shared/
│   │   ├── components/            # UI tái sử dụng (Button, Input, Modal, Badge, MovieCard, Skeleton, ...)
│   │   ├── hooks/                 # useDebouncedValue, usePageTitle, useImpactConfirm
│   │   ├── layouts/               # PublicLayout, StaffLayout, AdminLayout, PublicFooter
│   │   └── utils/                 # Tối ưu ảnh Cloudinary (resizeImage), lưới ghế, phân trang, tuổi xem phim
│   ├── styles/                    # Design tokens & cấu hình CSS toàn cục
│   ├── index.css
│   └── main.tsx
├── Dockerfile                     # Multi-stage build Vite + phục vụ bằng Nginx
├── nginx.conf                     # Cấu hình SPA fallback, gzip, cache & Permissions-Policy cho camera QR
├── tailwind.config.ts
├── vite.config.ts
└── package.json
```

---

## 4. Hướng dẫn cài đặt & chạy dự án

### Yêu cầu môi trường

- **Node.js** `>= 24` và `npm`
- **Backend API (`BE_Cinema`)** đang chạy (mặc định tại `http://localhost:3000`)

### Cách 1: Chạy trực tiếp ở môi trường phát triển (Local)

```bash
# 1. Clone dự án
git clone https://github.com/vanlh25/FE_Cinema.git
cd FE_Cinema

# 2. Cài đặt dependencies
npm install
```

Tạo file `.env` ở thư mục gốc `FE_Cinema/` với nội dung sau:

```env
# Địa chỉ REST API của BE_Cinema
VITE_API_URL=http://localhost:3000/

# Địa chỉ WebSocket Socket.IO (tự suy dẫn chung cho cả namespace /seat và /notification)
VITE_SOCKET_URL=ws://localhost:3000/seat

# Google OAuth Client ID (tùy chọn — để trống sẽ ẩn nút đăng nhập Google, trùng GOOGLE_CLIENT_ID ở BE)
VITE_GOOGLE_CLIENT_ID=
```

Khởi chạy dev server:

```bash
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`.

### Cách 2: Chạy cả hệ thống (FE + BE + PostgreSQL + Redis) bằng Docker

Đặt thư mục `FE_Cinema` và `BE_Cinema` cạnh nhau rồi chạy lệnh sau bên trong thư mục `BE_Cinema`:

```bash
docker compose up --build
```

Xem chi tiết trong `README.md` của [BE_Cinema](https://github.com/vanlh25/BE_Cinema).

---

## 5. Các lệnh thường dùng

| Lệnh | Mô tả |
| :--- | :--- |
| `npm run dev` | Khởi chạy Vite dev server tại `http://localhost:5173` |
| `npm run build` | Kiểm tra TypeScript (`tsc -b`) và build bản production vào `dist/` |
| `npm run preview` | Xem trước bản build production ở local |
| `npm run lint` | Kiểm tra quy tắc ESLint toàn dự án |
| `npm run typecheck` | Kiểm tra kiểu dữ liệu TypeScript (`tsc --noEmit`) |
| `npm test` | Chạy toàn bộ unit/component test bằng Vitest |
| `npm run test:watch` | Chạy Vitest ở chế độ theo dõi thay đổi |

---

## 6. Triển khai Production & CI/CD

Dự án đã tích hợp sẵn **Dockerfile**, **Nginx SPA** (`nginx.conf`) và **GitHub Actions CI/CD 4 chặng** tại `.github/workflows/deploy-fe.yml`:

1. **Build & Lint:** Cài đặt dependencies, chạy `npm run lint` và `npm run build`.
2. **Unit Tests:** Chạy toàn bộ bộ test Vitest (`npm test`).
3. **Docker Build & Push:** Nhúng biến môi trường `VITE_API_URL`, `VITE_SOCKET_URL`, `VITE_GOOGLE_CLIENT_ID` lúc biên dịch Vite, đóng gói image Nginx nhẹ và đẩy lên GHCR (`ghcr.io/vanlh25/cinema-fe:latest`) khi merge/push vào `main`.
4. **Auto Deploy & Health Check:** SSH vào AWS EC2 kéo image `cinema-fe` mới nhất, cập nhật container, reload Nginx reverse proxy và xác minh trang chủ `https://cinepulse-qlda.duckdns.org/` trả về `HTTP 200`.

> **Lưu ý khi build Production:**
> - Biến `VITE_*` được Vite nhúng cố định vào bundle JavaScript **tại thời điểm build** (không đọc `.env` lúc container chạy), nên cần khai báo đầy đủ trong GitHub Secrets (`VITE_API_URL=https://cinepulse-qlda.duckdns.org/api`, `VITE_SOCKET_URL=wss://cinepulse-qlda.duckdns.org/seat`, `VITE_GOOGLE_CLIENT_ID`).
> - File `nginx.conf` đã bật `try_files $uri /index.html` để F5 trên mọi route SPA không bị lỗi `404` và mở `Permissions-Policy: camera=(self)` để nhân viên sử dụng camera quét vé QR trên HTTPS.
