# YÊU CẦU CHI TIẾT: MODULE CORE SYSTEM
*Author: Business Analyst*
*Dự án: Internal Payment System (New Version)*
*Ngày: 2026-06-22*

---

## 1. MỤC TIÊU MODULE
Cung cấp nền tảng hạ tầng (Foundation) cho toàn bộ hệ thống: Xác thực, Phân quyền, Menu điều hướng, Lưu trữ file, Thông báo, Nhật ký kiểm toán, Cấu hình hệ thống và Lập lịch chạy ngầm.

---

## 2. YÊU CẦU CHỨC NĂNG (FUNCTIONAL REQUIREMENTS)

### FR-CORE-01: Authentication (Xác thực)
- Hệ thống PHẢI hỗ trợ đăng nhập bằng Username + Password.
- Backend cấp JWT Access Token (TTL: 15 phút) + Refresh Token (TTL: 7 ngày).
- Khi Token hết hạn, Frontend tự động gọi API Refresh. Nếu Refresh Token cũng hết hạn → Redirect về trang Login.
- Password PHẢI được lưu trữ dưới dạng Hash (bcrypt, salt rounds >= 10).

### FR-CORE-02: Authorization - RBAC (Phân quyền theo vai trò)
- Mỗi User có thể thuộc **nhiều Role** (N:N). Ví dụ: `ADMIN`, `STAFF`, `ACCOUNTANT`, `MANAGER`.
- Bảng `ModelAccess` quy định quyền C/R/U/D cho từng Role trên từng Entity (Model).
- Mọi API (trừ Login và Public) PHẢI được bảo vệ bởi `JwtAuthGuard` + `PermissionsGuard`.
- Backend PHẢI cache phân quyền của User (Redis hoặc In-memory, TTL 15 phút) để tránh query DB mỗi request.

### FR-CORE-03: User Management (Quản trị tài khoản)
- Admin PHẢI có giao diện CRUD tài khoản User.
- Mỗi User liên kết 1:1 với Employee (Module Org). Khi Employee bị `Active = false`, User tương ứng bị khóa đăng nhập.
- Admin có thể gán/tháo Role cho User.
- Hiển thị `LastLogin` để Admin theo dõi tài khoản không hoạt động.

### FR-CORE-04: Dynamic Menu (Sidebar điều hướng)
- Bảng `AppMenu` lưu cấu trúc Menu dạng Tree (Parent-Child), có trường `Sequence` (Thứ tự) và `RolesAllowed` (Ai được thấy menu này).
- API `GET /api/v1/system/menus` trả về cây Menu ĐÃ LỌC theo Role của User đang đăng nhập.
- Frontend gọi API này **1 lần duy nhất** sau khi Login thành công, lưu vào Global State (Zustand) để render Sidebar.
- Admin PHẢI có giao diện quản lý Menu (Thêm/Sửa/Xóa/Kéo-thả sắp xếp).

### FR-CORE-05: File Storage (Lưu trữ file đính kèm)
- Hỗ trợ Upload file qua API `POST /api/v1/storage/upload` (Multipart/form-data).
- Trả về `AttachmentID`, `FileName`, `FileSize`, `StoragePath`.
- Lưu trữ: Local Disk (default) hoặc AWS S3 (cấu hình qua SystemConfig).
- **Hạn chế file:** Chỉ chấp nhận các extension: `.pdf`, `.png`, `.jpg`, `.jpeg`, `.xlsx`, `.docx`. Từ chối `.exe`, `.php`, `.sh`. Validate cả MIME Type.
- **Giới hạn dung lượng:** Mặc định 20MB/file (Cấu hình qua `SystemConfig.MAX_FILE_UPLOAD_MB`).
- **Dọn rác:** Background Job (2h sáng hàng ngày) xóa file Orphan (Upload > 24 giờ nhưng `ReferenceID` vẫn `NULL`).

