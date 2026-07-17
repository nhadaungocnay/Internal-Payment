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
