# Internal Payment System (Hệ thống Thanh toán Nội bộ)

Hệ thống quản lý đề nghị thanh toán, tạm ứng, hoàn ứng, bảng lương và kiểm soát ngân sách 5-Bucket (Allocated, Adjustment, Reserved, Payable, Advanced, Committed).

- **Backend:** NestJS + TypeORM (`backend/`)
- **Frontend:** Next.js (`frontend/`)
- **Database:** Hỗ trợ Multi-RDBMS — **PostgreSQL 15** (khuyên dùng), **SQL Server 2022**, và **SQLite** (local dev/test)

---

## Cách 1: Cài đặt Local Development

```bash
git clone <repo-url>
cd thanh-toan-noi-bo

# 1. Backend
cd backend
cp .env.example .env
npm ci
npm run start:dev

# 2. Frontend (mở terminal mới)
cd frontend
npm ci
npm run dev
```

Mở trình duyệt tại `http://localhost:3000`.

---

## Cách 2: Triển khai Production bằng Docker Compose (PostgreSQL 15 — Khuyên dùng)

1. Tạo file `.env` ở thư mục gốc (hoặc trong `backend/.env` tùy cấu hình `docker-compose.yml`), điền đầy đủ các biến bảo mật:
   - `JWT_SECRET`: Chuỗi ngẫu nhiên ≥ 32 ký tự
   - `DB_TYPE=postgres`, `DB_HOST`, `DB_PORT=5432`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE`
   - `CORS_ORIGINS`: Domain thật của Frontend (ví dụ `https://pay.company.com`)
   - Cấu hình SMTP nếu bật gửi email thông báo
2. Khởi chạy toàn bộ hệ thống:
   ```bash
   docker-compose up -d --build
   ```
3. Kiểm tra trạng thái:
   - Health check Backend: `GET http://localhost:3001/health` → `200 OK`
   - Setup status: `GET http://localhost:3001/system-setup/status` → `200 OK`

---

## Cách 3: Triển khai Production bằng Docker Compose (SQL Server 2022)

1. Cấu hình biến môi trường cho SQL Server:
   ```env
   DB_TYPE=mssql
   DB_PORT=1433
   DB_ENCRYPT=true
   DB_TRUST_SERVER_CERTIFICATE=true
   MSSQL_SA_PASSWORD=<StrongPassword!123>
   ```
2. Khởi chạy với file compose dành cho SQL Server:
   ```bash
   docker-compose -f docker-compose.mssql.yml up -d --build
   ```

---

## Cách 4: Cài đặt trực tiếp lên Server không dùng Docker (Bare-metal / VPS)

### Yêu cầu hệ thống
- **Node.js 20 LTS** + `npm`
- **PostgreSQL 15+** hoặc **SQL Server 2022+** (tạo sẵn 1 database trống, ví dụ `internal_payment`)
- **PM2** (`npm install -g pm2`)
- **Nginx** (hoặc Caddy) để làm Reverse Proxy & bọc HTTPS/SSL

### 1. Build & chạy Backend
```bash
cd backend
cp .env.example .env
# Sửa .env: NODE_ENV=production, PORT=3001, DB_TYPE=postgres (hoặc mssql),
# DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_DATABASE, JWT_SECRET, CORS_ORIGINS
npm ci
npm run build
pm2 start dist/main.js --name ttnb-backend
```
> Backend tự chạy 11 TypeORM migrations khi khởi động nếu bật `DB_MIGRATIONS_RUN=true`. Nếu muốn chạy tay trước: `npm run migration:run`.

### 2. Build & chạy Frontend
```bash
cd frontend
# Tạo .env.production với:
# NEXT_PUBLIC_API_URL=https://your-domain.com/api
npm ci
npm run build
pm2 start npm --name ttnb-frontend -- start
```

### 3. Lưu tiến trình PM2
```bash
pm2 save
pm2 startup
```

### 4. Cấu hình Nginx Reverse Proxy (mẫu)
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location /api/ {
        proxy_pass http://127.0.0.1:3001/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
    }
}
```
Cài đặt SSL miễn phí bằng Certbot:
```bash
sudo certbot --nginx -d your-domain.com
```

---

## Khởi tạo lần đầu & Checklist Production

1. **Khởi tạo hệ thống:** Truy cập `https://your-domain.com` → hệ thống tự điều hướng tới `/vi/setup` để tạo tài khoản Admin và thông tin công ty.
2. **Bảo mật:** Đảm bảo `JWT_SECRET` ≥ 32 ký tự, `CORS_ORIGINS` giới hạn đúng domain, và toàn bộ traffic chạy qua **HTTPS**.
3. **Sao lưu:** Thiết lập cron backup database định kỳ (`pg_dump` cho PostgreSQL hoặc `BACKUP DATABASE` cho SQL Server).
