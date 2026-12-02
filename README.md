# VoyagerAI

Nền tảng lập kế hoạch du lịch theo ngân sách bằng AI, kèm sự kiện địa phương và hệ thống kết nối với hướng dẫn viên (HDV).

Người dùng nhập điểm đến, số ngày và ngân sách. AI đề xuất lộ trình, backend tính lại chi phí thực từ dữ liệu địa điểm và quãng đường, rồi điều chỉnh cho tới khi lộ trình vừa ngân sách. Từ lộ trình đó, người dùng có thể mời bạn đồng hành, chia chi phí, đặt HDV riêng hoặc đăng ký tour do HDV tổ chức. Nền tảng đứng giữa thu tiền.

## Tính năng

**Khách du lịch**
- Tạo lộ trình bằng AI theo ngân sách; so sánh phương án; lên lại lộ trình từ một điểm dừng
- Sửa lộ trình; xuất bản đồ offline (GPX/KML); sao chép lộ trình công khai
- Công cụ chuyến đi: thời tiết, SOS và số khẩn cấp, danh sách đồ cần mang, chat với trợ lý AI
- Chuyến đi nhóm: mời thành viên, ghi chi phí và xem tổng hợp chi phí
- Sự kiện địa phương dạng danh sách, lịch và bản đồ
- Đặt HDV riêng cho chuyến đi; đăng ký và thanh toán tour (VNPay / MoMo), hủy theo chính sách hoàn tiền
- Đánh giá, báo cáo tour vi phạm, theo dõi giá, thông báo

**Hướng dẫn viên** (sau khi được admin duyệt)
- Hồ sơ HDV, bảng điều khiển, nhận và trả lời booking riêng
- Tạo, mở bán và quản lý tour; danh sách khách và điểm danh
- Trả lời câu hỏi khách chuyển tới từ trợ lý AI

**Quản trị viên**
- Duyệt, từ chối hoặc thu hồi quyền HDV
- Quản lý điểm đến, địa điểm, sự kiện
- Kiểm duyệt tour (tạm dừng và khóa, gỡ khóa) và xử lý báo cáo
- Khóa, mở khóa, xóa tài khoản; xem giao dịch và số liệu tổng quan

Quy tắc phân quyền chi tiết nằm trong [PERMISSIONS.md](PERMISSIONS.md).

## Công nghệ

| Phần | Công nghệ |
|---|---|
| Backend | Node.js, Express, MongoDB (Mongoose), JWT + refresh token, express-validator, helmet, node-cron |
| Frontend | React, Vite, React Router, TanStack Query, Zustand, Tailwind CSS |
| AI | Groq API |
| Dữ liệu địa điểm | Google Places |
| Ảnh | Cloudinary |
| Email | Resend |
| Thanh toán | VNPay, MoMo (xác nhận qua webhook có kiểm tra chữ ký) |

## Cấu trúc thư mục

```
backend/
  config/        kết nối DB, Cloudinary, bảng chi phí di chuyển, số khẩn cấp
  controllers/   xử lý request (admin/ riêng cho /api/admin)
  middleware/    auth, phân quyền theo role, xác minh email, rate limit, validate, upload
  models/        schema Mongoose
  routes/        định nghĩa endpoint /api/*
  services/      logic nghiệp vụ: AI lộ trình, đối soát ngân sách, thanh toán,
                 vòng đời tour, xóa tài khoản, thông báo, media...
  jobs/          tác vụ định kỳ (làm mới cache, kiểm tra giá, hết hạn giao dịch)
  utils/         tripAccess (quyền trên chuyến đi), log bảo mật...
  seed/          tạo tài khoản admin ban đầu
  tests/         test bảo mật và thông báo
frontend/
  src/pages/     các màn hình (auth, trips, guides, tours, admin...)
  src/lib/api.ts client gọi API
  src/store/     trạng thái đăng nhập
  src/routes/    định tuyến
```

## Chạy ở máy local

### Yêu cầu

- Node.js 20.19+ hoặc 22.12+ (theo yêu cầu của Vite 8)
- MongoDB (local hoặc Atlas)

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env    # rồi điền các giá trị, xem mục "Biến môi trường"
npm run dev             # http://localhost:5000
```

Kiểm tra server: `GET http://localhost:5000/api/health`.

