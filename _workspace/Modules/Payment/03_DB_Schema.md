# Payment: Thiết kế Cơ sở Dữ liệu (Database Schema & Entities)

## 1. Sơ đồ Thực thể Quan hệ (ERD - Entity Relationship Diagram)
```mermaid
erDiagram
    EMPLOYEES ||--o{ PAYMENT : "lập (Requester)"
    EMPLOYEES ||--o{ PAYMENT : "kiểm tra (Accountant)"
    REQUESTS ||--o{ PAYMENT : "tham chiếu"
    BUDGET_PERIODS ||--o{ PAYMENT : "trừ ngân sách"
    PAYMENT_PROFILES ||--o{ PAYMENT : "thuộc đợt hợp đồng"
    TRANSACTIONS ||--|| PAYMENT : "liên kết Node luồng"
    
    PAYMENT ||--|{ PAYMENT_DETAILS : "chứa các dòng chi phí"
    PAYMENT ||--o{ PAYMENT_REQUESTS : "liên kết nhiều Request"
    EXPENSES ||--o{ PAYMENT_DETAILS : "phân loại mã chi phí"

    PAYMENT {
        uuid id PK
        uuid TransactionNodeID FK "Liên kết Transaction State Machine"
        uuid RequesterID FK "Nhân viên tạo đề nghị"
        uuid AccountantID FK "Kế toán kiểm tra chứng từ"
        uuid RequestID FK "Đề xuất mua sắm liên kết"
        uuid BudgetPeriodID FK "Kỳ ngân sách trừ tiền"
        uuid PaymentProfileID FK "Hồ sơ hợp đồng thanh toán"
        varchar PaymentType "CONTRACT_FROM_REQUEST, ONE_OFF_PURCHASE, DIRECT_EXPENSE, CONTRACT_DIRECT"
        varchar Title "Tiêu đề phiếu thanh toán"
        boolean AdvanceClearingTransaction "Cờ cấn trừ tạm ứng"
        numeric TotalAmount "Tổng tiền nhân viên đề nghị"
        numeric AccountantTotalAmount "Tổng tiền kế toán phê duyệt"
        numeric TotalReservedConsumed "Số tiền trừ từ ngân sách tạm giữ"
        numeric TotalAvailableConsumed "Số tiền trừ từ ngân sách khả dụng"
        date ExpectedPaymentDate "Ngày thanh toán dự kiến"
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    PAYMENT_DETAILS {
        uuid id PK
        uuid PaymentID FK "Liên kết bảng Payment"
        uuid ExpenseID FK "Mã mục chi phí"
        varchar Description "Mô tả chi tiết hạng mục"
        numeric EmployeeAmount "Số tiền nhân viên nhập"
        numeric AccountantAmount "Số tiền kế toán duyệt"
    }

    PAYMENT_PROFILES {
        uuid id PK
        uuid ContractID "Liên kết hợp đồng gốc"
        numeric TotalAmount "Tổng giá trị hợp đồng"
        numeric PaidAmount "Số tiền lũy kế đã thanh toán"
        numeric RemainingAmount "Số tiền còn lại của hợp đồng"
        varchar Status "Trạng thái hợp đồng (ACTIVE, CLOSED)"
    }

    PAYMENT_REQUESTS {
        uuid id PK
        uuid PaymentID FK
        uuid RequestID FK
        numeric AmountFromReserved "Số tiền lấy từ phần giữ trước"
        numeric AmountFromAvailable "Số tiền lấy từ phần khả dụng"
    }
```

---

## 2. Chi tiết 4 Thực thể Database Chính (4 Core Payment Entities)

### 2.1 Bảng `Payment`
| Tên Cột | Kiểu Dữ Liệu | Ràng Buộc | Ý Nghĩa / Nghiệp Vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK`, `DEFAULT gen_random_uuid()` | Khóa chính |
| `Title` | `VARCHAR(255)` | `NOT NULL` | Tiêu đề đề nghị thanh toán |
| `PaymentType` | `VARCHAR(50)` | `NOT NULL`, `DEFAULT 'DIRECT_EXPENSE'` | Loại hình thanh toán |
| `TotalAmount` | `NUMERIC(18,2)`| `NOT NULL`, `DEFAULT 0` | Tổng tiền đề nghị ban đầu |
| `AccountantTotalAmount` | `NUMERIC(18,2)`| `NOT NULL`, `DEFAULT 0` | Số tiền sau khi kế toán duyệt |
| `TotalReservedConsumed`| `NUMERIC(18,2)`| `NOT NULL`, `DEFAULT 0` | Phần ngân sách trừ từ Reserved |
| `TotalAvailableConsumed`| `NUMERIC(18,2)`| `NOT NULL`, `DEFAULT 0`| Phần ngân sách trừ từ Available |
| `AdvanceClearingTransaction`| `BOOLEAN` | `NOT NULL`, `DEFAULT FALSE`| Đơn có cấn trừ tạm ứng hay không |
| `ExpectedPaymentDate` | `DATE` | `NULLABLE` | Ngày dự kiến thực hiện chi tiền |
| `TransactionNodeID` | `UUID` | `FK(Transaction.id)` | Khóa ngoại sang Transaction Engine |

---

### 2.2 Bảng `PaymentDetail`
| Tên Cột | Kiểu Dữ Liệu | Ràng Buộc | Ý Nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | Khóa chính dòng chi tiết |
| `PaymentID` | `UUID` | `NOT NULL`, `FK(Payment.id ON DELETE CASCADE)` | Thuộc phiếu thanh toán nào |
| `ExpenseID` | `UUID` | `FK(Expense.id)` | Mã mục chi phí kế toán |
| `Description` | `VARCHAR(500)` | `NULLABLE` | Diễn giải chi tiết |
| `EmployeeAmount` | `NUMERIC(18,2)`| `NOT NULL`, `DEFAULT 0` | Tiền nhân viên kê khai |
| `AccountantAmount`| `NUMERIC(18,2)`| `NOT NULL`, `DEFAULT 0` | Tiền kế toán xác nhận |

---

## 3. Chỉ mục Tối ưu Hiệu năng (Database Indexes)
- `CREATE INDEX idx_payment_requester ON "Payment"("RequesterID");`
- `CREATE INDEX idx_payment_accountant ON "Payment"("AccountantID");`
- `CREATE INDEX idx_payment_budget_period ON "Payment"("BudgetPeriodID");`
- `CREATE INDEX idx_payment_tx_node ON "Payment"("TransactionNodeID");`
- `CREATE INDEX idx_payment_detail_payment ON "PaymentDetail"("PaymentID");`
