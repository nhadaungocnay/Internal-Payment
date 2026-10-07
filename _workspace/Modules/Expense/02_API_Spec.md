# Expense: Đặc tả Hợp đồng API (API Specification & Endpoints)

## 1. Quy chuẩn Chung
- **Base URL:** `/api/v1/expenses`
- **Header:** `Authorization: Bearer <jwt_token>`, `Content-Type: application/json`

---

## 2. Danh mục API Endpoints Chi tiết
- **`GET /api/v1/expenses`**: Lấy danh sách mã chi phí (Hỗ trợ lọc theo phòng ban, trạng thái `is_active`, tìm kiếm từ khóa).
- **`GET /api/v1/expenses/:id`**: Xem chi tiết thông tin và định mức của mã chi phí.
- **`POST /api/v1/expenses`**: Tạo mới mã chi phí (`code`, `name`, `accountCode`, `description`, `maxLimit`).
- **`PUT /api/v1/expenses/:id`**: Cập nhật thông tin mã chi phí.
- **`DELETE /api/v1/expenses/:id`**: Chuyển trạng thái sang `INACTIVE` (Soft Delete / Deactivate).
