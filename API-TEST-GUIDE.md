# Hướng dẫn test API bằng demo data

## 1. Import Postman
Mở Postman → Import → chọn file `travel-api.postman_collection.json`.
Sau khi import, vào tab **Variables** của collection và đổi `baseUrl` nếu backend không chạy ở `http://localhost:5000/api`.

**Thứ tự chạy khuyến nghị** (vì các request sau phụ thuộc dữ liệu request trước):
1. `01 - Auth` → Register user, Register admin, Login user, Login admin
   → copy `token` từ response login user vào biến `token`, token của admin vào biến `adminToken`
2. `02 - Admin: Destinations & Places` → tạo 3 destination + vài place mẫu
3. `03 - Admin: Events` → tạo sự kiện mẫu
4. `04 - Trips` → tạo lộ trình (copy `_id` trả về vào biến `tripId`)
5. Các folder còn lại (Chatbot, Expenses, Group Budget, Reviews, Payment...) dùng `tripId` đã có

> Lưu ý: tên route/field trong collection dựa theo kế hoạch (`plan.md`) — nếu code thực tế của bạn đặt tên khác (vd. `budget` thay vì `budgetVnd`, `/api/v1/...` thay vì `/api/...`), chỉnh lại cho khớp trước khi chạy.

## 2. Curl nhanh (không cần Postman)

### Đăng ký + đăng nhập
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Nguyễn Văn An","email":"an.nguyen@example.com","password":"Password123!"}'

curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"an.nguyen@example.com","password":"Password123!"}'
# → lưu lại "token" trong response
```

### Tạo destination (cần admin token)
```bash
TOKEN="<admin_token>"
curl -X POST http://localhost:5000/api/admin/destinations \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name":"Đà Lạt","slug":"da-lat","country":"Việt Nam","region":"Lâm Đồng",
    "latitude":11.9404,"longitude":108.4583,
    "description":"Thành phố ngàn hoa, khí hậu mát mẻ quanh năm"
  }'
```

### Tạo lộ trình theo ngân sách (AI Itinerary)
```bash
TOKEN="<user_token>"
curl -X POST http://localhost:5000/api/trips \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "destinationSlug":"da-lat",
    "budgetVnd":5000000,
    "numDays":3,
    "numPeople":2,
    "preferences":["ẩm thực","chụp ảnh"],
    "dietaryPreferences":["vegan"]
  }'
```

### Xem sự kiện theo tháng
```bash
curl "http://localhost:5000/api/events?destination=da-lat&month=2026-08&category=all"
```

### Thêm chi tiêu thực tế
```bash
TOKEN="<user_token>"
TRIP_ID="<trip_id>"
curl -X POST http://localhost:5000/api/trips/$TRIP_ID/expenses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"category":"food","amountVnd":180000,"note":"Ăn tối tại Lẩu Gà Lá É"}'
```

## 2b. Upload ảnh (Cloudinary) & luồng Hướng dẫn viên

### Upload ảnh chung
```bash
TOKEN="<user_token>"
curl -X POST http://localhost:5000/api/media/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "image=@/path/to/anh.jpg" \
  -F "folder=avatars"
# → trả {"url": "https://res.cloudinary.com/...", "publicId": "travel-app/avatars/..."}
```

### Đăng ký làm hướng dẫn viên → admin duyệt → xuất hiện trong directory
```bash
TOKEN="<user_token>"
ADMIN_TOKEN="<admin_token>"

# 1. User nộp đơn
curl -X POST http://localhost:5000/api/guides/apply \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{"bio":"HDV bản địa Đà Lạt","languages":["vi","en"],"destinationSlugs":["da-lat"],"pricePerDayVnd":800000}'

# 2. Upload ảnh chứng chỉ/thẻ HDV
curl -X POST http://localhost:5000/api/guides/me/certifications \
  -H "Authorization: Bearer $TOKEN" -F "image=@/path/to/the-hdv.jpg"

# 3. Admin xem danh sách chờ duyệt
curl http://localhost:5000/api/admin/guides?status=pending \
  -H "Authorization: Bearer $ADMIN_TOKEN"

# 4. Admin duyệt (role user tự động chuyển thành 'guide')
curl -X PATCH http://localhost:5000/api/admin/guides/<guideId>/approve \
  -H "Authorization: Bearer $ADMIN_TOKEN"

