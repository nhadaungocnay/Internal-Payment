# Đặc tả API: Rate Limiting, Idempotency, Friendly URLs & Watchers

## 1. Headers toàn cục mới (Global Headers)
- `Idempotency-Key`: Bắt buộc đối với các endpoint `POST/PUT/PATCH` tạo/sửa giao dịch để tránh double-submit. Định dạng: `UUID v4`.

## 2. Mã lỗi HTTP bổ sung (HTTP Status Codes)
| Mã lỗi | Lý do | Mô tả |
|-------------|--------|-------------|
| `429 Too Many Requests` | Vượt ngưỡng Rate Limit | Kích hoạt bởi `ThrottlerGuard` khi tần suất request từ 1 IP vượt quá cấu hình (VD: 5 req/phút). |
| `409 Conflict` | Gửi trùng Key (Double Submit) | Kích hoạt bởi `IdempotencyInterceptor` khi phát hiện cùng `Idempotency-Key` trong khoảng thời gian TTL (2 phút). |
| `403 Forbidden` | Vi phạm Phân quyền (IDOR) | Trả về khi người dùng đăng nhập hợp lệ nhưng không nằm trong danh sách được phép xem/sửa giao dịch (`isCreator`, `isBuyer`, `isApprover`, `isWatcher`, `isAdmin`, `hasAuditorRole` = false). |

---

## 3. Các API mới & API bị ảnh hưởng

### 3.1 Nhóm API Friendly URL & Chi tiết Giao dịch chung

#### 1. Lấy chi tiết giao dịch theo Mã số hiển thị (Friendly URL Lookup)
* **Method:** `GET`
* **Path:** `/v1/transactions/code/:code`
* **URL Parameter:** `code` (Mã giao dịch dạng chuỗi, VD: `REQ_OPEX-28`)
* **Headers:** `Authorization: Bearer <token>`
* **Mã lỗi có thể trả về:**
  - `403 Forbidden`: Người dùng không có quyền truy cập tờ trình này.
  - `404 Not Found`: Không tìm thấy mã giao dịch tương ứng.
* **Cấu trúc Response thành công (HTTP 200):**
```json
{
  "id": "89b5c321-70f3-4ec8-a6f9-2a990aebaea0",
  "TransactionSEQ": "REQ_OPEX-28",
  "TransactionTypeCode": "REQUEST",
  "Title": "Mua sắm Laptop văn phòng IT",
  "StatusName": "Chờ Trưởng phòng duyệt",
  "TotalAmount": 44511110,
  "Payload": {
    "id": "bac9f440-86ae-444b-bc0b-ef892aae1b50",
    "Title": "123",
    "Department": { "DepartmentName": "Phòng IT" },
    "BudgetPeriod": { "PeriodName": "Kỳ 2026" },
    "Details": [
      { "id": "...", "ProductName": "Laptop Dell", "Amount": 20000000 }
    ]
  },
  "WorkflowDetails": {
    "CurrentApprover": "Nguyễn Văn IT",
    "History": [
      { "Step": "Trình duyệt", "Actor": "Nguyễn Văn IT", "Date": "2026-07-17T04:43:00Z" }
    ]
  }
}
```

---

### 3.2 Nhóm API Quản lý Người theo dõi (Watcher APIs)

#### 1. Lấy danh sách Người theo dõi của một giao dịch
* **Method:** `GET`
* **Path:** `/v1/transactions/:id/watchers`
* **URL Parameter:** `id` (UUID của Transaction)
* **Headers:** `Authorization: Bearer <token>`
* **Response (HTTP 200):**
```json
[
  {
    "id": "watcher-uuid",
    "UserID": "user-uuid-1",
    "EmployeeCode": "EMP-001",
    "EmployeeName": "Nguyễn Văn A"
  }
]
```

#### 2. Thêm một Người theo dõi vào giao dịch
* **Method:** `POST`
* **Path:** `/v1/transactions/:id/watchers`
* **URL Parameter:** `id` (UUID của Transaction)
* **Headers:** `Authorization: Bearer <token>`
* **Request Body:**
```json
{
  "UserID": "user-uuid-to-add"
}
```
* **Response (HTTP 201):** Trả về bản ghi watcher vừa tạo.

