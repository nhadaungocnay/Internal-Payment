## Approved Items — 2026-07-17 11:08

| # | Requirement | Priority | Approved By |
|---|-------------|----------|-------------|
| FR-1 | Ẩn khối input "Đang chờ xử lý bởi" ở panel trái khi trạng thái là `ĐÃ_DUYỆT_HOÀN_THÀNH`. | P0 | User |
| FR-2 | Đổi tên tiêu đề "NGƯỜI THỰC HIỆN" thành "Chờ xử lý bởi" ở panel phải. | P0 | User |
| FR-3 | Luôn giữ hiển thị bộ đếm giờ "CHỜ XỬ LÝ", trừ khi có flag (property) báo tắt. | P0 | User |

### Acceptance Criteria
- Cột trái: Không còn ô input "Đang chờ xử lý bởi".
- Cột phải: Nhãn là "Chờ xử lý bởi", hiển thị đúng tên người phụ trách.
- Cột phải: Thời gian chờ xử lý vẫn chạy bình thường.
- (Dev: Kiểm tra code/config để biết cờ property quyết định tắt đếm giờ).

## Approved Items — 2026-07-17 11:52

| # | Requirement | Priority | Approved By |
|---|-------------|----------|-------------|
| FR-6 | Dynamic Filter Component (Frontend) | P1 | User |
| FR-7 | Dynamic Query Builder (Backend) | P1 | User |
| FR-8 | Áp dụng cho Request List | P1 | User |

### Acceptance Criteria
- Giao diện hiển thị đúng chuẩn UX Filter Pills, tự gom data thành JSON hợp lệ.
- Hàm Utility Backend xử lý được các toán tử thông dụng (in, eq, like, gte, lte).
- Màn hình Request List hiển thị được Filter Pills và API gọi chính xác kết quả lọc.

## Approved Items — 2026-07-17 13:26

| # | Requirement | Priority | Approved By |
|---|-------------|----------|-------------|
| FR-9 | Cấu hình Filter bằng SystemConfig (Backend) | P1 | User |
| FR-10 | Áp dụng SystemConfig cho DynamicFilter (Frontend) | P1 | User |

### Acceptance Criteria
- Có bản ghi JSON trong bảng `SystemConfig` cho key `REQUEST_FILTER`.
- API `GET /v1/system-configs/:key` hoạt động và trả về đúng chuỗi JSON.
- Dropdown của nút `[+ Thêm bộ lọc]` trên UI được render động từ dữ liệu API trả về, không còn hardcode trong `page.tsx`.
