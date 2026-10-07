# _Core_MasterData: Module Nền tảng Dùng Chung Toàn Hệ Thống

## 1. Mục đích
Thư mục này quản lý toàn bộ các định nghĩa, dữ liệu danh mục chuẩn và dịch vụ lõi được dùng chung bởi tất cả các module nghiệp vụ trong hệ thống Thanh Toán Nội Bộ.

## 2. Các Thành phần Cốt lõi (Core Services & Entities)

### 2.1 Quản trị Người dùng & Phân quyền (Auth & RBAC)
- **Entities:** `User`, `Role`, `Permission`, `UserRole`
- **Roles chuẩn:**
  - `ADMIN`: Toàn quyền hệ thống.
  - `REQUESTER`: Nhân viên tạo yêu cầu thanh toán/tạm ứng.
  - `DEPARTMENT_HEAD`: Trưởng bộ phận phê duyệt sơ cấp.
  - `ACCOUNTANT`: Kế toán kiểm tra chứng từ & chi tiền.
  - `CFO` / `DIRECTOR`: Ban giám đốc duyệt chi ngân sách lớn.
  - `PURCHASER`: Nhân viên thu mua/vật tư.

### 2.2 Danh mục Master Data Dùng chung
- **Phòng ban (Departments):** Bảng `departments` (Mã, Tên, Trưởng phòng, Mã phòng ban cha).
- **Tiền tệ & Tỷ giá (Currency & Exchange Rates):** Bảng `currencies` (VND, USD, EUR...).
- **Công ty thành viên / Chi nhánh (Companies / Branches):** Bảng `companies`.

### 2.3 Base Class & Interfaces Chuẩn (Standard Base Classes)
- `BaseEntity`: Chứa `id` (UUID), `createdAt`, `updatedAt`, `deletedAt` (Soft delete).
- `ApiResponse<T>`: Chuẩn cấu trúc JSON response (`statusCode`, `message`, `data`, `meta`).
- `GlobalExceptionFilter`: Bắt và chuẩn hóa mọi mã lỗi HTTP 400, 401, 403, 404, 500.
