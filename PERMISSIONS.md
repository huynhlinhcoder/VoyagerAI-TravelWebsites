# Phân quyền VoyagerAI

Nguồn tham chiếu duy nhất về vai trò và quyền. Khi thêm endpoint mới, đặt nó vào đúng một ô trong bảng dưới đây.

## Vai trò

| Role | Là ai | Phạm vi |
|---|---|---|
| `user` | Khách du lịch | Dữ liệu của chính mình: trip, booking HDV, đăng ký tour, review, giao dịch, price watch |
| `guide` | HDV đã được duyệt | Mọi quyền của `user` + không gian HDV (`/guide`) trên dữ liệu **của chính mình** |
| `admin` | Quản trị nền tảng | Chỉ `/api/admin/*`. **Không** đóng vai HDV, **không** đọc/sửa trip, booking, đăng ký tour của người dùng |
| `locked` | Tài khoản bị khóa | Bị chặn ở middleware `auth` |

Role luôn được đọc lại từ DB ở mỗi request (`middleware/auth.js`), nên khóa tài khoản hay thu hồi quyền có hiệu lực ngay.

## Vòng đời quyền HDV (chỉ một luồng)

1. Người dùng nộp đơn: `POST /api/guides/apply` (hoặc đăng ký với `accountType=guide`). Role vẫn là `user`.
2. Admin duyệt: `PUT /api/admin/guides/:id/approve`, khi đó hồ sơ chuyển `approved` và role thành `guide`.
3. Admin từ chối hoặc thu hồi: `PUT /api/admin/guides/:id/reject`
   - với đơn đang chờ: chuyển `rejected`;
   - với HDV đã duyệt: role về `user`, mọi tour đang mở bán chuyển về nháp.

Không có endpoint "đổi role" nào khác. Admin không thể nộp đơn HDV. Role `admin` không được cấp qua API.

## Trip (`utils/tripAccess.js`)

| Hành động | Chủ trip | Thành viên đã chấp nhận | Admin |
|---|---|---|---|
| Xem trip, export GPX/KML | ✓ | ✓ | – |
| Thời tiết, SOS, packing list, chat AI | ✓ | ✓ | – |
| Chuyển câu hỏi cho HDV (`forwardToGuide`) | ✓ | – | – |
| Thêm chi phí, xem tổng hợp chi phí, xem danh sách thành viên | ✓ | ✓ | – |
| Xóa chi phí | ✓ (mọi khoản) | ✓ (khoản mình tạo) | – |
| Sửa, xóa, replan, favorite, mời thành viên | ✓ | – (UI ẩn nút, hiện "chỉ xem") | – |
| Gợi ý và đặt HDV | ✓ | – | – |

## Booking HDV riêng

| Hành động | Khách (chủ trip) | HDV được đặt | Admin |
|---|---|---|---|
| Tạo booking | ✓ | – | – |
| Xem chi tiết | ✓ | ✓ | – |
| Chấp nhận / từ chối | – | ✓ | – |
| Hủy (khi đang chờ hoặc đã chấp nhận) | ✓ | ✓ | – |
| Đánh dấu hoàn tất | – | ✓ | – |

Thống kê HDV luôn được tính lại từ dữ liệu gốc (`recomputeGuideStats`), không cộng dồn thủ công.

## Tour

| Hành động | HDV sở hữu tour | Người dùng | Admin (`/api/admin`) |
|---|---|---|---|
| Tạo, sửa, publish/unpublish, roster, điểm danh | ✓ | – | – |
| Xem bản nháp | ✓ | – | ✓ (danh sách kiểm duyệt) |
| Gỡ tour (về nháp) | ✓ | – | ✓ + khóa kiểm duyệt |
| Gỡ khóa kiểm duyệt | – | – | ✓ (`PUT /admin/tours/:id/release`) |
| Xóa tour | ✓ | – | ✓ |
| Đăng ký và hủy đăng ký | – (không được tự đăng ký tour của mình) | ✓ | – |
| Báo cáo tour | – | ✓ | xử lý báo cáo |

Quy tắc xóa tour giống nhau cho HDV và admin (`services/tourLifecycle.js`): không xóa được khi còn đăng ký `pending_payment` hoặc `confirmed`, phải gỡ tour trước. HDV hủy đăng ký thì khách luôn được hoàn tiền; khách tự hủy thì được hoàn tiền nếu hủy trước ít nhất `TOUR_FULL_REFUND_DAYS` ngày.

**Kiểm duyệt tour:** HDV tự mở bán, không cần admin duyệt trước. Khi admin tạm dừng một tour (trực tiếp, hoặc khi xử lý báo cáo bằng `unpublish`), tour về nháp và bị **khóa kiểm duyệt**. HDV vẫn sửa được nhưng không mở bán lại được cho tới khi admin gỡ khóa. HDV được thông báo ở cả hai bước.

## Xóa tài khoản (`services/accountDeletion.js`)

- **Bị chặn** khi còn booking HDV đang chờ hoặc đã nhận, hoặc còn đăng ký tour đang giữ chỗ hay đã thanh toán (dù là khách hay là HDV của tour). Khi đó cần xử lý các mục này trước, hoặc khóa tài khoản thay vì xóa.
- **Xóa kèm:** trip sở hữu (cùng thành viên, chi phí và hỏi đáp HDV của trip), tư cách thành viên ở trip khác, price watch, thông báo, tin nhắn HDV, review đã viết (điểm đánh giá được tính lại), hồ sơ HDV, tour cùng review và báo cáo về tour, ảnh đại diện.
- **Giữ lại để đối soát:** giao dịch, lịch sử đăng ký tour và booking HDV, chi phí người đó ghi trong trip của người khác, báo cáo tour người đó đã gửi.

## Ngoại lệ có chủ đích của admin ngoài `/api/admin`

- `DELETE /api/reviews/:id`: gỡ review vi phạm.
- `DELETE /api/media`: dọn ảnh.
