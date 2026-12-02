# ROUTE — tài liệu màn hình UI/UX

> Tài liệu tham chiếu cho AI/thiết kế khi tạo wireframe, mockup hoặc prototype của ROUTE. Nội dung được đối chiếu với router, page components và design tokens hiện có trong `frontend/src`. Mô tả chức năng hiện hữu; không tự giả định thêm tính năng chưa được triển khai.

## 1. Sản phẩm và nguyên tắc thiết kế

ROUTE là nền tảng du lịch giúp du khách khám phá điểm đến, sự kiện, tour và hướng dẫn viên; lập hành trình theo ngân sách; theo dõi đặt chỗ và công cụ chuyến đi. Hướng dẫn viên quản lý lịch đặt, tour, tin nhắn và hồ sơ. Quản trị viên quản lý người dùng, hướng dẫn viên, nội dung, tour và giao dịch.

### Ngôn ngữ hình ảnh

- **Tinh thần:** tạp chí du lịch / travel pass — ấm áp, giàu chất biên tập, thực dụng; tránh cảm giác dashboard SaaS lạnh hoặc UI bóng bẩy kiểu ứng dụng tài chính.
- **Bảng màu:** giấy ngà `#F5F1E8` làm nền; mực than `#171717` cho chữ và vùng tương phản; cát `#E9E2D4` cho dải nền; đất nung `#C85C3B` làm màu nhấn; đỏ dấu `#B33A32` cho cảnh báo/nguy hiểm; xanh rêu `#7A8B72` dùng tiết chế.
- **Typography:** Be Vietnam Pro cho UI và nội dung; Noto Serif/Lora cho headline giàu cảm xúc; IBM Plex Mono cho eyebrow, metadata, nhãn viết hoa và chi tiết kiểu vé.
- **Bố cục:** headline lớn, khoảng trắng thoáng, đường kẻ mảnh, panel/card viền rõ và có chủ đích. Dùng ảnh du lịch làm điểm nhấn lớn ở trang khám phá, xác thực, điểm đến và chi tiết tour.
- **Tương tác:** CTA rõ, ít cấp độ; nút `route-btn` có chuyển động nhấc nhẹ và bóng đổ kiểu tem vé. Hover không thay thế focus; giữ focus ring màu đất nung.
- **Responsive:** chuyển các cột thành một cột trên mobile; sidebar admin/hướng dẫn viên thành thanh điều hướng ngang hoặc menu drawer phù hợp. Không để bảng, form hay CTA tràn ngang màn hình.
- **Ngôn ngữ nội dung:** code hiện có đan xen tiếng Việt và tiếng Anh. Mockup mới nên ưu tiên tiếng Việt nhất quán, trừ tên thương hiệu/eyebrow mang tính phong cách; không dịch tên riêng hoặc dữ liệu người dùng.

### Khung dùng chung

1. **Khu vực khách/du khách:** `MasterLayout` có header điều hướng, nội dung trang và footer nền tối. Admin đăng nhập được chuyển về `/admin`.
2. **Khu vực hướng dẫn viên:** layout riêng có sidebar tối rộng khoảng 250px, header cố định cao khoảng 72px, nội dung trên nền giấy ngà; chỉ tài khoản role `guide` được vào.
3. **Khu vực quản trị:** layout riêng có sidebar tối rộng khoảng 250px, điều hướng các mục quản trị và nút đăng xuất; chỉ role `admin` được vào.
4. **Xác thực:** không dùng header/footer trang công khai. Trên desktop là trang chia đôi ảnh du lịch phủ tối và form; trên mobile ẩn ảnh, giữ logo, liên kết về trang chủ và form.
5. **Trạng thái dữ liệu:** những trang lấy dữ liệu cần thể hiện loading, lỗi có thể hiểu được, trạng thái rỗng và trạng thái thành công. Không biến lỗi tải dữ liệu thành danh sách rỗng giả.
6. **Quyền truy cập:** các trang cá nhân/chuyến đi yêu cầu đăng nhập; nếu chưa đăng nhập, một số page hiện thông điệp và liên kết đăng nhập, còn khu quản trị/hướng dẫn viên chuyển về luồng đăng nhập hoặc trang chủ theo role.

## 2. Danh mục màn hình

### A. Khám phá và tài khoản du khách

