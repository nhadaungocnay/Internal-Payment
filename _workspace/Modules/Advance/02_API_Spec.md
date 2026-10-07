# Advance: Đặc tả Hợp đồng API (API Specification & Endpoints)

## 1. Quy chuẩn Chung (Global Conventions)
- **Base URL:** `/api/v1/advance` và `/api/v1/advance-refund`
- **Header:** `Authorization: Bearer <jwt_token>`, `Content-Type: application/json`

---

## 2. Danh mục API Endpoints Chi tiết

### 2.1 Quản lý Phiếu Tạm Ứng (`AdvanceController`)

#### 2.1.1 Tạo mới Phiếu Tạm ứng (`POST /api/v1/advance`)
- **Request Body DTO:**
```json
{
  "Title": "Tạm ứng chi phí công tác Hà Nội - Khách hàng ABC",
  "Description": "Chi phí vé máy bay, khách sạn và tiếp khách 4 ngày",
  "AdvanceAmount": 15000000,
  "BudgetPeriodID": "e4b1a642-1234-4567-89ab-cdef01234567",
  "ExpectedClearingDate": "2026-10-30",
  "TransactionTypeID": "uuid-transaction-type"
}
```
- **Response (201 Created):**
```json
{
  "statusCode": 201,
  "message": "Tạo phiếu tạm ứng thành công",
  "data": {
    "id": "adv-1234-5678-90ab-cdef12345678",
    "Title": "Tạm ứng chi phí công tác Hà Nội...",
    "AdvanceAmount": 15000000,
    "ClearingAmount": 0,
    "RemainingClearingAmount": 15000000,
    "ExpectedClearingDate": "2026-10-30",
    "createdAt": "2026-10-07T13:44:00.000Z"
  }
}
```

#### 2.1.2 Tra cứu Công nợ Tạm ứng Cá nhân (`GET /api/v1/advance/my-debt`)
- **Query Params:** `employeeId=uuid (optional)`
- **Response (200 OK):**
```json
{
  "statusCode": 200,
  "data": {
    "employeeId": "uuid-nv",
    "totalAdvance": 30000000,
    "totalCleared": 10000000,
    "totalRemainingDebt": 20000000,
    "overdueCount": 1,
    "activeAdvances": [
      {
        "id": "adv-123",
        "title": "Tạm ứng tháng 9",
        "advanceAmount": 20000000,
        "remainingAmount": 20000000,
        "expectedClearingDate": "2026-10-01",
        "isOverdue": true
      }
    ]
  }
}
```

#### 2.1.3 Lấy Danh sách Phiếu Tạm ứng (`GET /api/v1/advance`)
- **Query Params:** `page=1&limit=10&status=PENDING&isOverdue=true&search=tu-khoa`

#### 2.1.4 Trình duyệt Phiếu Tạm ứng (`POST /api/v1/advance/:id/submit`)
- **Chức năng:** Gửi phiếu tạm ứng vào luồng phê duyệt chính thức.

---

### 2.2 Quản lý Hoàn Ứng Tiền Thừa (`AdvanceRefundController`)

#### 2.2.1 Tạo Phiếu Hoàn Ứng (`POST /api/v1/advance-refund`)
- **Request Body:**
```json
{
  "AdvanceID": "adv-1234-5678-90ab-cdef12345678",
  "Title": "Hoàn tiền tạm ứng công tác còn thừa",
  "Amount": 3000000,
  "RefundDate": "2026-10-20",
  "Method": "BANK", // CASH, BANK, SALARY_DEDUCTION
  "Reason": "Tiền phòng khách sạn ít hơn dự kiến"
}
```

#### 2.2.2 Lấy Danh sách Phiếu Hoàn Ứng (`GET /api/v1/advance-refund`)
- **Query Params:** `advanceId=uuid&method=BANK`
