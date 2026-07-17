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

## Discussion Session — 11:51

### Context
Xây dựng hệ thống Bộ lọc Động (Dynamic Filter) dùng chung cho toàn hệ thống Internal Payment. Thiết kế theo mô hình UX "Filter Pills" giống tính năng Advanced Filter của Jira/Notion, giúp giao diện gọn gàng và cho phép kết hợp nhiều tiêu chí lọc linh hoạt.

### Requirements Captured
## Functional Requirements
| # | Feature | Description | Priority | Acceptance Criteria |
|---|---------|-------------|----------|---------------------|
| FR-6 | Dynamic Filter Component (Frontend) | Xây dựng shared component `<DynamicFilter builderConfig={...} />`. Giao diện có nút `[ + Thêm bộ lọc ]`. Người dùng chọn trường, sau đó giá trị tương ứng sẽ hiển thị dưới dạng Pill (Ví dụ: `Trạng thái: Mua hàng ✕`). | P1 | - Giao diện hiển thị đúng chuẩn UX Filter Pills.<br>- Tự động gom các điều kiện lọc đang active thành cấu trúc JSON hợp lệ. |
| FR-7 | Dynamic Query Builder (Backend) | Viết Utility ở Backend để nhận tham số bộ lọc động dạng JSON từ API và tự động parse thành mệnh đề `WHERE` của TypeORM QueryBuilder. | P1 | - Hàm Utility xử lý được các toán tử thông dụng (in, eq, like, gte, lte).<br>- Giảm thiểu if/else ở tầng Service. |
| FR-8 | Áp dụng cho Request List | Áp dụng bộ lọc động này vào màn hình Danh sách Tờ trình (Request List) thay thế ô Search cơ bản, với cấu hình các trường: Trạng thái, Phòng ban, Người đề nghị, Tổng tiền. | P1 | - Màn hình Request List hiển thị được Filter Pills và API gọi chính xác kết quả lọc. |

### Open Items
- Không có câu hỏi nào bị treo cho phần này.
---

## Discussion Session — 13:25

### Context
Chuyển đổi cấu hình hiển thị của Bộ lọc Động (Dynamic Filter) từ trạng thái Hardcode (trong Frontend) sang dạng Data-driven (được quản lý bởi Database). Thay vì tạo cấu trúc bảng phức tạp, hệ thống sẽ sử dụng bảng `SystemConfig` có sẵn để lưu chuỗi JSON cấu hình theo từng Module (Ví dụ: `REQUEST_FILTER`). Frontend sẽ gọi API lấy JSON này để render các Dropdown trường cần lọc. Điều này giúp Admin có quyền tùy biến bộ lọc cho mọi trang mà không cần lập trình viên can thiệp sửa code.

### Requirements Captured
## Functional Requirements
| # | Feature | Description | Priority | Acceptance Criteria |
|---|---------|-------------|----------|---------------------|
| FR-9 | Cấu hình Filter bằng SystemConfig (Backend) | Dùng bảng `SystemConfig` để lưu cấu hình bộ lọc. Tạo seed data ban đầu với `ConfigKey` = `REQUEST_FILTER` và `Value` là mảng JSON cấu hình của màn hình Tờ trình Mua sắm. Đảm bảo API `GET /v1/system-configs/:key` hoạt động. | P1 | - Có bản ghi JSON trong DB cho `REQUEST_FILTER`.<br>- API trả về đúng chuỗi JSON. |
| FR-10 | Áp dụng SystemConfig cho DynamicFilter (Frontend) | Cập nhật màn hình Danh sách Tờ trình (hoặc viết hook dùng chung). Trước khi render `<DynamicFilter>`, trang sẽ gọi API lấy cấu hình từ Backend, parse JSON và truyền vào prop `config`. | P1 | - Dropdown của nút `[+ Thêm bộ lọc]` được render từ dữ liệu API trả về, không còn hardcode trong `page.tsx`. |

### Open Items
- Không có câu hỏi nào bị treo.
---
