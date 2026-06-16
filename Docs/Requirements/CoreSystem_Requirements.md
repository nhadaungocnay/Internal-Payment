# ĐẶC TẢ YÊU CẦU & DATABASE MODEL: CORE SYSTEM (HỆ THỐNG LÕI)
**Tác giả:** Business Analyst & Database Architect
**Ngày cập nhật:** 16/06/2026

Tài liệu này định nghĩa các yêu cầu chi tiết và mô hình cơ sở dữ liệu (Database Schema) cho 6 phân hệ cốt lõi (Core System) cần thiết để vận hành hệ thống ERP & Nội bộ.

---

## 1. Phân hệ Định danh & Phân quyền (IAM - Identity & Access Management)

### Yêu cầu nghiệp vụ
- Hỗ trợ đăng nhập bằng Email/Password nội bộ hoặc tích hợp SSO (OAuth2).
- Cấp phát Access Token (JWT) cho các phiên làm việc an toàn.
- Quản lý phân quyền chặt chẽ theo mô hình RBAC (Role-Based Access Control). Mỗi User có thể có nhiều Role, mỗi Role có nhiều Permission.

### Database Model (Schema: `IAM`)

**1. Bảng `Users`** (Quản lý tài khoản đăng nhập)
- `UserID` (UUID, PK)
- `EmployeeID` (UUID, FK tới bảng Org.Employee) - Liên kết với nhân viên
- `Email` (varchar 100, Unique)
- `PasswordHash` (varchar 255)
- `IsActive` (boolean) - Khóa/Mở khóa tài khoản
- `LastLogin` (datetime)

**2. Bảng `Roles`** (Quản lý Nhóm quyền)
- `RoleID` (UUID, PK)
- `RoleCode` (varchar 50) - VD: ADMIN, ACCOUNTANT, MANAGER
- `RoleName` (nvarchar 100)
- `Description` (nvarchar 255)

**3. Bảng `Permissions`** (Danh mục Quyền chi tiết)
- `PermissionID` (UUID, PK)
- `PermissionCode` (varchar 100) - VD: REQUEST_CREATE, BUDGET_VIEW
- `ModuleName` (varchar 50)

**4. Bảng `UserRoles`** & **`RolePermissions`** (Bảng mapping nhiều-nhiều)
- `UserRoles`: `UserID` (FK), `RoleID` (FK)
- `RolePermissions`: `RoleID` (FK), `PermissionID` (FK)

---

## 2. Phân hệ Quản trị Hệ thống (System Configuration)

### Yêu cầu nghiệp vụ
- Xây dựng hệ thống Menu động (Dynamic Navigation) tự sinh cấu trúc UI dựa trên quyền của User.
- Nơi lưu trữ các cấu hình tĩnh dùng chung toàn hệ thống để tránh hardcode (VD: Tỷ lệ thuế VAT, URL API bên thứ 3).

### Database Model (Schema: `System`)

**1. Bảng `AppMenu`** (Cấu trúc Menu động)
- `MenuID` (UUID, PK)
- `ParentID` (UUID, FK trỏ về AppMenu.MenuID) - Hỗ trợ submenu đa cấp
- `Title` (nvarchar 100)
- `Path` (varchar 255)
- `Icon` (varchar 50)
- `SortOrder` (int)
- `RequiredPermission` (varchar 100) - Yêu cầu mã quyền để hiển thị

**2. Bảng `SystemConfig`** (Tham số hệ thống)
- `ConfigKey` (varchar 100, PK) - VD: `DEFAULT_CURRENCY`
- `ConfigValue` (nvarchar MAX)
- `DataType` (varchar 20) - VD: string, json, number
- `Description` (nvarchar 255)

---

## 3. Phân hệ Thông báo (Notification Engine)

### Yêu cầu nghiệp vụ
- Nhận và đẩy thông báo Real-time (qua WebSockets/SSE) cho người dùng khi có Đề nghị chờ duyệt, thông báo giải ngân xong...
- Hỗ trợ lưu lịch sử thông báo chưa đọc/đã đọc.

### Database Model (Schema: `System`)

**1. Bảng `Notifications`**
- `NotificationID` (UUID, PK)
- `UserID` (UUID, FK) - Người nhận
- `Title` (nvarchar 255)
- `Message` (nvarchar MAX)
- `Type` (varchar 50) - VD: INFO, WARNING, APPROVAL
- `ActionLink` (varchar 255) - Click vào chuông để bay tới màn hình duyệt
- `IsRead` (boolean) - Đã đọc chưa
- `CreatedAt` (datetime)

---

## 4. Phân hệ Quản lý File đính kèm (File Storage)

### Yêu cầu nghiệp vụ
- Quản lý tập trung mọi tài liệu đính kèm (Hóa đơn, báo giá, ảnh chụp) trên toàn hệ thống.
- Hỗ trợ gán tài liệu vào bất cứ thực thể nào (Request, Payment, Advance) qua mã liên kết động.

### Database Model (Schema: `System`)

**1. Bảng `Attachments`**
- `AttachmentID` (UUID, PK)
- `ReferenceType` (varchar 50) - Phân loại gắn vào bảng nào (VD: `REQUEST`, `PAYMENT`)
- `ReferenceID` (UUID) - ID của bản ghi tương ứng
- `FileName` (nvarchar 255)
- `FileSize` (int) - Dung lượng (Bytes)
- `MimeType` (varchar 50) - VD: application/pdf, image/png
- `StorageUrl` (varchar 500) - Link tải file trực tiếp (từ S3 hoặc File Server)
- `UploadedBy` (UUID, FK)