| Route | Màn hình | Mục tiêu và nội dung chính |
|---|---|---|
| `/` | Trang chủ | Trang khám phá thương hiệu. Hero headline lớn kiểu editorial, bộ chọn điểm đến/ngân sách/số ngày để bắt đầu tạo hành trình, các khối nội dung giới thiệu khám phá và CTA. Nếu role admin/guide đăng nhập, route này lần lượt chuyển đến khu quản trị/hướng dẫn viên. |
| `/login` | Đăng nhập | Form email và mật khẩu, CTA đăng nhập, liên kết đăng ký/quên mật khẩu. Dùng layout xác thực chia đôi với ảnh du lịch và “travel pass”. |
| `/register` | Tạo tài khoản | Form đăng ký thông tin cá nhân, email, mật khẩu và xác nhận mật khẩu. Có nhánh nhập thông tin hồ sơ hướng dẫn viên khi người dùng đăng ký theo vai trò này; trình bày điều kiện theo lựa chọn, tránh làm form mặc định quá dài. |
| `/forgot-password` | Quên mật khẩu | Form email để bắt đầu khôi phục; có trạng thái sau khi gửi yêu cầu và đường quay lại đăng nhập. |
| `/verify-email` | Xác minh email | Trạng thái hướng dẫn/xác nhận email, thông báo kết quả và hành động tiếp theo phù hợp. Không trình bày như một form mật khẩu. |
| `/profile` | Hồ sơ của tôi | Khu vực tài khoản yêu cầu đăng nhập; xem/sửa thông tin tên và các thông tin tài khoản hiện có, lưu thay đổi. Có CTA sang hành trình của tôi. |
| `/pricing` | Bảng giá | Giới thiệu các gói/giá và hành động chọn gói; làm rõ giá trị từng gói, giá và trạng thái đang xử lý khi chọn. |
| `/about`, `/info` | Về ROUTE | Trang thông tin/giới thiệu, cùng nội dung `kind="about"` trong router. |
| `/become-guide` | Trở thành hướng dẫn viên | Trang thông tin dành cho người muốn đăng ký làm hướng dẫn viên; dẫn dắt tới hành động đăng ký phù hợp. |
| `/terms` | Điều khoản | Trang nội dung văn bản điều khoản; ưu tiên khả năng đọc, hệ thống heading rõ và độ rộng dòng thoải mái. |
| `/privacy` | Quyền riêng tư | Trang nội dung chính sách quyền riêng tư, cùng bố cục đọc với trang điều khoản. |

### B. Hành trình cá nhân và cộng đồng

| Route | Màn hình | Mục tiêu và nội dung chính |
|---|---|---|
| `/trips/public` | Hành trình cộng đồng | Danh sách hành trình công khai dạng hàng/row, hiển thị điểm đến, tiêu đề, tác giả/trích dẫn, số ngày và ngân sách. Có empty state khi cộng đồng chưa có hành trình và lỗi tải riêng. |
| `/trips/mine` | Hành trình của tôi | Danh sách hành trình của người dùng dạng row; metadata có ngày khởi hành, số ngày, ngân sách và trạng thái. CTA nổi bật tạo hành trình mới; trạng thái rỗng có lời mời bắt đầu. |
| `/trips/new` | Tạo hành trình | Form tập trung, hẹp và tối giản: chọn điểm đến, ngân sách VND (tối thiểu 100.000) và số ngày (1–30), CTA tạo. Có validation, lỗi và trạng thái đang tạo; sau khi tạo thành công chuyển đến chi tiết. Yêu cầu đăng nhập. |
| `/trips/:id` | Chi tiết hành trình | Hiển thị tên hành trình/điểm đến, trạng thái, lịch trình theo ngày, điểm dừng, thời gian và chi phí. Chủ hành trình có thể chỉnh sửa trạng thái/lịch trình, thêm hoặc xóa ngày/điểm dừng và lưu; người chỉ xem thấy lịch trình đã lưu. Yêu cầu đăng nhập theo xử lý page hiện tại. |
| `/trips/:id/tools` | Bộ công cụ chuyến đi | Bộ công cụ gắn với chuyến đi: chi tiêu so với ngân sách, thời tiết, danh sách hành lý và thông tin khẩn cấp. Dùng bố cục panel; hai panel trên hàng đầu, các công cụ còn lại phía dưới. Yêu cầu đăng nhập. |
| `/trips/registrations` | Đăng ký tour của tôi | Danh sách booking tour: tên tour, ngày, số chỗ, hướng dẫn viên, tổng tiền và trạng thái. Cho phép hủy khi booking chưa bị hủy/hoàn tất; có link xem tour, empty state và lỗi. Yêu cầu đăng nhập. |

### C. Điểm đến, sự kiện, hướng dẫn viên và tour

