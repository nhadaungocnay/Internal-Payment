# Hướng dẫn Cài đặt & Triển khai Hệ thống (DEPLOY.md)

Tài liệu này hướng dẫn chi tiết cách cài đặt và triển khai Hệ thống Thanh toán Nội bộ trên các môi trường khác nhau.

---

## 1. Yêu cầu Hệ thống
- **Node.js**: Phiên bản **22+** (bắt buộc cho `isolated-vm@6.x`, đã thử nghiệm trên Node 22 & v24.14.0).
- **Cơ sở dữ liệu**:
  - **Môi trường Dev**: Sử dụng SQLite (Không cần cài đặt thêm).
  - **Môi trường Production**: SQL Server 2022 (mặc định qua Docker Compose).
- **Docker & Docker Compose** (Dùng để dựng SQL Server, Backend và Frontend ở Production).

---

## 2. Các bước Cài đặt Môi trường (Cục bộ / Dev)

### Bước 1: Clone mã nguồn & Cài đặt thư viện
Chạy script `setup.sh` ở thư mục gốc để tự động cài đặt các dependency cho cả Backend và Frontend:
```bash
chmod +x setup.sh
./setup.sh
```

### Bước 2: Thiết lập Biến môi trường (.env)

#### Cấu hình Backend:
Copy file `.env.example` thành `.env` trong thư mục `backend/`:
```bash
cp backend/.env.example backend/.env
```
Nội dung file `.env` mặc định sẽ cấu hình chạy SQLite:
```env
PORT=3002
DB_TYPE=better-sqlite3
DB_DATABASE=dev.sqlite
DB_SYNCHRONIZE=true
JWT_SECRET=super-secret-key-change-me-in-production
```

#### Cấu hình Frontend:
Copy file `.env.example` thành `.env` trong thư mục `frontend/`:
```bash
cp frontend/.env.example frontend/.env
```
Nội dung file `.env` cấu hình cổng chạy frontend và API URL trỏ về Backend:
```env
PORT=3001
NEXT_PUBLIC_API_URL=http://localhost:3002
```

### Bước 3: Khởi tạo lần đầu (Setup)
Đặt `ALLOW_SETUP=true` trong cửa sổ cài đặt đầu tiên, rồi mở màn hình `/setup` để tạo công ty và tài khoản admin. Sau khi cài xong đặt lại `ALLOW_SETUP=false`. (Tài khoản seed `admin` mặc định chỉ được tạo khi `NODE_ENV` là `development` hoặc `test`.)

### Bước 4: Khởi chạy chế độ Development
- **Khởi chạy Backend (Cổng 3002)**:
  ```bash
  cd backend
  npm run start:dev
  ```
- **Khởi chạy Frontend (Cổng 3001)**:
  ```bash
  cd frontend
  npm run dev
  ```
Truy cập ứng dụng tại địa chỉ: [http://localhost:3001](http://localhost:3001)

---

## 3. Triển khai Production (với Docker Compose & SQL Server)

### Bước 1: Thiết lập biến môi trường Production
Tạo file `.env` ở thư mục gốc với các biến bắt buộc (không dùng mật khẩu mặc định):
```env
DB_USERNAME=sa
DB_PASSWORD=<STRONG_RANDOM_DB_PASSWORD>
DB_DATABASE=InternalPayment
JWT_SECRET=<STRONG_RANDOM_SECRET_AT_LEAST_32_CHARS>
CORS_ORIGIN=https://your-domain.example.com
NEXT_PUBLIC_API_URL=https://api.your-domain.example.com
```

### Bước 2: Build & Khởi động toàn bộ stack Docker
```bash
docker compose up -d --build
```
Container `backend` chạy với `DB_SYNCHRONIZE=false` và `DB_MIGRATIONS_RUN=true` để tự động chạy TypeORM migrations trước khi nhận traffic trên cổng `3002`.

### Bước 3: Chạy Production thủ công (Không dùng Docker)
```env
PORT=3002
DB_TYPE=mssql
DB_HOST=localhost
DB_PORT=1433
DB_USERNAME=sa
DB_PASSWORD=<STRONG_RANDOM_DB_PASSWORD>
DB_DATABASE=InternalPayment
DB_SYNCHRONIZE=false
DB_MIGRATIONS_RUN=true
JWT_SECRET=<STRONG_RANDOM_SECRET_AT_LEAST_32_CHARS>
CORS_ORIGIN=https://your-domain.example.com
```
- **Backend**:
  ```bash
  cd backend
  npm run build
  npm run migration:run:prod
  NODE_ENV=production npm run start:prod
  ```
  - **Frontend**:
  ```bash
  cd frontend
  npm run build
  npm run start
  ```
  *(Để chạy cổng khác 3000 mặc định của Next.js, cấu hình `PORT=3001` trong file `.env` trước khi build)*

### Bước 4: Reverse Proxy HTTPS/TLS & Backup
- Sử dụng mẫu cấu hình HTTPS/TLS tại `nginx/ssl.conf.example` (chỉ thay `your-domain.example.com` và đường dẫn chứng chỉ SSL).
- Chạy backup SQL Server định kỳ bằng `scripts/backup.sh` (thư mục đích cấu hình qua `BACKUP_DIR`, giữ mặc định 7 ngày qua `RETENTION_DAYS`):
  ```bash
  ./scripts/backup.sh
  ```

### Bước 5: Dùng SQL Server ngoài (External DB)
`docker-compose.yml` mặc định đã bundled SQL Server 2022. Nếu doanh nghiệp dùng SQL Server có sẵn, dùng file Compose riêng (không kèm container DB):
```bash
docker compose -f docker-compose.external-db.yml up -d --build
```
*(Đặt `DB_PASSWORD` đủ độ phức tạp của SQL Server, `DB_ENCRYPT=true`, `DB_TRUST_SERVER_CERT=false` nếu dùng chứng chỉ hợp lệ.)*
