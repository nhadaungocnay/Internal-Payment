---
## Discussion Session — 11:02

### Context
Xử lý lỗi hiển thị thông tin người phụ trách trong chi tiết Tờ trình Mua sắm khi trạng thái đã được chuyển sang `ĐÃ_DUYỆT_HOÀN_THÀNH`. Hiện tại giao diện đang bị trùng lặp dữ liệu giữa trường "Đang chờ xử lý bởi" và "Người thực hiện".

### Requirements Captured
## Functional Requirements
| # | Feature | Description | Priority | Acceptance Criteria |
|---|---------|-------------|----------|---------------------|
| FR-1 | Ẩn "Đang chờ xử lý bởi" (Cột trái) | Khi Tờ trình Mua sắm ở trạng thái `ĐÃ_DUYỆT_HOÀN_THÀNH`, khối input "Đang chờ xử lý bởi" ở bên trái sẽ bị ẩn đi. | P0 | - Không hiển thị ô input "Đang chờ xử lý bởi". |
| FR-2 | Đổi tên "Người thực hiện" (Cột phải) | Đổi tiêu đề "NGƯỜI THỰC HIỆN" ở panel bên phải thành "Chờ xử lý bởi". | P0 | - Hiển thị nhãn "Chờ xử lý bởi" thay vì "Người thực hiện". |
| FR-3 | Giữ bộ đếm thời gian "CHỜ XỬ LÝ" | Bộ đếm "CHỜ XỬ LÝ" (VD: 1 ngày 18 giờ) vẫn luôn được giữ lại hiển thị, trừ khi trạng thái hiện tại có một thuộc tính (property) quy định tắt cập nhật giờ. | P0 | - Bộ đếm giờ tiếp tục chạy/hiển thị nếu không có flag tắt.<br>- AI cần check lại code/tài liệu xem cờ (property) này tên là gì. |

### Open Items
## Open Questions
| # | Question | Status |
|---|----------|--------|
| Q-1 | Xác định nguyên nhân (FE hay BE) để áp dụng sửa đổi chính xác. | ❓ Pending (AI sẽ check code) |
| Q-2 | Property/thuộc tính quy định "tắt cập nhật giờ" trong cấu hình trạng thái là gì? | ❓ Pending (AI sẽ tìm trong tài liệu/code) |
---

## Discussion Session — 11:22

### Context
Thêm 1 trường "Viết bằng chữ" cho cột tổng tiền của Request. Hàm đọc số thành chữ sẽ dựa trên thuật toán Groovy cũ (được chia sẻ trong `ReadNumber.md`). 
Vì hàm này được sử dụng chung cho nhiều phân hệ (Request, Payment, Advance...), hàm cần được thiết kế dưới dạng Utility chung.

### Requirements Captured
## Functional Requirements
| # | Feature | Description | Priority | Acceptance Criteria |
|---|---------|-------------|----------|---------------------|
| FR-4 | Shared Utility: Đọc số thành chữ (Backend) | Chuyển thuật toán Groovy đọc số thành chữ sang ngôn ngữ Backend (TypeScript/NestJS) dưới dạng một Shared Utility Service để dùng chung cho việc trả API, export PDF, gửi Email. | P0 | - Logic xử lý chuẩn xác theo bản Groovy cũ.<br>- Chỉ hỗ trợ đọc số nguyên (không cần đọc số thập phân).<br>- Trả về dạng chuỗi chuẩn: VD 100000000 -> "Một trăm triệu". |
| FR-5 | Cập nhật API & UI Request | Backend trả thêm trường `TotalAmountText` trong API Detail. Frontend hiển thị dòng chữ này bên dưới/bên cạnh phần "Tổng tiền". | P0 | - UI hiển thị chính xác chữ tương ứng với số. |

### Open Items
- Không có câu hỏi nào bị treo cho phần này.
---
