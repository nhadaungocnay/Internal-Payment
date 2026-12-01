# Hướng dẫn Cài đặt & Triển khai Hệ thống (DEPLOY.md)

Tài liệu này hướng dẫn chi tiết cách cài đặt và triển khai Hệ thống Thanh toán Nội bộ trên các môi trường khác nhau.

---

## 1. Yêu cầu Hệ thống
- **Node.js**: Phiên bản **22+** (bắt buộc cho `isolated-vm@6.x`, đã thử nghiệm trên Node 22 & v24.14.0).
- **Cơ sở dữ liệu**:
  - **Môi trường Dev**: Sử dụng SQLite (Không cần cài đặt thêm).
  - **Môi trường Production**: PostgreSQL 15 (mặc định qua Docker Compose).
- **Docker & Docker Compose** (Dùng để dựng PostgreSQL, Backend và Frontend ở Production).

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

### Bước 3: Tự động khởi tạo dữ liệu mặc định (Auto-seeding)
Hệ thống sẽ tự động khởi tạo vai trò quản trị `ADMIN`, tài khoản đăng nhập mặc định `admin` / `admin` và các danh mục hệ thống cơ bản ngay khi ứng dụng Backend được khởi động lần đầu tiên. Do đó bạn không cần chạy thêm bất kỳ lệnh seeding thủ công nào.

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

## 3. Triển khai Production (với Docker Compose & PostgreSQL)

### Bước 1: Thiết lập biến môi trường Production
Tạo file `.env` ở thư mục gốc với các biến bắt buộc (không dùng mật khẩu mặc định):
```env
DB_USERNAME=postgres
DB_PASSWORD=<STRONG_RANDOM_DB_PASSWORD>
DB_DATABASE=internal_payment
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
DB_TYPE=postgres
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=<STRONG_RANDOM_DB_PASSWORD>
DB_DATABASE=internal_payment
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

### Bước 4: Reverse Proxy HTTPS/TLS & Backup PostgreSQL
- Sử dụng mẫu cấu hình HTTPS/TLS tại `nginx/ssl.conf.example` (chỉ thay `your-domain.example.com` và đường dẫn chứng chỉ SSL).
- Chạy backup PostgreSQL định kỳ (mặc định giữ 14 ngày):
  ```bash
  ./scripts/backup-postgres.sh
  ```

### Bước 5: Triển khai với SQL Server (MSSQL)
Nếu dùng SQL Server 2022 thay cho PostgreSQL, sử dụng file Compose riêng:
```bash
docker compose -f docker-compose.mssql.yml up -d --build
```
*(Đặt `DB_PASSWORD` đủ độ phức tạp của SQL Server, `DB_ENCRYPT=true`, `DB_TRUST_SERVER_CERT=false` nếu dùng chứng chỉ hợp lệ.)*
