# Kế hoạch Thiết lập Môi trường chạy (Runnable Environment Setup) v1.0.1

Mục tiêu của kế hoạch này là biến các tệp mã nguồn khung (Skeleton) mà chúng ta vừa tạo ra ở Version 1 thành một hệ thống web thực thụ có thể "khởi chạy" (build & run) được trên máy tính cục bộ.

## 1. Khởi tạo Cơ sở dữ liệu (MSSQL)
Tạo môi trường mô phỏng SQL Server ngay trên máy tính cục bộ thông qua Docker để Backend có chỗ kết nối tới.
- **docker-compose.yml:** Sử dụng image `mcr.microsoft.com/mssql/server:2022-latest`.
- Thiết lập port `1433` và mật khẩu `sa` mặc định.

## 2. Thiết lập Môi trường Backend (NestJS)
Đóng gói các file Service và Entity rời rạc thành một ứng dụng NestJS hoàn chỉnh.
- **backend/package.json:** Khai báo các thư viện cần thiết: `@nestjs/core`, `@nestjs/typeorm`, `typeorm`, `mssql`, `isolated-vm`.
- **backend/tsconfig.json:** Cấu hình trình biên dịch TypeScript chuẩn cho NestJS.
- **backend/src/app.module.ts:** File trung tâm kết nối Database qua TypeORM và import tất cả các Services.
- **backend/src/main.ts:** Điểm khởi chạy (Entry point) của máy chủ Backend (chạy ở port 3000).

## 3. Thiết lập Môi trường Frontend (Next.js)
Biến các file Components và Pages thành một ứng dụng Next.js.
- **frontend/package.json:** Khai báo thư viện: `next`, `react`, `tailwindcss`, `reactflow`.
- **frontend/tailwind.config.js & postcss.config.js:** Cấu hình engine CSS để sử dụng các class của Tailwind.
- **frontend/tsconfig.json:** Cấu hình TypeScript cho Next.js.

## 4. Automation & Verification Plan
- Sẽ tạo một Script cài đặt tự động (`setup.sh`) để chạy `npm install` cho cả 2 thư mục và `docker-compose up -d`.
- Yêu cầu môi trường máy cần cài sẵn Node.js và Docker.