| Route | Màn hình | Mục tiêu và nội dung chính |
|---|---|---|
| `/destinations` | Khám phá điểm đến | Trang danh sách điểm đến, dùng ảnh/visual và Destination Card; tạo cảm giác khám phá, dễ mở chi tiết. |
| `/destinations/:slug` | Chi tiết điểm đến | Hero ảnh lớn, tên điểm đến nổi bật và các phần nội dung liên quan. Trang có thể trình bày sự kiện liên quan theo cách triển khai hiện tại; giữ route detail làm nguồn nội dung. |
| `/destinations/:slug/events` | Sự kiện tại điểm đến | Hiện đang render lại `DestinationDetailPage` với slug tương ứng (không phải một page component độc lập). Không thiết kế một màn hình chức năng hoàn toàn khác nếu chưa thay đổi routing. |
| `/events` | Sự kiện | Danh sách sự kiện dạng card với ảnh, thông tin và phân trang. Giữ trạng thái chuyển trang dễ nhận biết và card có tiêu đề tối đa gọn gàng. |
| `/guides` | Danh sách hướng dẫn viên | Khám phá hướng dẫn viên địa phương dạng card; ảnh đại diện, thông tin và trạng thái đã duyệt. |
| `/guides/:id` | Hồ sơ công khai hướng dẫn viên | Hồ sơ chi tiết có ảnh/avatar, giới thiệu và thông tin dịch vụ; dẫn tới tour/đặt chỗ theo khả năng hiện có. |
| `/tours` | Khám phá tour | Danh sách tour dạng Tour Card, hỗ trợ so sánh nhanh các lựa chọn và mở chi tiết. |
| `/tours/:id` | Chi tiết tour | Hero/ảnh và nội dung tour; khu vực thông tin lịch trình, hướng dẫn viên và giá/đặt chỗ. Nếu chưa đăng nhập, cung cấp đường vào đăng nhập thay vì giả lập booking thành công. |

### D. Khu vực hướng dẫn viên

Tất cả route `/guide...` dùng khung sidebar + header hướng dẫn viên. Sidebar có liên kết dashboard, booking, tour, tin nhắn, hồ sơ; phần chân sidebar hiển thị tên/email và đăng xuất. Header có tiêu đề theo trang, shortcut hồ sơ công khai và avatar.

| Route | Màn hình | Mục tiêu và nội dung chính |
|---|---|---|
| `/guide` | Dashboard hướng dẫn viên | Tổng quan yêu cầu đặt chỗ mới, lịch sắp tới, tour của tôi và câu hỏi chờ trả lời; có thể phản hồi câu hỏi ngay tại dashboard và shortcut hồ sơ công khai. Ưu tiên việc cần làm, không biến thành dashboard KPI dày đặc. |
| `/guide/bookings` | Quản lý đặt chỗ | Xem và xử lý booking của hướng dẫn viên; trình bày trạng thái, thông tin khách/tour/lịch rõ ràng. Dùng empty/loading/error state và thao tác theo đúng trạng thái booking đang có. |
| `/guide/tours` | Quản lý tour | Danh sách tour của hướng dẫn viên và form tạo/chỉnh sửa tour. Trường đã thấy trong form gồm slug điểm đến, mô tả và lịch trình; giữ CTA tạo/lưu và trạng thái đang xử lý. |
| `/guide/messages` | Tin nhắn / câu hỏi | Danh sách câu hỏi/tin nhắn cần trả lời và form phản hồi; giữ ngữ cảnh người hỏi, tour liên quan nếu có, tránh giao diện chat giả định realtime nếu không có trong sản phẩm. |
| `/guide/profile` | Hồ sơ hướng dẫn viên | Chỉnh sửa bio, ngôn ngữ và thông tin hồ sơ; cho biết trạng thái xét duyệt hồ sơ một cách rõ ràng. Có trạng thái lưu. |

### E. Khu vực quản trị

Tất cả route `/admin...` dùng khung điều hướng riêng với sidebar tối: Overview, Users, Guide approvals, Destinations & events, Tour moderation, Transactions. Sidebar có trạng thái mục hiện tại và đăng xuất; trên màn hình nhỏ có thể chuyển thành menu ngang cuộn. Chỉ admin được truy cập.

