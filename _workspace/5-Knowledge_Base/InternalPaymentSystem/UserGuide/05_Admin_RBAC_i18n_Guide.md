# Hướng dẫn Quản trị Hệ thống (RBAC, Ngôn ngữ & Dữ liệu mẫu)

## 1. Quản lý Người dùng & Phân quyền (`/admin/users`, `/admin/roles`)
- Tạo `Role` (ADMIN, CFO, ACCOUNTANT, MANAGER, USER, HR) và phân quyền chi tiết theo từng bảng (`ModelAccess`: Read/Create/Update/Delete) và Menu (`AppMenu`).
- Gán `User` liên kết với `Employee` (để xác định phòng ban và cấp duyệt trong `ApprovalTree`).

## 2. Cấu hình Workspace & Đa ngôn ngữ
- **Workspace Settings (`/admin/workspace-settings`):** Tùy chỉnh trạng thái hiển thị trên từng thẻ của 4 Workspace (lưu tập trung tại key `WORKSPACE_SETTINGS`).
- **Bộ ngôn ngữ (`/admin/translations`):** Hệ thống tự động nạp sẵn `vi` (Tiếng Việt) và `en` (English) với 32 key chuẩn ngay khi khởi tạo.

## 3. Nạp Dữ liệu mẫu (`/admin/test-data`)
- Dùng cho môi trường Test/Demo: Bấm nút nạp dữ liệu mẫu để tạo nhanh Phòng ban, Nhân viên, Quỹ ngân sách, Tờ trình, Tạm ứng, Thanh toán và tự động đồng bộ `SemanticStage` 5 rổ tiền cho toàn bộ Workflow.
