# Advance: Thiết kế Cơ sở Dữ liệu (Database Schema & Entities)

## 1. Sơ đồ Thực thể Quan hệ (ERD - Entity Relationship Diagram)
```mermaid
erDiagram
    EMPLOYEES ||--o{ ADVANCE : "xin tạm ứng (Requester)"
    EMPLOYEES ||--o{ ADVANCE : "kiểm tra (Accountant)"
    BUDGET_PERIODS ||--o{ ADVANCE : "tạm giữ ngân sách"
    TRANSACTIONS ||--|| ADVANCE : "liên kết Node luồng"
    
    ADVANCE ||--o{ ADVANCE_REFUND : "phát sinh phiếu hoàn tiền"
    ADVANCE ||--o{ ADVANCE_PAYMENT : "liên kết cấn trừ thanh toán"
    PAYMENT ||--o{ ADVANCE_PAYMENT : "thực hiện cấn trừ"
    
    ACCOUNTING_CATEGORY_APPROVER ||--o{ ADVANCE : "ma trận người duyệt"

    ADVANCE {
        uuid id PK
        uuid TransactionNodeID FK "Liên kết Workflow State Machine"
        uuid RequesterID FK "Nhân viên xin tạm ứng"
        uuid AccountantID FK "Kế toán duyệt công nợ"
        uuid BudgetPeriodID FK "Kỳ ngân sách tạm giữ"
        varchar Title "Tiêu đề tạm ứng"
        varchar Description "Lý do chi tiết"
        numeric AdvanceAmount "Số tiền xin tạm ứng ban đầu"
        numeric ClearingAmount "Tổng số tiền đã cấn trừ/hoàn trả"
        numeric RemainingClearingAmount "Dư nợ tạm ứng còn lại"
        date ExpectedClearingDate "Ngày cam kết hoàn ứng"
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    ADVANCE_REFUND {
        uuid id PK
        uuid TransactionNodeID FK
        uuid AdvanceID FK "Thuộc phiếu tạm ứng nào"
        uuid RequesterID FK "Người nộp lại tiền"
        varchar Title "Tiêu đề hoàn ứng"
        numeric Amount "Số tiền hoàn trả"
        date RefundDate "Ngày nộp tiền"
        varchar Method "CASH, BANK, SALARY_DEDUCTION"
        varchar Reason "Lý do hoàn trả"
    }

    ADVANCE_PAYMENT {
        uuid id PK
        uuid AdvanceID FK
        uuid PaymentID FK
        numeric Amount "Số tiền cấn trừ từ hóa đơn"
    }

    ACCOUNTING_CATEGORY_APPROVER {
        uuid id PK
        uuid CategoryID FK
        uuid ApproverID FK
        numeric MaxAmountLimit "Hạn mức tối đa được duyệt"
    }
```

---

## 2. Chi tiết 4 Thực thể Database Chính

### 2.1 Bảng `Advance`
| Tên Cột | Kiểu Dữ Liệu | Ràng Buộc | Ý Nghĩa / Nghiệp Vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK`, `DEFAULT gen_random_uuid()` | Khóa chính |
| `Title` | `VARCHAR(255)` | `NOT NULL` | Tiêu đề phiếu xin tạm ứng |
| `Description` | `VARCHAR(1000)`| `NULLABLE` | Lý do, kế hoạch công tác |
| `AdvanceAmount` | `NUMERIC(18,2)`| `NOT NULL`, `> 0` | Số tiền tạm ứng ban đầu |
| `ClearingAmount`| `NUMERIC(18,2)`| `NOT NULL`, `DEFAULT 0` | Số tiền lũy kế đã hoàn ứng |
| `RemainingClearingAmount`| `NUMERIC(18,2)`| `NOT NULL` | Dư nợ còn lại ($Amount - Cleared$) |
| `ExpectedClearingDate` | `DATE` | `NULLABLE` | Hạn chót phải hoàn ứng |
| `TransactionNodeID` | `UUID` | `FK(Transaction.id)` | Khóa ngoại sang State Machine |

---

### 2.2 Bảng `AdvanceRefund`
| Tên Cột | Kiểu Dữ Liệu | Ràng Buộc | Ý Nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | Khóa chính phiếu hoàn ứng |
| `AdvanceID` | `UUID` | `NOT NULL`, `FK(Advance.id)` | Thuộc phiếu tạm ứng nào |
| `Amount` | `NUMERIC(18,2)`| `NOT NULL`, `> 0` | Số tiền nộp lại |
| `Method` | `VARCHAR(50)` | `NOT NULL` | Phương thức: `CASH`, `BANK`, `SALARY_DEDUCTION` |
| `RefundDate` | `DATE` | `NULLABLE` | Ngày thủ quỹ thu tiền |

---

## 3. Chỉ mục Tối ưu Hiệu năng (Database Indexes)
- `CREATE INDEX idx_advance_requester ON "Advance"("RequesterID");`
- `CREATE INDEX idx_advance_exp_date ON "Advance"("ExpectedClearingDate");`
- `CREATE INDEX idx_advance_tx_node ON "Advance"("TransactionNodeID");`
- `CREATE INDEX idx_advance_refund_adv ON "AdvanceRefund"("AdvanceID");`
