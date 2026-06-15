# KẾ HOẠCH TRIỂN KHAI V1.1.0 (TypeORM Entities Generation & SQLite Setup)

- **Role:** Database Architect & Backend Engineer
- **Mục tiêu:** Sinh code tự động toàn bộ TypeORM Entities từ chuẩn thiết kế V6 (`Budget_V6.ndm2`) và thiết lập cơ sở dữ liệu SQLite cho môi trường Local.

## Các công việc:
1. Xóa toàn bộ Entity cũ bị nhiễu do Version 4 để lại.
2. Viết Python Generator đọc file JSON NDM2.
3. Chuyển đổi Data types (uniqueidentifier -> uuid), kết nối Foreign Key thành quan hệ `@ManyToOne`.
4. Sinh ra 47 file `.entity.ts` hoàn chỉnh.
5. Cập nhật `app.module.ts` tự động.
6. Đồng bộ hóa (Sync) TypeORM để tạo file `dev-database.sqlite`.