#### 3. Bỏ theo dõi (Xóa Watcher) khỏi giao dịch
* **Method:** `DELETE`
* **Path:** `/v1/transactions/:id/watchers/:userId`
* **URL Parameters:** 
  - `id`: UUID của Transaction
  - `userId`: UUID của User cần xóa khỏi danh sách theo dõi
* **Headers:** `Authorization: Bearer <token>`
* **Response (HTTP 200):** `{ "success": true }`

---

### 3.3 Danh sách API áp dụng Throttler & Idempotency
- `POST /auth/login` ➔ Áp dụng **Rate Limiting** (Ngăn brute-force).
- `POST /v1/requests` ➔ Áp dụng **Rate Limiting** & **Idempotency** (Chống trùng lặp tờ trình).
- `POST /v1/requests/:id/submit` ➔ Áp dụng **Rate Limiting** & **Idempotency** (Chống trùng lặp bấm gửi duyệt).

---

### 3.4 Nhóm API Phân quyền & Quản lý Tài khoản (Roles, Menus, Users)

#### 1. Lấy thông tin tài khoản hiện tại (Profile)
* **Method:** `GET`
* **Path:** `/auth/me`
* **Headers:** `Authorization: Bearer <token>`
* **Response (HTTP 200):**
```json
{
  "id": "user-uuid",
  "userId": "user-uuid",
  "username": "admin",
  "employeeId": "emp-uuid",
  "roles": ["ADMIN"]
}
```

#### 2. Lấy danh sách toàn bộ Menu cấu hình
* **Method:** `GET`
* **Path:** `/menus`
* **Headers:** `Authorization: Bearer <token>`
* **Response (HTTP 200):** Danh sách toàn bộ các AppMenu bao gồm: id, Name, RoutePath, RolesAllowed, Sequence.

#### 3. Lấy danh sách vai trò hệ thống (Roles)
* **Method:** `GET`
* **Path:** `/roles`
* **Headers:** `Authorization: Bearer <token>`
* **Response (HTTP 200):** Danh sách các Role (id, RoleCode, RoleName). Quyền truy cập: ADMIN.

#### 4. Xem chi tiết phân quyền của một vai trò
* **Method:** `GET`
* **Path:** `/roles/:id/permissions`
* **Headers:** `Authorization: Bearer <token>`
* **URL Parameter:** `id` (UUID của Role)
* **Response (HTTP 200):**
```json
{
  "models": [
    { "id": "...", "RoleID": "...", "ModelName": "Transaction", "CanRead": true, "CanCreate": true, "CanUpdate": true, "CanDelete": true }
  ],
  "menus": ["menu-uuid-1", "menu-uuid-2"]
}
```

#### 5. Cập nhật phân quyền của một vai trò
* **Method:** `PUT`
* **Path:** `/roles/:id/permissions`
* **Headers:** `Authorization: Bearer <token>`
* **URL Parameter:** `id` (UUID của Role)
* **Request Body:**
```json
{
  "menus": ["menu-uuid-1", "menu-uuid-2"],
  "models": [
    { "ModelName": "Transaction", "CanRead": true, "CanCreate": true, "CanUpdate": true, "CanDelete": true }
  ]
}
```
* **Response (HTTP 200):** `{ "success": true }`

#### 6. Tạo mới tài khoản (User)
* **Method:** `POST`
* **Path:** `/users`
* **Headers:** `Authorization: Bearer <token>`
* **Request Body:**
```json
{
  "Username": "newuser",
  "Password": "password123",
  "EmployeeID": "emp-uuid",
  "Email": "newuser@company.com",
  "PhoneNumber": "0987654321",
  "RoleIDs": ["role-uuid-1"]
}
```
* **Response (HTTP 201):** Bản ghi User vừa tạo (không bao gồm PasswordHash).
