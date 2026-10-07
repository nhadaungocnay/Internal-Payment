# Payment: Đặc tả Hợp đồng API (API Specification & Endpoints)

## 1. Quy chuẩn Chung (Global Conventions)
- **Base URL:** `/api/v1/payments`
- **Header:** `Authorization: Bearer <jwt_token>`, `Content-Type: application/json`
- **Throttling Protection:** Áp dụng `ThrottlerGuard` (Tối đa 10 requests / 60 giây cho các thao tác ghi).

---

## 2. Danh mục API Endpoints Chi tiết

### 2.1 Tạo mới Phiếu Thanh toán (`POST /api/v1/payments`)
- **Phân quyền:** `ROLE_USER`, `ROLE_REQUESTER`
- **Request Body DTO (`CreatePaymentDto`):**
```json
{
  "Title": "Thanh toán tiền thuê văn phòng Tháng 10/2026",
  "TransactionTypeID": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "PaymentType": "CONTRACT_DIRECT",
  "ExpectedPaymentDate": "2026-10-15",
  "BudgetPeriodID": "e4b1a642-1234-4567-89ab-cdef01234567",
  "RequestID": null,
  "AdvanceClearingTransaction": false,
  "Details": [
    {
      "ExpenseID": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
      "Description": "Tiền thuê mặt bằng tầng 5",
      "EmployeeAmount": 45000000
    },
    {
      "ExpenseID": "b2c3d4e5-f6a7-8901-bcde-f12345678901",
      "Description": "Phí quản lý tòa nhà",
      "EmployeeAmount": 5000000
    }
  ],
  "Advances": [
    { "AdvanceID": "uuid-phieu-tam-ung", "Amount": 10000000 }
  ]
}
```
- **Response Shape (201 Created):**
```json
{
  "statusCode": 201,
  "message": "Thêm mới thành công",
  "data": {
    "id": "c3d4e5f6-a7b8-9012-cdef-123456789012",
    "Title": "Thanh toán tiền thuê văn phòng Tháng 10/2026",
    "TotalAmount": 50000000,
    "PaymentType": "CONTRACT_DIRECT",
    "TransactionNodeID": "d4e5f6a7-b8c9-0123-def0-123456789012",
    "createdAt": "2026-10-07T13:42:00.000Z"
  }
}
```

---

### 2.2 Lấy Danh sách Phiếu Thanh toán (`GET /api/v1/payments`)
- **Query Params:** `page=1&limit=10&status=PENDING&paymentType=CONTRACT_FROM_REQUEST&search=tu-khoa`
- **Response Shape (200 OK):**
```json
{
  "statusCode": 200,
  "data": [
    {
      "id": "uuid-phieu",
      "Title": "Tiêu đề phiếu",
      "TotalAmount": 50000000,
      "AccountantTotalAmount": 50000000,
      "PaymentType": "CONTRACT_FROM_REQUEST",
      "ExpectedPaymentDate": "2026-10-15",
      "Requester": { "id": "uuid", "FullName": "Nguyễn Văn A" },
      "TransactionNode": { "id": "uuid", "CurrentStatus": "PENDING_APPROVAL" }
    }
  ],
  "meta": { "total": 120 }
}
```

---

### 2.3 Xem Chi tiết Phiếu Thanh toán (`GET /api/v1/payments/:id`)
- **URL:** `/api/v1/payments/:id?summary=false`
- **Trả về:** Toàn bộ thông tin Header, danh sách chi tiết `Details`, danh sách đề xuất liên kết `Requests`, danh sách cấn trừ tạm ứng `Advances` và lịch sử luồng duyệt.

---

### 2.4 Xem Tóm tắt Thanh toán (`GET /api/v1/payments/:id/summary`)
- **Chức năng:** Trả về nhanh các số liệu tổng hợp: Tổng tiền nhân viên đề nghị, Kế toán duyệt, Nguồn trừ ngân sách (`TotalReservedConsumed`, `TotalAvailableConsumed`).

---

### 2.5 Cập nhật Phiếu Thanh toán (`PUT /api/v1/payments/:id`)
- **Request Body DTO (`UpdatePaymentDto`):** Cho phép sửa tiêu đề, ngày thanh toán dự kiến, và kế toán điều chỉnh `AccountantAmount` trên từng dòng chi tiết.

---

### 2.6 Trình duyệt Phiếu Thanh toán (`POST /api/v1/payments/:id/submit`)
- **Chức năng:** Chuyển trạng thái từ nháp (`DRAFT`) sang quy trình phê duyệt chính thức của Workflow Engine.
