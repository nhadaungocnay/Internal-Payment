# Hướng dẫn thiết lập Database: MSSQL (Microsoft SQL Server)

## 1. Yêu cầu hệ thống
- Database MSSQL Server (được cài trực tiếp trên máy hoặc chạy qua Docker/Server nội bộ).
- Khuyên dùng ở môi trường **Production**.

## 2. Các bước cấu hình Backend
1. Đảm bảo Database Server đang hoạt động và cho phép kết nối qua cổng mặc định `1433`.
2. Tạo trước một database trống tên là `InternalPayment` trên MSSQL Server.
3. Copy nội dung từ file `.env.example` trong thư mục này và dán vào file `.env` tại thư mục `backend/` của bạn.
4. Chỉnh sửa thông số (như `DB_HOST`, `DB_USERNAME`, `DB_PASSWORD`) trong file `.env` để trỏ đúng vào server MSSQL.
   
## 3. Khởi chạy
```bash
cd backend
npm run start:dev (hoặc npm run start:prod)
```

## 4. Lưu ý quan trọng
- **DB_SYNCHRONIZE**: Trong cấu hình mẫu, biến này được thiết lập là `false`. Điều này là bắt buộc trên môi trường MSSQL Production để tránh mất dữ liệu (TypeORM có thể drop table hoặc cột). Bạn phải chạy Script Migration hoặc import Database dump thủ công trước khi deploy code mới.
