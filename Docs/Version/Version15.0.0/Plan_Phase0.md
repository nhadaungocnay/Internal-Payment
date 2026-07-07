# PHASE 0 - KẾ HOẠCH KỸ THUẬT CHI TIẾT (TECHNICAL PLAN)

## 1. Mục tiêu (Goals)
Thiết lập nền móng hạ tầng hệ thống (Core System Foundation) bao gồm Database Schema, Backend (NestJS), và Frontend (Next.js).

## 2. Kế hoạch của [DBA] - Database Architect
- Cập nhật thư mục `_workspace/db_schema_draft.md` để lưu vết thiết kế Database.
- **Khởi tạo các Entities (TypeORM) trong Backend (`src/entities/core/`):**
  - `User`: Chứa thông tin đăng nhập (Email, PasswordHash).
  - `Role` & `ModelAccess`: Xử lý RBAC (Role-Based Access Control).
  - `AppMenu`: Cấu hình Menu động (Dynamic Menu) dạng Tree.
  - `SystemConfig`: Lưu các biến toàn cục (Key-Value).
  - `Attachment`: Lưu vết tệp đính kèm.
  - `Notification`: Quản lý thông báo hệ thống.
  - `AuditLog`: Log lịch sử thay đổi (Subscriber).
  - `JobSchedule`: Quản lý lịch chạy ngầm.

## 3. Kế hoạch của [BE] - Backend Engineer
- Cập nhật thư mục `_workspace/backend_design.md` để lưu vết kiến trúc.
- **Khởi tạo Project NestJS:** Chạy lệnh `npx @nestjs/cli new .` trong thư mục `backend/` (Xóa `.gitkeep` nếu cần).
- **Cài đặt thư viện Core:** `@nestjs/typeorm`, `typeorm`, `mssql` (hoặc `pg`), `@nestjs/jwt`, `@nestjs/passport`, `winston`, `@nestjs/swagger`.
- **Cấu hình TypeORM:** Đọc config từ biến môi trường (`.env`).
- **Module Auth & Users:** Triển khai JWT Login và RBAC Guards (`RolesGuard`, `PermissionsInterceptor`).
- **Module SystemConfig & Menu:** Triển khai API CRUD cơ bản cho cấu hình hệ thống và menu động.

## 4. Kế hoạch của [FE] - Frontend Engineer
- Cập nhật thư mục `_workspace/frontend_design.md` để lưu vết kiến trúc.
- **Khởi tạo Project Next.js:** Chạy lệnh `npx create-next-app@latest . --typescript --tailwind --eslint --app` trong thư mục `frontend/`.
- **Cài đặt thư viện Core:** `zustand` (State management), `axios` (API Client), `@ant-design/nextjs-registry` hoặc UI lib tương đương, `lucide-react` (Icons).
- **Cấu hình Axios Interceptor:** Gắn JWT token vào Header, xử lý lỗi 401 (Refresh Token/Redirect to Login).
- **Xây dựng Global Layout:** Component Sidebar động (Render từ API `/menus`), Header có thanh Search và Avatar.
- **Xây dựng Màn hình:** Login Page (UI Split) và Admin System Config (DataGrid chỉnh sửa Inline).
