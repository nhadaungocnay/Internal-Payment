# Workspace: Đặc tả Yêu cầu Nghiệp vụ (BRD)

## 1. Tổng quan Nghiệp vụ
Quản trị môi trường làm việc đa doanh nghiệp (Multi-tenant Workspace), cho phép một tập đoàn quản lý nhiều công ty thành viên độc lập về số liệu nhưng dùng chung nền tảng.

## 2. Quy tắc Nghiệp vụ
- Mọi dữ liệu giao dịch (`Transaction`, `Budget`, `Payment`) đều được gắn kèm `WorkspaceID` để cô lập dữ liệu.
- Quản trị viên cấp cao (Super Admin) có thể chuyển đổi linh hoạt giữa các Workspace.
