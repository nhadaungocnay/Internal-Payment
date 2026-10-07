# [Tên_Module]: Đặc tả Hợp đồng API (API Specification & Contracts)

## 1. Quy chuẩn Chung (Global Conventions)
- **Base URL:** `/api/v1/[module-slug]`
- **Header bắt buộc:** `Authorization: Bearer <token>`, `Content-Type: application/json`
- **Cấu trúc Response Chuẩn (MANDATORY JSON Shape):**
```json
{
  "statusCode": 200,
  "message": "Thành công",
  "data": { ... },
  "meta": { "page": 1, "limit": 10, "total": 100 }
}
```

---

## 2. Danh sách API Endpoints

### 2.1 Tạo mới Đơn ([Create Entity])
- **Method:** `POST`
- **URL:** `/api/v1/[module-slug]`
- **Quyền hạn (RBAC):** `ROLE_USER`, `ROLE_REQUESTER`
- **Request Body DTO:**
```json
{
  "title": "Tên đơn yêu cầu",
  "amount": 5000000,
  "currency": "VND",
  "departmentId": "uuid-phong-ban",
  "description": "Lý do chi tiết",
  "items": [
    { "itemName": "Hạng mục 1", "unitPrice": 2500000, "quantity": 2 }
  ]
}
```
- **Validation Rules:**
  - `title`: String, bắt buộc, tối đa 255 ký tự.
  - `amount`: Number, > 0.
  - `items`: Array, tối thiểu 1 phần tử.

---

### 2.2 Lấy Danh sách có Phân trang & Lọc ([List Entities])
- **Method:** `GET`
- **URL:** `/api/v1/[module-slug]`
- **Query Params:** `page=1&limit=10&status=PENDING&search=tu-khoa`

---

### 2.3 Xem Chi tiết Đơn ([Get Detail])
- **Method:** `GET`
- **URL:** `/api/v1/[module-slug]/:id`

---

### 2.4 Phê duyệt / Từ chối Đơn ([Approve / Reject Action])
- **Method:** `PATCH`
- **URL:** `/api/v1/[module-slug]/:id/approve` (hoặc `/reject`)
- **Request Body:**
```json
{
  "action": "APPROVE", // hoặc "REJECT"
  "comment": "Đồng ý phê duyệt",
  "allocatedBudgetId": "uuid-ngan-sach"
}
```

---

## 3. Public Service Contracts (Dành cho Module khác gọi nội bộ)
```typescript
export interface I[ModuleName]Service {
  getSummaryById(id: string): Promise<[ModuleName]SummaryDto>;
  validateEligibility(id: string): Promise<boolean>;
  lockForPayment(id: string, paymentId: string): Promise<void>;
}
```
