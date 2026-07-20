# Sơ đồ Cơ sở dữ liệu (Database Schema ERD)

## 1. Các thay đổi trong Cơ sở dữ liệu
Hệ thống bổ sung một bảng dữ liệu mới để quản lý người theo dõi và đánh chỉ mục tối ưu hóa tìm kiếm:
1. **Bảng mới `TransactionWatcher`**: Bảng quan hệ nhiều-nhiều lưu thông tin người theo dõi tờ trình.
2. **Index Unique cho `Transaction`**: Thêm chỉ mục unique cho trường `TransactionSEQ` để tìm kiếm Friendly URL tốc độ $O(1)$.
3. **Cột giữ chỗ `companyId` (Multi-Tenant Readiness)**: Thêm cột `companyId` (nullable) vào bảng `Transaction` và `Request` để sẵn sàng cho nâng cấp Multi-company sau này.

---

## 2. Thiết kế chi tiết các thực thể (Entities Schema)

### A. Thực thể mới: `TransactionWatcher`
- Tên bảng: `TransactionWatcher`
- Các cột:
  - `id`: `uuid` (Primary Key, sinh tự động)
  - `TransactionID`: `uuid` (Foreign Key -> `Transaction(id)`, `ON DELETE CASCADE`)
  - `UserID`: `uuid` (Foreign Key -> `User(id)`, `ON DELETE CASCADE`)
  - `CreatedAt`: `timestamp` (Ngày bắt đầu theo dõi)
- **Constraints**:
  - Unique Constraint: `UQ_Transaction_User (TransactionID, UserID)` -> Tránh lưu trùng lặp.

### B. Thực thể thay đổi: `Transaction`
- Thêm Index: `@Index({ unique: true })` trên cột `TransactionSEQ`.
- Thêm cột giữ chỗ: `CompanyID`: `uuid` (nullable).

### C. Thực thể thay đổi: `Request`
- Thêm cột giữ chỗ: `CompanyID`: `uuid` (nullable).

### D. Thực thể thay đổi: `User`
- Thêm cột: `Email`: `varchar(255)` (nullable)
- Thêm cột: `PhoneNumber`: `varchar(50)` (nullable)
- Thêm Constraint: `Unique (EmployeeID)` -> Ràng buộc liên kết 1-to-1 User/Employee ở mức CSDL.

---

## 3. Sơ đồ thực thể liên kết (Mermaid ERD)

```mermaid
erDiagram
    Transaction {
        uuid id PK
        varchar TransactionSEQ "Indexed Unique"
        varchar Title
        uuid StatusID FK
        uuid CompanyID "Nullable - Tenant Readiness"
    }

    Request {
        uuid id PK
        uuid TransactionNodeID FK
        varchar Title
        numeric TotalAmount
        uuid CompanyID "Nullable - Tenant Readiness"
    }

    User {
        uuid id PK
        varchar username
        uuid EmployeeID "Unique - 1-to-1 Mapping"
        varchar Email "SSO Identifer"
        varchar PhoneNumber "SSO Identifier"
        boolean Active
    }

    TransactionWatcher {
        uuid id PK
        uuid TransactionID FK
        uuid UserID FK
        timestamp CreatedAt
    }

    Employee {
        uuid id PK
        varchar EmployeeCode
        varchar EmployeeName
    }

    Transaction ||--|| Request : "links 1:1 via TransactionNodeID"
    Transaction ||--o{ TransactionWatcher : "has many watchers"
    User ||--o{ TransactionWatcher : "watches many transactions"
    User ||--|| Employee : "mapped 1:1 via EmployeeID"
```
