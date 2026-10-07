# Budget: Thiết kế Cơ sở Dữ liệu (Database Schema & ERD)

## 1. Sơ đồ Thực thể Quan hệ (ERD - Entity Relationship Diagram)
```mermaid
erDiagram
    PERIODS ||--o{ BUDGET_PERIODS : "chia kỳ"
    BUDGETS ||--o{ BUDGET_PERIODS : "phân bổ theo kỳ"
    BUDGETS ||--o{ BUDGET_DEPARTMENTS : "gán cho phòng ban"
    BUDGETS ||--o{ BUDGET_OWNERS : "gán chủ sở hữu"
    BUDGETS ||--o{ BUDGET_TRANSACTIONS : "phát sinh giao dịch"
    BUDGETS ||--o{ BUDGET_CHANGES : "điều chỉnh tăng giảm"
    BUDGET_CHANGES ||--|{ BUDGET_CHANGE_DETAILS : "chứa chi tiết"
    BUDGETS ||--o{ BUDGET_TRANSFERS : "nguồn/đích điều chuyển"
    BUDGET_TRANSFERS ||--|{ BUDGET_TRANSFER_DETAILS : "chứa chi tiết"
    BUDGETS ||--o{ BUDGET_APPROVAL_TREES : "cây thẩm quyền duyệt"

    BUDGETS {
        uuid id PK
        varchar code UK "Mã ngân sách"
        varchar name "Tên hạng mục ngân sách"
        decimal total_allocated "Tổng số tiền được cấp"
        decimal available_amount "Số dư khả dụng"
        decimal hold_amount "Số tiền đang tạm giữ"
        decimal spent_amount "Số tiền đã chi"
        varchar currency "Loại tiền tệ"
        varchar status "ACTIVE, LOCKED, CLOSED"
        uuid department_id FK
    }

    BUDGET_TRANSACTIONS {
        uuid id PK
        uuid budget_id FK
        varchar transaction_type "HOLD, COMMIT, RELEASE, TRANSFER_IN, TRANSFER_OUT, ADJUST"
        decimal amount "Số tiền giao dịch"
        varchar reference_type "PAYMENT, ADVANCE, EXPENSE, MANUAL"
        uuid reference_id "ID đơn tham chiếu"
        varchar status "PENDING, COMMITTED, CANCELLED"
        timestamp created_at
    }

    BUDGET_TRANSFERS {
        uuid id PK
        varchar transfer_code UK
        uuid source_budget_id FK "Ngân sách nguồn"
        uuid target_budget_id FK "Ngân sách đích"
        decimal total_amount "Tổng số tiền chuyển"
        varchar status "DRAFT, PENDING, APPROVED, REJECTED"
        uuid approved_by FK
    }
```

---

## 2. Chi tiết 12 Thực thể Database (12 Budget Entities)

| Tên Entity / Bảng | Ý Nghĩa Chức Năng | Các Cột Khóa Chính & Khóa Ngoại |
| :--- | :--- | :--- |
| **`Budget` (`budgets`)** | Bảng chính quản lý hạng mục và số dư ngân sách | `id (PK)`, `department_id (FK)`, `code (UK)` |
| **`Period` (`periods`)** | Quản lý niên độ / chu kỳ kế toán (Năm, Quý, Tháng) | `id (PK)`, `code (UK)`, `start_date`, `end_date` |
| **`BudgetPeriod` (`budget_periods`)** | Liên kết phân bổ số tiền theo từng kỳ cụ thể | `id (PK)`, `budget_id (FK)`, `period_id (FK)` |
| **`BudgetDepartment` (`budget_departments`)** | Phân quyền phòng ban phụ trách ngân sách | `id (PK)`, `budget_id (FK)`, `department_id (FK)` |
| **`BudgetOwner` (`budget_owners`)** | Quản lý danh sách Người chịu trách nhiệm ngân sách | `id (PK)`, `budget_id (FK)`, `user_id (FK)` |
| **`BudgetTransaction` (`budget_transactions`)** | Sổ cái ghi nhận từng biến động số dư (Ledger) | `id (PK)`, `budget_id (FK)`, `reference_id` |
| **`BudgetChange` (`budget_changes`)** | Phiếu yêu cầu tăng/giảm hạn mức ngân sách | `id (PK)`, `budget_id (FK)`, `status` |
| **`BudgetChangeDetail` (`budget_change_details`)** | Chi tiết các dòng tăng giảm hạn mức | `id (PK)`, `budget_change_id (FK)` |
| **`BudgetTransfer` (`budget_transfers`)** | Phiếu điều chuyển ngân sách giữa các phòng ban/mục | `id (PK)`, `source_budget_id (FK)`, `target_budget_id (FK)` |
| **`BudgetTransferDetail` (`budget_transfer_details`)** | Chi tiết phân rã số tiền điều chuyển | `id (PK)`, `transfer_id (FK)` |
| **`BudgetApprovalTree` (`budget_approval_trees`)** | Cấu hình cây thẩm quyền phê duyệt ngân sách | `id (PK)`, `budget_id (FK)`, `approver_id (FK)` |
| **`ExpenseTransaction` (`expense_transactions`)** | Ghi nhận chi phí thực tế gắn với tài khoản kế toán | `id (PK)`, `budget_id (FK)`, `expense_id (FK)` |

---

## 3. Chỉ mục Tối ưu Hiệu năng (Database Indexes)
- `CREATE INDEX idx_budget_dept ON budgets(department_id);`
- `CREATE INDEX idx_budget_status ON budgets(status);`
- `CREATE INDEX idx_budget_tx_ref ON budget_transactions(reference_type, reference_id);`
- `CREATE INDEX idx_budget_tx_budget_id ON budget_transactions(budget_id, created_at DESC);`
