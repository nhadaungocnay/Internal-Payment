# Payroll: Thiết kế Cơ sở Dữ liệu (Database Schema & Entities)

## 1. Sơ đồ Thực thể Quan hệ (ERD)
```mermaid
erDiagram
    EMPLOYEES ||--o{ PAYROLL : "lập bảng lương"
    TRANSACTIONS ||--|| PAYROLL : "liên kết Node luồng"
    PAYROLL ||--|{ PAYROLL_DETAILS : "chứa các khoản lương phòng ban"
    BUDGET_PERIODS ||--o{ PAYROLL_DETAILS : "trừ quỹ lương"

    PAYROLL {
        uuid id PK
        uuid TransactionNodeID FK
        uuid RequesterID FK
        varchar Title "Tiêu đề đợt chi lương (VD: Lương T10/2026)"
        numeric TotalAmount "Tổng số tiền chi lương"
        text Description "Diễn giải"
        timestamp created_at
        timestamp updated_at
    }

    PAYROLL_DETAILS {
        uuid id PK
        uuid PayrollID FK
        uuid BudgetPeriodID FK "Quỹ lương phòng ban"
        varchar Description "Khoản mục lương"
        numeric Amount "Số tiền"
        int SortOrder "Thứ tự hiển thị"
        varchar BudgetCheckStatus "PENDING, PASSED, FAILED"
        text BudgetCheckMessage "Chi tiết cảnh báo ngân sách"
        timestamp BudgetCheckedAt "Thời điểm kiểm tra"
    }
```

---

## 2. Chỉ mục Tối ưu (Database Indexes)
- `CREATE INDEX idx_payroll_tx_node ON "Payroll"("TransactionNodeID");`
- `CREATE INDEX idx_payroll_requester ON "Payroll"("RequesterID");`
- `CREATE INDEX idx_payroll_detail_payroll ON "PayrollDetail"("PayrollID");`
- `CREATE INDEX idx_payroll_detail_budget ON "PayrollDetail"("BudgetPeriodID");`
