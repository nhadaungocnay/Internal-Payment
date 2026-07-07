# KẾ HOẠCH NÂNG CẤP SYSTEM MODULES & QUẢN LÝ PHÂN QUYỀN (VERSION 11.0.0)

**Author:** Database Architect / Backend Engineer / Frontend Engineer
**Status:** APPROVED

---

## 1. PHÂN TÍCH VẤN ĐỀ VÀ MỤC TIÊU
Các yêu cầu của Sếp hướng tới việc đưa hệ thống tiệm cận với kiến trúc chuẩn ERP Odoo:
1. Có bảng quản lý Metadata của hệ thống (Modules, Models/Bảng dữ liệu, Fields).
2. `UIAction` không chỉ trỏ chung chung vào Model mà có thể trỏ thẳng vào một `UIView` cụ thể.
3. Phân quyền (RBAC) chi tiết đến từng Object/Model (Create, Read, Update, Delete) thay vì chỉ cấp quyền theo chuỗi String chung chung.
4. Xử lý các UX/UI nhỏ gọn (Danh sách thả xuống cho Menu Cha, chặn tạo mới AuditLog, xử lý lỗi fallback khi thiếu View).

## 2. GIẢI PHÁP ĐỀ XUẤT (TECHNICAL DESIGN)

### 2.1. System Module & System Model (ir.module & ir.model)
Tạo mới các Entity để quản lý cấu trúc dữ liệu của hệ thống:
- **`SystemModule`**: Quản lý các phân hệ lớn (Ví dụ: `Expense`, `Budget`, `Workspace`).
- **`SystemModel`**: Quản lý các bảng dữ liệu con trong một Module (Ví dụ: `ExpenseCategory`, `ExpenseItem` thuộc module `Expense`).
- **`SystemField`**: Quản lý các trường dữ liệu của Model.
- Từ nay, cấu hình `targetModel` ở các View và Action sẽ chuyển từ `select` (cứng) sang `many2one` trỏ vào bảng `SystemModel`.

### 2.2. Phân Quyền Chi Tiết (Granular Permissions)
Đập bỏ bảng `core_permissions` hiện tại và thay thế bằng **`ModelAccess` (Tương đương `ir.model.access` của Odoo)**:
- Liên kết: Role (Nhóm quyền) <---> SystemModel (Mục/Bảng dữ liệu).
- Các cột quyền hạn (Booleans): `canRead`, `canWrite`, `canCreate`, `canDelete`.
- Như vậy, Admin có thể cấu hình: Role "Nhân viên" được quyền Read (Xem) `ExpenseCategory` nhưng không được quyền Create (Tạo mới).

### 2.3. UI Action -> UI View Binding
- Thêm trường `viewId` (`uuid`, nullable, ManyToOne) vào bảng `sys_ui_actions`.
- Nếu Admin chọn một View cụ thể trong `UIAction`, hệ thống sẽ nạp trực tiếp View đó. Nếu để trống, hệ thống sẽ tự động tìm View theo `targetModel` như hiện tại.

### 2.4. Trải nghiệm người dùng (UX Improvements)
- **Chuẩn hoá Foreign Key (Nhiều-Một):** Tự động rà soát toàn bộ các trường dữ liệu là khoá ngoại (có đuôi `Id`, ví dụ `employeeId` của User, `parentId` của AppMenu) và chuyển thẻ XML sang dạng `type="many2one"` với `relation="[TargetModel]"` để tự động biến thành Dropdown (Select list) thay vì bắt người dùng gõ tay UUID.
- **Xử lý ManyToMany:** Các quan hệ nhiều-nhiều (như Role - Permissions) sẽ có bảng mapping riêng để quản lý, không dùng select list đơn thuần.
- **AuditLog:** Sửa file XML View của `AuditLog`, truyền thêm cờ ẩn nút "Tạo mới". (Trong `DynamicViewEngine`, nếu model là `AuditLog`, nút "Tạo mới" sẽ bị ẩn).
- **Fallback View:** Sửa `DynamicViewEngine`, nếu không tìm thấy `arch` của List View, tự động render một List View cơ bản hoặc thông báo thân thiện thay vì văng lỗi cứng.

---

## 3. THỨ TỰ THỰC HIỆN (EXECUTION PLAN)
1. **Giai đoạn 1 (Entities & DB):** Tạo 4 file Entities mới (`SystemModule`, `SystemModel`, `SystemField`, `ModelAccess`). Cập nhật `Role` và `UIAction`. Chạy lại DB migration.
2. **Giai đoạn 2 (Metadata Seeding):** Viết script Seed tự động đẩy các Model hiện có vào bảng `SystemModel` để có dữ liệu cho Dropdown.
3. **Giai đoạn 3 (XML Views):** Sửa cấu trúc XML của `UIAction`, `UIView`, `AppMenu` để trỏ vào `SystemModel`.
4. **Giai đoạn 4 (Frontend Engine):** Update `DynamicViewEngine` để xử lý fallback views, chặn Create cho `AuditLog` và xử lý logic `viewId` từ Action.
