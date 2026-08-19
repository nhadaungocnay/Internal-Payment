# Hướng dẫn thiết lập Database: SQLite

## 1. Yêu cầu hệ thống
- Không yêu cầu cài đặt Docker hay bất cứ SQL Server nào.
- Dành cho môi trường phát triển (Development) nhanh hoặc Unit Test.
- Package `better-sqlite3` đã được định nghĩa trong `package.json`.

## 2. Các bước cấu hình Backend
1. Copy nội dung từ file `.env.example` trong thư mục này và dán vào file `.env` tại thư mục `backend/` của bạn.
2. File Database (ví dụ `dev.sqlite`) sẽ được tạo tự động ngay bên trong thư mục `backend/` khi Backend chạy.

## 3. Khởi chạy
```bash
cd backend
npm run start:dev
```

## 4. Lưu ý
- **Không sử dụng SQLite cho Production** do SQLite là một serverless database, không hỗ trợ tốt việc ghi đồng thời (concurrency writes) và không phù hợp với kiến trúc nhiều server phân tán. Môi trường Production khuyên dùng PostgreSQL hoặc MSSQL.