| Route | Màn hình | Mục tiêu và nội dung chính |
|---|---|---|
| `/admin` | Tổng quan quản trị | KPI người dùng, hành trình, doanh thu/giao dịch và tour/đặt chỗ; số hướng dẫn viên chờ duyệt/đã duyệt; shortcut tới nơi cần xử lý và nút làm mới. Dữ liệu chưa tải không hiển thị như số 0 đã xác nhận. |
| `/admin/users` | Quản lý người dùng | Tìm kiếm/xem danh sách tài khoản và thông tin cần cho quản trị. Không cấp quyền admin từ màn hình này theo nội dung hiện có. |
| `/admin/guides` | Duyệt hướng dẫn viên | Danh sách yêu cầu và hồ sơ hướng dẫn viên; thể hiện trạng thái chờ/đã xử lý và thao tác duyệt phù hợp. |
| `/admin/content` | Điểm đến và sự kiện | Quản lý nội dung điểm đến/sự kiện; hỗ trợ tạo, sửa, xóa với form tại chỗ và thao tác dễ phân biệt. Có trạng thái xác nhận/lỗi cho hành động phá hủy. |
| `/admin/tours` | Kiểm duyệt tour | Danh sách tour, trạng thái công khai/kiểm duyệt và thông tin đăng ký liên quan; thao tác quản trị có xác nhận khi xóa. |
| `/admin/transactions` | Giao dịch quản trị | Danh sách giao dịch/đặt chỗ và trạng thái tài chính; ưu tiên bảng dễ quét, đơn vị tiền tệ VND và phân biệt trạng thái rõ ràng. |

### F. Trạng thái lỗi và quyền truy cập

| Route | Màn hình | Hướng trình bày |
|---|---|---|
| `/403` | Không đủ quyền | Lời giải thích ngắn theo giọng thương hiệu travel pass, báo rằng người dùng cần quyền phù hợp và cung cấp lối quay về an toàn. |
| `*` | Không tìm thấy trang | Trang 404 thân thiện, xác nhận URL không tồn tại và CTA quay về khám phá. |

## 3. Hệ thống thành phần cần giữ nhất quán

- **Page header:** eyebrow mono viết hoa + headline serif lớn + mô tả ngắn + CTA tùy ngữ cảnh.
- **Card:** nền trắng/giấy hoặc ảnh; viền mảnh; tiêu đề dễ đọc; metadata cấp thấp hơn. Destination, Guide và Tour card không nên dùng cùng một dữ liệu giả nếu mục tiêu là prototype.
- **Trip row:** hàng ngang editorial có thứ bậc điểm đến → tiêu đề → tác giả/ngày → ngày/ngân sách/trạng thái; chuyển thành stack trên mobile.
- **Form:** nhãn luôn hiển thị, focus state rõ; báo lỗi cạnh trường hoặc đầu form; nút submit có disabled/loading. Không chỉ dùng placeholder làm nhãn.
- **Bảng quản trị:** heading và hành động phía trên; tìm kiếm/lọc gần dữ liệu; trạng thái và hành động theo hàng. Mobile có thể chuyển từng hàng thành card.
- **Empty state:** nói rõ vì sao chưa có nội dung và gợi ý bước tiếp theo; chỉ hiển thị khi tải thành công nhưng không có dữ liệu.
- **Feedback:** lỗi dùng màu đỏ cảnh báo nhưng vẫn có nội dung chữ; thành công/loading phải có phản hồi. Không dùng chỉ màu sắc để truyền trạng thái.
- **Accessibility:** thứ tự heading hợp lý, tương phản đủ, label liên kết với input, focus-visible, nút có tên rõ, ảnh có alt phù hợp và vùng bấm thân thiện trên mobile.

## 4. Brief tạo mockup cho AI

Khi tạo mockup từ tài liệu này:

1. Chọn đúng **một route/màn hình** trong danh mục và giữ nguyên mục tiêu cùng quyền truy cập của màn hình.
2. Dùng hệ thống ROUTE ở mục 1 và đúng layout theo khu vực; không đặt trang admin/hướng dẫn viên trong header/footer trang khách.
3. Tạo nội dung mẫu tiếng Việt tự nhiên, dữ liệu du lịch Việt Nam có tính thực tế; ghi rõ đó là dữ liệu mẫu. Không tự thêm luồng thanh toán, chat realtime, bản đồ hay thao tác chưa được mô tả.
4. Trình bày ít nhất desktop và mobile; mô tả hierarchy, component, trạng thái thường/rỗng/loading/lỗi và hành động chính.
5. Ưu tiên UI có thể xây dựng bằng React + Tailwind theo cấu trúc hiện tại; giữ nội dung responsive, có accessibility và CTA gắn với route thật.
6. Nếu yêu cầu có điểm chưa rõ hoặc mâu thuẫn với hành vi đã ghi, nêu giả định thay vì âm thầm phát minh tính năng.

## 5. Nguồn tham chiếu trong code

- Định tuyến: `frontend/src/router.tsx`
- Route constants: `frontend/src/routes/router.tsx`
- Design tokens và interaction nền: `frontend/src/index.css`
- Layout khách: `frontend/src/pages/theme/user/`
- Layout hướng dẫn viên: `frontend/src/pages/theme/guides/`
- Layout quản trị: `frontend/src/pages/admin/AdminLayout.tsx`
- Layout xác thực: `frontend/src/pages/auth/AuthLayout.tsx`
