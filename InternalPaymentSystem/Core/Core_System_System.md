# MODULE CORE SYSTEM - THIẾT KẾ HỆ THỐNG CHI TIẾT
*Tác giả: Systems Architect*
*Vai trò: Nền tảng hạ tầng (Foundation) cho toàn bộ Internal Payment System*

---

## 1. TỔNG QUAN & VAI TRÒ

Module **Core System** là lớp móng thấp nhất của hệ thống, không chứa logic nghiệp vụ tài chính nhưng cung cấp toàn bộ các công cụ nền tảng để các Business Module (Budget, Request, Payment) có thể hoạt động được.

Nó giải quyết 5 bài toán:
1. **Access Control:** Ai được vào hệ thống? Ai được quyền làm gì?
2. **Navigation:** User thấy những Menu nào trên Sidebar?
3. **Storage & Comm:** Lưu trữ file đính kèm (Hóa đơn, Chứng từ) và Gửi thông báo.
4. **Automation:** Các kịch bản chạy ngầm (Nhắc nợ, Đối soát).
5. **Configuration:** Tham số hệ thống linh hoạt thay vì Hardcode.

---

## 2. QUAN ĐIỂM KIẾN TRÚC MỚI (CLEAN UP ARCHITECTURE)

Trong hệ thống Odoo/ERP cũ, Core System thường đi kèm với **Dynamic UI Engine** (Lưu cấu trúc View, Form, Action dưới Database).
Tuy nhiên, theo quyết định kiến trúc mới (Stability First - Frontend NextJS Static):
1. **Drop (Xóa bỏ) hoàn toàn:** Các bảng `UIView`, `UIAction`. UI được code cứng bằng React Component để đảm bảo Type-Safety và Performance.
2. **Giữ lại và tối giản:** Các bảng `SystemModel`, `SystemField` (chỉ dùng làm Metadata phân quyền API, không dùng để vẽ Form).
3. **API-Driven Menu:** Sidebar Menu vẫn được giữ lại tính động (Lấy từ bảng `AppMenu`), nhưng Component render sẽ là tĩnh.

---

## 3. CÁC CỤM CHỨC NĂNG CHÍNH

### 3.1. Cụm Identity & IAM (Phân quyền bảo mật)
**Bảng liên quan:** `User`, `Role`, `ModelAccess`.
- `User` chứa thông tin đăng nhập (Username/Password hash). Nó liên kết 1-1 với `Employee` bên phân hệ MasterData.
- Áp dụng **RBAC (Role-Based Access Control)**: User có nhiều Role, Role có quyền Access vào các Model (Bảng).
- **Guard & Interceptor (NestJS):** Dùng JWT Token. Cứ mỗi Request API, Backend sẽ extract Token, kiểm tra Role và ModelAccess xem User có quyền (C/R/U/D) trên Entity đó không.

### 3.2. Cụm App Menu (Điều hướng động)
**Bảng liên quan:** `AppMenu`.
- Menu cấu trúc dạng Tree (Parent-Child).
- Có trường cấu hình Role: Nếu Admin đăng nhập -> Trả về cả cây. Nếu Nhân viên đăng nhập -> Chỉ trả về nhánh "Của tôi" (Tờ trình, Tạm ứng).
- Frontend gọi `/api/v1/core/menus` 1 lần duy nhất lúc đăng nhập và lưu vào Global State (Zustand) để render Sidebar.

### 3.3. Cụm System Services (Dịch vụ dùng chung)
**Bảng liên quan:** `Attachment`, `Notification`, `AuditLog`.
- **Attachment:** Thay vì lưu BLOB trong DB, ta lưu đường dẫn File (Local Storage hoặc AWS S3). Các chứng từ (Request/Payment) chỉ cần lưu chuỗi `AttachmentIDs` hoặc qua 1 bảng trung gian.
- **Notification:** Cơ chế Pub/Sub. Khi Workflow Engine chạy Post-Function "Gửi thông báo", nó Insert 1 dòng vào bảng Notification và bắn WebSocket về Client, đồng thời gửi Email.
- **AuditLog:** Quản lý tập trung qua `AuditLogService` (thay vì TypeORM Subscriber). Các chức năng sẽ truyền `oldData` và `newData` thông qua API để tự động diff dữ liệu dạng JSONB và lưu vết: `Ai` - `Làm gì` - `Vào lúc nào` - `Dữ liệu cũ` - `Dữ liệu mới`.

### 3.4. Cụm Background Jobs (Tiến trình ngầm)
**Bảng liên quan:** `JobSchedule`.
- Khai báo Cron Expression (VD: `0 8 * * *` - Chạy 8h sáng mỗi ngày).
- Backend (NestJS `@nestjs/schedule`) sẽ đọc cấu hình từ bảng này để Init các cron job tương ứng.
- Phục vụ cho module Advance (Nhắc hoàn ứng) và Budget (Tính toán lại số dư trong đêm).

### 3.5. Cụm System Config (Biến hệ thống toàn cục)
**Bảng liên quan:** `SystemConfig`.
- Bảng Key-Value siêu tốc (`ConfigKey`, `ConfigValue`).
- Cache trên Redis (Nếu có) hoặc In-memory (Lưu ý invalidation nếu chạy nhiều pod).
- VD Key: `MAX_FILE_UPLOAD_MB`, `ADVANCE_MAX_DEBT_AMOUNT`, `COMPANY_TAX_CODE`.

---

## 4. KẾ HOẠCH TRIỂN KHAI

| Task | Mức độ | Trạng thái |
|---|---|---|
| Drop UIView, UIAction entities | P0 | Cần làm ngay |
| Setup JWT Auth & Guards | P0 | Bắt buộc cho mọi API |
| Cấu trúc lại AppMenu Entity | P1 | Render Sidebar |
| Viết Module Upload File (S3/Local) | P1 | Cần cho Request & Payment |
| Setup @nestjs/schedule | P2 | Job chạy ngầm |
| Cấu trúc UI Component dùng chung | P1 | Tách UI Drawer lưu lịch sử ra làm Component dung chung (ChangeLogDrawer) |
| Xây dựng AuditLogService | P2 | Lưu log JSONB các bảng tài chính một cách độc lập |