### FR-CORE-06: Notification (Thông báo)
- Hỗ trợ Thông báo In-app: WebSocket (Socket.io) push realtime.
- Mỗi Notification gồm: `UserID` (người nhận), `Title`, `Message`, `IsRead`, `ActionUrl` (Click vào dẫn tới chứng từ).
- Frontend hiển thị Icon Chuông (Notification Bell) trên Header, Dropdown 5 thông báo mới nhất.
- Workflow Post-Function "Gửi thông báo" sẽ INSERT dòng Notification + bắn WebSocket.

### FR-CORE-07: Audit Log (Nhật ký kiểm toán)
- Ghi tự động mọi thao tác INSERT/UPDATE/DELETE lên các bảng Tài chính quan trọng (Budget, Transaction, Request, Payment, Advance).
- Mỗi dòng AuditLog lưu: `Action`, `ModelName`, `RecordID`, `OldValues` (JSON), `NewValues` (JSON), `UserID`, `Timestamp`.
- Sử dụng TypeORM EventSubscriber để hook vào Entity lifecycle.
- Admin có giao diện xem AuditLog (Chỉ đọc, có Filter theo Model/User/Ngày).
- **KHÔNG audit** các bảng cấu hình (SystemConfig, AppMenu) để tránh phình DB.

### FR-CORE-08: System Config (Cấu hình hệ thống)
- Bảng `SystemConfig` lưu Key-Value với DataType (`string`, `number`, `boolean`, `json`).
- Admin có giao diện CRUD cấu hình.
- Input Validation: Nếu DataType = `number`, chặn nhập chữ. Nếu DataType = `json`, validate JSON syntax.
- Các key bắt buộc ban đầu:

| Key | Giá trị mặc định | Mô tả |
|---|---|---|
| `MAX_FILE_UPLOAD_MB` | 20 | Dung lượng tối đa file upload |
| `ADVANCE_MAX_DEBT_DAYS` | 90 | Số ngày tối đa cho phép nợ tạm ứng |
| `ADVANCE_MAX_DEBT_AMOUNT` | 100000000 | Số tiền nợ tạm ứng tối đa |
| `COMPANY_TAX_CODE` | (Trống) | Mã số thuế công ty |
| `NOTIFICATION_EMAIL_ENABLED` | true | Bật/Tắt gửi Email thông báo |

### FR-CORE-09: Background Jobs (Lập lịch chạy ngầm)
- Bảng `JobSchedule` lưu: `JobCode`, `CronExpression`, `Active`, `LastRun`, `LastStatus`.
- Backend dùng `@nestjs/schedule` đọc từ bảng này để Init các Cron Job.
- Admin có giao diện Bật/Tắt Job và xem lịch sử chạy gần nhất.
- Các Job mặc định:

| Job Code | Cron | Mô tả |
|---|---|---|
| `CLEANUP_ORPHAN_FILES` | `0 2 * * *` | Xóa file rác (2h sáng) |
| `ADVANCE_DEBT_REMINDER` | `0 8 * * *` | Nhắc nợ tạm ứng (8h sáng) |
| `BUDGET_RECONCILIATION` | `0 2 * * *` | Đối soát số dư ngân sách (2h sáng) |
| `CLOSE_EXPIRED_PERIODS` | `0 0 1 * *` | Đóng kỳ ngân sách hết hạn (Đầu tháng) |

---

## 3. YÊU CẦU KIẾN TRÚC (CLEAN UP)
- **PHẢI XÓA** hoàn toàn các bảng tàn dư từ kiến trúc cũ: `UIView`, `UIAction`.
- **CÂN NHẮC XÓA** các bảng metadata: `SystemModel`, `SystemField`, `SystemModule`, `DashboardWidget`, `UserFilter` (nếu không còn sử dụng cho phân quyền API).
- Frontend UI **PHẢI là Static Components** (React). TUYỆT ĐỐI KHÔNG tạo Form/View từ metadata DB.

---

## 4. YÊU CẦU PHI CHỨC NĂNG (NON-FUNCTIONAL)
- **NFR-01:** API Login response < 500ms.
- **NFR-02:** File upload hỗ trợ tối thiểu 10 file đồng thời.
- **NFR-03:** WebSocket Notification delay < 1 giây.
- **NFR-04:** AuditLog KHÔNG ảnh hưởng performance API chính (Ghi bất đồng bộ).