# 5. Guide giờ xuất hiện công khai
curl "http://localhost:5000/api/guides?destination=da-lat"
```

### Đặt hướng dẫn viên cho 1 lộ trình
```bash
TOKEN="<user_token>"
TRIP_ID="<trip_id>"
GUIDE_ID="<guide_id>"
curl -X POST http://localhost:5000/api/trips/$TRIP_ID/guide-bookings \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d "{\"guideId\":\"$GUIDE_ID\",\"startDate\":\"2026-08-15\",\"endDate\":\"2026-08-17\"}"

# Guide đăng nhập bằng guideToken riêng để chấp nhận:
GUIDE_TOKEN="<guide_token>"
curl -X PATCH http://localhost:5000/api/guides/me/bookings/<bookingId>/accept \
  -H "Authorization: Bearer $GUIDE_TOKEN"
```

**Kiểm tra quan trọng:** sau khi guide accept, gọi lại `GET /api/trips/$TRIP_ID` và xác nhận `estimatedCost`/budget đã cộng thêm phí HDV — đây là điểm dễ bug nhất (chi phí guide phải đi qua budget reconciler chung, không cộng riêng lẻ ở tầng UI).

### Guide tự tạo tour riêng → user đăng ký + thanh toán qua hệ thống (marketplace)
```bash
GUIDE_TOKEN="<guide_token_đã_được_duyệt>"
TOKEN="<user_token>"

# 1. Guide tạo tour (draft)
curl -X POST http://localhost:5000/api/guides/me/tours \
  -H "Content-Type: application/json" -H "Authorization: Bearer $GUIDE_TOKEN" \
  -d '{
    "title":"Khám phá Đà Lạt về đêm - 1 ngày",
    "destinationSlug":"da-lat",
    "durationDays":1,
    "pricePerPersonVnd":350000,
    "maxParticipants":8,
    "scheduledDates":["2026-08-20","2026-08-27"]
  }'

# 2. Guide publish tour (chỉ tour published mới hiện công khai)
curl -X PATCH http://localhost:5000/api/guides/me/tours/<tourId>/publish \
  -H "Authorization: Bearer $GUIDE_TOKEN"

# 3. User tìm tour công khai
curl "http://localhost:5000/api/tours?destination=da-lat"

# 4. User đăng ký + trả tiền qua hệ thống (không trả trực tiếp cho HDV)
curl -X POST http://localhost:5000/api/tours/<tourId>/register \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{"scheduledDate":"2026-08-20","numSeats":2,"returnUrl":"http://localhost:3000/tours/payment-result"}'
# → status ban đầu "pending_payment", chỉ chuyển "confirmed" sau khi webhook thanh toán xác nhận (giống luồng payment ở mục Payment T17)

# 5. Guide xem danh sách người đã đăng ký cho ngày cụ thể
curl "http://localhost:5000/api/guides/me/tours/<tourId>/roster?date=2026-08-20" \
  -H "Authorization: Bearer $GUIDE_TOKEN"
```

**Phân biệt quan trọng khi test — đừng nhầm 2 luồng:**
- **Đặt riêng (T47, mục "07")**: user đã có sẵn 1 lộ trình AI tự tạo, mời 1 HDV cụ thể đi cùng theo ngày mình chọn — 1-1, không giới hạn chỗ.
- **Đăng ký tour có sẵn (T51-T53, mục "16")**: HDV tự đóng gói sẵn 1 tour cố định ngày giờ + giá + số chỗ, nhiều user khác nhau có thể cùng đăng ký — có giới hạn `maxParticipants`, có thanh toán qua hệ thống ngay lúc đăng ký (không phải sau khi HDV "accept" như luồng T47).

## 2c. Test case biên riêng cho Tour marketplace
- Đăng ký `numSeats` lớn hơn số chỗ còn lại của ngày đó → phải trả lỗi 400 rõ ràng, **không** được tạo registration rồi mới báo lỗi (đã có sẵn request "Try to overbook" trong Postman folder 16 để test case này).
- Đăng ký đồng thời (gửi 2-3 request cùng lúc gần chạm giới hạn chỗ còn lại) → tổng số chỗ đã xác nhận không được vượt `maxParticipants` (test race condition — đây là lỗi dễ gặp nhất nếu backend đọc-rồi-ghi thay vì update atomic).
- Tour ở trạng thái `draft` (chưa publish) → không được xuất hiện trong `GET /api/tours` công khai, kể cả khi gọi trực tiếp `GET /api/tours/:id` bằng ID biết trước (chỉ guide sở hữu hoặc admin xem được).
- User review tour (T55) khi chưa từng đăng ký/tham gia → phải bị từ chối.

## 2d. Xác minh email & Email Guard

```bash
TOKEN="<user_token_vừa_đăng_ký>"