Tạo tài khoản admin đầu tiên:

```bash
npm run seed
```

> ⚠️ Script seed dùng email và mật khẩu viết cứng trong [backend/seed/seed.js](backend/seed/seed.js), và file này công khai trong repo. **Đổi mật khẩu ngay sau khi seed**, và không chạy seed với mật khẩu mặc định trên môi trường thật.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev             # http://localhost:5173
```

Khi chạy dev, Vite chuyển các request `/api` sang `http://localhost:5000`. Muốn trỏ tới backend khác, đặt `VITE_BACKEND_URL` (proxy lúc dev) hoặc `VITE_API_URL` (URL API đầy đủ, dùng khi build) trong `frontend/.env`.

## Biến môi trường

Danh sách đầy đủ có trong [backend/.env.example](backend/.env.example). Không commit file `.env` thật (đã có trong `.gitignore`).

| Biến | Bắt buộc | Dùng cho |
|---|---|---|
| `MONGO_URI` | ✓ | Kết nối MongoDB |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | ✓ | Ký token; dùng chuỗi ngẫu nhiên dài (`openssl rand -hex 32`) |
| `CLIENT_URL` | khi deploy | Origin của frontend, dùng cho CORS và link trong email/lời mời; mặc định `http://localhost:5173` |
| `GROQ_API_KEY` | cho AI | Tạo lộ trình, trợ lý chat |
| `GOOGLE_PLACES_API_KEY` | cho địa điểm | Lấy và làm mới dữ liệu địa điểm |
| `CLOUDINARY_*` | cho upload | Ảnh đại diện, ảnh tour, chứng chỉ HDV |
| `RESEND_API_KEY`, `EMAIL_FROM` | cho email | Email xác minh tài khoản. Khi test local có thể bật `EMAIL_VERIFICATION_DEBUG=true` |
| `VNPAY_*`, `MOMO_*` | cho thanh toán | Webhook thiếu khóa sẽ bị từ chối |
| `TOUR_FULL_REFUND_DAYS` | không | Số ngày tối thiểu trước tour để được hoàn tiền đầy đủ, mặc định 7 |
| `ENABLE_JOBS` | không | `true` để chạy tác vụ định kỳ. Khi chạy nhiều instance, chỉ bật trên **một** instance |
| `SECURITY_ALERT_WEBHOOK` | không | Gửi cảnh báo bảo mật mức cao ra Slack/Discord |

Một số chức năng cần tạo chuyến đi chỉ dùng được sau khi người dùng xác minh email.

## Scripts

| Thư mục | Lệnh | Tác dụng |
|---|---|---|
| backend | `npm run dev` | Chạy server có tự khởi động lại (nodemon) |
| backend | `npm start` | Chạy server |
| backend | `npm run seed` | Tạo tài khoản admin |
| backend | `npm run test:security` | Test bảo mật: chữ ký thanh toán, media, xử lý lỗi |
| backend | `npm run test:notification` | Test thông báo |
| frontend | `npm run dev` | Chạy dev server |
| frontend | `npm run build` | Build production vào `frontend/dist` |
| frontend | `npm run lint` | Lint bằng oxlint |

## Vai trò

| Role | Mô tả |
|---|---|
| `user` | Khách du lịch, mặc định khi đăng ký |
| `guide` | Có được khi admin duyệt hồ sơ HDV; gồm mọi quyền của `user` cộng thêm không gian HDV |
| `admin` | Chỉ quản trị nền tảng qua `/api/admin`; không được cấp qua giao diện hay API |
| `locked` | Tài khoản bị khóa, mọi request đều bị chặn |

Role được đọc lại từ database ở mỗi request, nên việc khóa tài khoản hay thu hồi quyền có hiệu lực ngay. Chi tiết xem [PERMISSIONS.md](PERMISSIONS.md).

## Tài liệu khác

- [PERMISSIONS.md](PERMISSIONS.md): ma trận phân quyền và quy tắc nghiệp vụ
- [plan.md](plan.md): kế hoạch phát triển và nguyên tắc kiến trúc
- [API-TEST-GUIDE.md](API-TEST-GUIDE.md): hướng dẫn test API bằng Postman/curl
- [UIUX-SCREENS.md](UIUX-SCREENS.md): mô tả các màn hình
