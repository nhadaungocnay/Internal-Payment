# MODULE: MASTER DATA & SETTINGS

## 1. Mục Tiêu (Goal)
Cung cấp bộ dữ liệu nền tảng (Base Data) cho toàn bộ phần mềm hoạt động. Quản lý hệ thống tổ chức, sơ đồ cây và danh mục sản phẩm/chi phí.

## 2. Các Bảng Tham Gia (Entities)
- `Department`, `Employee`, `AprrovalPosition`.
- `Approval`, `ApprovalTree`, `ApprovalDetail`.
- `Expense`, `ExpenseCategory`, `Product`, `Unit`.

## 3. Tính Năng & API Cần Làm
### 3.1. CRUD Danh Mục Tiêu Chuẩn
- Các API GET, POST, PUT, DELETE cho Danh mục phòng ban, sản phẩm, loại chi phí.
- Frontend sẽ thiết kế các bảng Data Grid để Admin nhập liệu tiện lợi.

### 3.2. Quản Lý Sơ Đồ Tổ Chức (Org Chart)
- Thiết lập nhân viên (`Employee`) thuộc về Phòng ban nào.
- Phân quyền (Role-based) cho chức vụ (Position).

### 3.3. Cấu hình Cây Phê Duyệt (Approval Tree Builder)
- Giao diện kéo thả cho phép Admin lập Cây duyệt (Ai duyệt trước, ai duyệt sau dựa theo Limit).
- Dữ liệu lưu vào `ApprovalDetail` và mapping vào `ApprovalTree`.