# 1. Đăng ký xong, emailVerified=false — thử tạo trip ngay phải bị chặn
curl -X POST http://localhost:5000/api/trips \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{"destinationSlug":"da-lat","budgetVnd":3000000,"numDays":2,"numPeople":1}'
# → phải trả 403, không phải tạo thành công hay lỗi 500

# 2. Lấy token xác minh (trong môi trường dev, đọc trực tiếp từ log/DB thay vì hộp thư thật)
curl -X POST http://localhost:5000/api/auth/verify-email \
  -H "Content-Type: application/json" \
  -d '{"token":"<verify_token>"}'
# → emailVerified chuyển true

# 3. Gọi lại y hệt bước 1 — giờ phải thành công
curl -X POST http://localhost:5000/api/trips \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" \
  -d '{"destinationSlug":"da-lat","budgetVnd":3000000,"numDays":2,"numPeople":1}'

# 4. Gửi lại email xác minh — gọi 2 lần liên tiếp, lần 2 phải bị rate-limit
curl -X POST http://localhost:5000/api/auth/resend-verification -H "Authorization: Bearer $TOKEN"
curl -X POST http://localhost:5000/api/auth/resend-verification -H "Authorization: Bearer $TOKEN"
```

### Quên/đặt lại mật khẩu
```bash
curl -X POST http://localhost:5000/api/auth/forgot-password \
  -H "Content-Type: application/json" -d '{"email":"an.nguyen@example.com"}'
# So sánh response với email KHÔNG tồn tại — phải giống hệt nhau (không lộ email nào đã đăng ký)
curl -X POST http://localhost:5000/api/auth/forgot-password \
  -H "Content-Type: application/json" -d '{"email":"khong-ton-tai@example.com"}'

curl -X POST http://localhost:5000/api/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{"token":"<reset_token>","newPassword":"NewPassword123!"}'
# Gọi lại y hệt lần nữa với cùng token → phải bị từ chối (token 1 lần dùng)
```

## 3. Test case biên nên thử

Collection đã kèm sẵn 2 case đáng chú ý trong `04 - Trips`:
- **"Create trip - ngân sách quá thấp"**: `budgetVnd: 50000` cho 3 ngày → phải trả lỗi/thông báo hợp lý, **không** được lỗi 500 (đúng AC của Task 9 trong plan).
- **"Create trip - ngân sách cao"**: kiểm tra AI không "tiêu hụt" ngân sách, vẫn đề xuất hợp lý dù dư nhiều tiền.

Ngoài ra nên tự bổ sung test:
- Gọi `/api/trips` không kèm token → phải trả 401.
- Gọi route `/api/admin/*` bằng `token` (user thường) thay vì `adminToken` → phải trả 403.
- Tạo 2 destination trùng `slug` → phải báo lỗi trùng, không tạo duplicate.
- Upload file không phải ảnh (vd. `.pdf`, `.exe`) vào `/api/media/upload` → phải trả 400, không 500, không lưu lên Cloudinary.
- Upload ảnh vượt giới hạn dung lượng (vd. 10MB nếu limit là 5MB) → phải bị chặn ở middleware trước khi gọi Cloudinary.
- User thường (chưa được duyệt guide) gọi route `requireRole(['guide'])` (vd. `/api/guides/me/bookings`) → phải trả 403.
- Guide bị admin reject rồi nộp đơn lại → phải tạo được đơn mới, không bị khoá vĩnh viễn.
- Guide tự sửa `role` qua body request (nếu có endpoint update profile chung) → phải bị bỏ qua/từ chối, `role` chỉ đổi được qua route approve của admin (T45).

## 4. Nếu chưa có sẵn dữ liệu Google Places/Claude thật
Trong lúc dev, có thể mock response của `googlePlacesService.js` và `aiItineraryService.js` bằng dữ liệu tĩnh (chính là các `place` mẫu ở folder `02`) để test được toàn bộ luồng Trip mà không tốn quota API thật — đúng theo Verification note ở Task 6 trong `plan.md`.
