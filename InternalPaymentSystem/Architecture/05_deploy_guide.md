# 5. Deployment Guide (Hướng Dẫn Triển Khai)

## 5.1. Yêu Cầu Môi Trường (Prerequisites)
- **Node.js:** v18.x trở lên
- **Database:** PostgreSQL v13.x trở lên
- **Package Manager:** npm (v9.x)
- **Redis:** (Tùy chọn cho cache và Socket.IO pub/sub)

## 5.2. Biến Môi Trường (Environment Variables)
Tạo file `.env` tại thư mục `backend/` dựa trên mẫu `.env.example`:
```env
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=secret
DB_DATABASE=internal_payment_db
JWT_SECRET=super_secret_jwt_key
```

## 5.3. Quy Trình Build & Chạy (Build & Run)

### Chạy Local (Môi trường Dev)
```bash
# 1. Cài đặt dependencies
cd backend
npm install

# 2. Khởi chạy Database qua Docker (nếu có)
docker-compose up -d

# 3. Chạy server NestJS ở chế độ watch
npm run start:dev
```

### Triển Khai Production (Môi trường Thực Tế)
```bash
# 1. Cài đặt dependencies (chỉ gói production)
npm ci --only=production

# 2. Build mã nguồn từ TypeScript sang JavaScript
npm run build

# 3. Chạy lệnh Migration Database
npm run typeorm migration:run

# 4. Khởi chạy ứng dụng (Sử dụng PM2 hoặc Node trực tiếp)
pm2 start dist/main.js --name "internal-payment-api"
```

## 5.4. Kịch Bản Rollback (Rollback Plan)
- Nếu bản deploy gây lỗi hệ thống, tiến hành revert source code về Hash commit trước đó.
- Revert Database: `npm run typeorm migration:revert`.
- Restart PM2 service.
