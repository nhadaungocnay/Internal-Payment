# Hướng dẫn thiết lập Database: PostgreSQL

## 1. Yêu cầu hệ thống
- Đã cài đặt **Docker** và **Docker Compose**.

## 2. Các bước khởi chạy
1. **Khởi động Container Database:**
   Mở terminal tại thư mục gốc của dự án (nơi chứa file `docker-compose.yml`) và chạy lệnh sau:
   ```bash
   docker-compose up -d
   ```
   Lệnh này sẽ tải image `postgres:15-alpine` và khởi động container database với các thông số cấu hình mặc định.

2. **Cập nhật file `.env` cho Backend:**
   Copy nội dung từ file `.env.example` trong thư mục này và dán vào file `.env` tại thư mục `backend/` của bạn.
   
3. **Chạy Backend:**
   ```bash
   cd backend
   npm run start:dev
   ```
   Backend sẽ tự động kết nối vào PostgreSQL đang chạy tại cổng `5432` và đồng bộ (synchronize) các bảng dữ liệu nhờ cấu hình `DB_SYNCHRONIZE=true`.

## 3. Quản lý dữ liệu (Dành cho Developer)
- Bạn có thể sử dụng các tool quản lý database như **DBeaver**, **PgAdmin** hoặc **TablePlus** để kết nối vào database với thông số:
  - Host: `localhost`
  - Port: `5432`
  - User: `postgres`
  - Password: Mật khẩu bạn đã thiết lập trong file `.env` (ví dụ: `your_db_password_here`)
  - Database: `internal_payment`

## Lưu ý Môi trường Production
Khi deploy lên Production, tuyệt đối đổi `DB_SYNCHRONIZE=false` để tránh mất mát dữ liệu do TypeORM tự động sửa đổi schema. Bạn nên sử dụng Migrations thay vì Synchronize.
