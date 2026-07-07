# Hướng dẫn Cài đặt & Triển khai Hệ thống (DEPLOY.md)

Tài liệu này hướng dẫn chi tiết cách cài đặt và triển khai Hệ thống Thanh toán Nội bộ trên các môi trường khác nhau.

---

## 1. Yêu cầu Hệ thống
- **Node.js**: Phiên bản 18+ (Đã thử nghiệm hoạt động tốt trên v24.14.0).
- **Cơ sở dữ liệu**:
  - **Môi trường Dev**: Sử dụng SQLite (Không cần cài đặt thêm).
  - **Môi trường Production**: Hỗ trợ Microsoft SQL Server (MSSQL).
- **Docker & Docker Compose** (Tùy chọn: dùng để dựng nhanh MSSQL Server).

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
PORT=3000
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
NEXT_PUBLIC_API_URL=http://localhost:3000
```

### Bước 3: Tự động khởi tạo dữ liệu mặc định (Auto-seeding)
Hệ thống sẽ tự động khởi tạo vai trò quản trị `ADMIN`, tài khoản đăng nhập mặc định `admin` / `admin` và các danh mục hệ thống cơ bản ngay khi ứng dụng Backend được khởi động lần đầu tiên. Do đó bạn không cần chạy thêm bất kỳ lệnh seeding thủ công nào.

### Bước 4: Khởi chạy chế độ Development
- **Khởi chạy Backend (Cổng 3000)**:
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

## 3. Triển khai Production (với Docker & MSSQL Server)

### Bước 1: Khởi động MSSQL Server qua Docker
Chạy lệnh docker-compose ở thư mục gốc để khởi chạy MSSQL Container:
```bash
docker-compose up -d
```

### Bước 2: Cập nhật cấu hình Backend kết nối tới MSSQL
Chỉnh sửa file `backend/.env` để kết nối vào MSSQL Server:
```env
PORT=3000
DB_TYPE=mssql
DB_HOST=localhost
DB_PORT=1433
DB_USERNAME=sa
DB_PASSWORD=YourStrong!Passw0rd
DB_DATABASE=InternalPayment
DB_SYNCHRONIZE=true
JWT_SECRET=thay-doi-khoa-secret-nay-khi-deploy-that
```

### Bước 3: Build & Chạy Production
- **Backend**:
  ```bash
  cd backend
  npm run build
  npm run start:prod
  ```
- **Frontend**:
  ```bash
  cd frontend
  npm run build
  npm run start
  ```
  *(Để chạy cổng khác 3000 mặc định của Next.js, cấu hình `PORT=3001` trong file `.env` trước khi build)*
