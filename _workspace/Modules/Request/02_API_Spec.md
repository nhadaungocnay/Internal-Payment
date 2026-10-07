# Request: Đặc tả Hợp đồng API (API Specification & Endpoints)

## 1. Quy chuẩn Chung
- **Base URL:** `/api/v1/requests`
- **Header:** `Authorization: Bearer <jwt_token>`, `Content-Type: application/json`

---

## 2. Danh mục API Endpoints Chi tiết

### 2.1 Tạo mới Đề xuất Mua sắm (`POST /api/v1/requests`)
- **Request Body DTO:**
```json
{
  "Title": "Đề xuất mua sắm 5 bộ máy tính để bàn cho phòng Kỹ thuật",
  "TransactionTypeID": "uuid-transaction-type",
  "BudgetPeriodID": "uuid-budget-period",
  "ExpectedDate": "2026-10-25",
  "Details": [
    {
      "ProductID": "uuid-product-pc",
      "ProductName": "Máy tính Dell OptiPlex 7090",
      "UnitPrice": 18000000,
      "Quantity": 5,
      "Amount": 90000000,
      "Description": "Cấu hình Core i7, 32GB RAM, 512GB SSD"
    }
  ]
}
```
- **Response Shape (201 Created):**
```json
{
  "statusCode": 201,
  "message": "Thêm mới thành công",
  "data": {
    "id": "req-1234-5678-90ab-cdef12345678",
    "Title": "Đề xuất mua sắm 5 bộ máy tính...",
    "TotalAmount": 90000000,
    "TransactionNodeID": "tx-node-uuid",
    "createdAt": "2026-10-07T13:47:00.000Z"
  }
}
```

---

### 2.2 Lấy Danh sách Đề xuất (`GET /api/v1/requests`)
- **Query Params:** `page=1&limit=10&status=PENDING&search=tu-khoa`
- **Response Shape (200 OK):**
```json
{
  "statusCode": 200,
  "data": [
    {
      "id": "req-1234",
      "Title": "Đề xuất mua sắm thiết bị",
      "TotalAmount": 90000000,
      "Requester": { "id": "uuid", "FullName": "Nguyễn Văn A" },
      "TransactionNode": { "CurrentStatus": "PENDING_APPROVAL" }
    }
  ],
  "meta": { "total": 45 }
}
```

---

### 2.3 Xem Chi tiết Đề xuất (`GET /api/v1/requests/:id`)
- **Trả về:** Thông tin chi tiết phiếu đề xuất, danh sách mặt hàng `Details`, thông tin ngân sách tạm giữ và lịch sử duyệt.

---

### 2.4 Cập nhật Đề xuất (`PUT /api/v1/requests/:id`)
- **Chức năng:** Cập nhật thông tin phiếu đề xuất (khi còn ở trạng thái nháp `DRAFT`).

---

### 2.5 Trình duyệt Đề xuất (`POST /api/v1/requests/:id/submit`)
- **Chức năng:** Chuyển trạng thái sang quy trình duyệt chủ trương của Workflow Engine.