---

## 5. Phân hệ Ghi vết & Kiểm toán (Audit Log)

### Yêu cầu nghiệp vụ
- Lưu lại toàn bộ lịch sử thao tác của người dùng trên các bảng dữ liệu nhạy cảm (Đặc biệt là phân hệ Budget, Transaction).
- Phục vụ tra cứu sai sót và thanh tra nội bộ.

### Database Model (Schema: `System`)

**1. Bảng `AuditLog`**
- `LogID` (UUID, PK)
- `UserID` (UUID, FK) - Ai làm?
- `ActionType` (varchar 20) - VD: INSERT, UPDATE, DELETE
- `TableName` (varchar 100) - Sửa bảng nào?
- `RecordID` (UUID) - Sửa dòng nào?
- `OldValues` (nvarchar MAX) - Dữ liệu cũ (Lưu JSON)
- `NewValues` (nvarchar MAX) - Dữ liệu mới (Lưu JSON)
- `IPAddress` (varchar 50)
- `Timestamp` (datetime)

---

## 6. Phân hệ Chạy ngầm (Background Jobs)

### Yêu cầu nghiệp vụ
- Xử lý các luồng dữ liệu nặng ngầm không làm đơ UI (VD: Sinh báo cáo cuối tháng).
- Chạy theo lịch trình (Cron) như tự khép kỳ ngân sách khi hết hạn.

### Database Model (Schema: `System`)

**1. Bảng `JobSchedules`**
- `JobID` (UUID, PK)
- `JobName` (varchar 100)
- `CronExpression` (varchar 50) - Tần suất chạy (VD: `0 0 * * *`)
- `Status` (varchar 20) - ACTIVE, PAUSED
- `LastRunAt` (datetime)
- `NextRunAt` (datetime)
- `LastError` (nvarchar MAX)

---

## 7. Phân hệ Dynamic Views & Dashboards (Lấy cảm hứng từ Kiến trúc Odoo)

### Yêu cầu nghiệp vụ
- Áp dụng hoàn toàn triết lý "Mọi thứ đều là View" của Odoo ERP. Dữ liệu gốc (Model) chỉ cần khai báo 1 lần, Hệ thống sẽ cho phép render ra nhiều góc nhìn (Views) khác nhau như: **List View** (Dạng bảng), **Kanban View** (Dạng Board), **Form View** (Chi tiết), **Pivot/Graph View** (Biểu đồ).
- **Trải nghiệm góc nhìn Odoo:** Người dùng có thể ấn các Icon ở góc phải trên cùng để "Chuyển chế độ xem" (Switch View) mượt mà mà không đổi màn hình.
- Cấu trúc thanh **Search/Filter/GroupBy** động trên đỉnh màn hình để lọc dữ liệu.
- Tự động hóa sinh ra các Widget thống kê thông minh (Dashboard metrics) để nhân sự từng phòng ban focus nhanh vào công việc (Ví dụ: "15 Đơn chờ mua", "5 Đơn chờ thanh toán").

### Database Model (Schema: `SystemUI`)

**1. Bảng `UIActions` (Hành động gọi View)**
- `ActionID` (UUID, PK)
- `ActionName` (nvarchar 100) - VD: "Tất cả yêu cầu mua sắm"
- `TargetModel` (varchar 100) - Trỏ về bảng/thực thể nào (VD: `Request`)
- `DomainFilter` (nvarchar MAX) - JQL/JSON filter mặc định (VD: `[("Status", "=", "Approved")]`)
- `ViewModes` (varchar 100) - Các chế độ xem cho phép (VD: `tree,kanban,form,graph`)

**2. Bảng `UIViews` (Lưu kiến trúc giao diện động)**
- `ViewID` (UUID, PK)
- `ViewName` (nvarchar 100)
- `TargetModel` (varchar 100) - Thuộc Model nào (VD: `Request`)
- `ViewType` (varchar 20) - VD: `tree` (List), `kanban` (Board), `form` (Form chi tiết), `dashboard` (Widget)
- `ArchitectureXML` (nvarchar MAX) - XML/JSON định nghĩa cấu trúc UI. (Ví dụ: Định nghĩa trong Kanban có Cột A, Cột B, thẻ hiển thị trường tên, trường tiền...).

**3. Bảng `UserFilters` (Bộ lọc cá nhân lưu lại)**
- `FilterID` (UUID, PK)
- `UserID` (UUID, FK)
- `TargetModel` (varchar 100)
- `FilterName` (nvarchar 100) - VD: "Đơn mua hàng của tôi tháng này"
- `DomainFilter` (nvarchar MAX) - Cấu trúc mảng/chuỗi Query JSON
- `GroupBy` (nvarchar 255) - Trạng thái nhóm (VD: Group by `Department`)

**4. Bảng `DashboardWidgets` (Dành cho Dashboard View)**
- `WidgetID` (UUID, PK)
- `WidgetName` (nvarchar 100) - VD: "Tổng đơn chờ mua"
- `WidgetType` (varchar 50) - Phân loại hiển thị: `COUNTER`, `PIE_CHART`, `MINI_LIST`
- `TargetModel` (varchar 100) 
- `DomainQuery` (nvarchar MAX) - Câu lệnh lọc số liệu để đếm

