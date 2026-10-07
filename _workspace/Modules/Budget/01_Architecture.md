# Budget: Tài liệu Kiến trúc Kỹ thuật (Technical Architecture Specification)

## 1. Kiến trúc Tổng thể & Phân tầng (Layered Architecture)
```mermaid
graph TD
    subgraph Frontend["Frontend Layer (Next.js App Router)"]
        UI[Budget Views: list, allocation, changes, transfers, reports]
        Store[Zustand Stores & React Query Hooks]
        UI --> Store
    end

    subgraph Backend["Backend Layer (NestJS)"]
        Controllers["Controllers: budget, transfer, change, department, owner, approval-tree, transaction"]
        
        subgraph Services["Core Engine Services"]
            MainService[BudgetService]
            HoldService[BudgetHoldService]
            CommitService[BudgetCommitService]
            TransferService[BudgetTransferService]
            AdjustService[BudgetAdjustmentService]
            ReconcileService[BudgetReconcileService]
            PolicyService[OverBudgetPolicyService]
        end
        
        Controllers --> Services
        HoldService & CommitService --> Repo[TypeORM Repositories]
    end

    subgraph Database["Database Layer (PostgreSQL)"]
        DB[(12 Budget Entities & Transactions)]
    end

    Store -->|REST API| Controllers
    Repo --> DB
```

---

## 2. Tương tác Chéo giữa các Module (Cross-Module Integration)

```mermaid
flowchart LR
    subgraph Consumers["Các Module Nghiệp vụ Gọi tới Budget"]
        Payment[Module Payment]
        Advance[Module Advance]
        Expense[Module Expense]
        Payroll[Module Payroll]
    end

    subgraph WorkflowEngine["Workflow Automation Engine"]
        WF_Hold[budget-hold.executor]
        WF_Commit[budget-commit.executor]
        WF_Cancel[budget-cancel.executor]
        WF_Transfer[budget-transfer.executor]
    end

    subgraph BudgetModule["Module Budget (Public Contract Interface)"]
        B_Hold["BudgetHoldService.hold()"]
        B_Commit["BudgetCommitService.commit()"]
        B_Release["BudgetHoldService.release()"]
        B_Transfer["BudgetTransferService.executeTransfer()"]
    end

    Payment & Advance & Expense & Payroll --> WorkflowEngine
    WorkflowEngine --> WF_Hold & WF_Commit & WF_Cancel & WF_Transfer
    WF_Hold --> B_Hold
    WF_Commit --> B_Commit
    WF_Cancel --> B_Release
    WF_Transfer --> B_Transfer
```

### 2.1 Bảng Hợp đồng Giao tiếp Công khai (Public Service Contracts)
| Tên Phương thức Công khai | Module Gọi tới | Mục đích Nghiệp vụ | Ràng buộc Giao dịch |
| :--- | :--- | :--- | :--- |
| `holdBudget(dto)` | `Workflow`, `Payment`, `Advance` | Tạm giữ ngân sách khi đơn được gửi duyệt | Pessimistic Lock, QueryRunner Transaction |
| `commitBudget(dto)` | `Workflow`, `Payment`, `Payroll` | Trừ thật số tiền vào đã chi khi thanh toán xong | Cập nhật `spent_amount`, giải phóng `hold_amount` |
| `releaseHold(dto)` | `Workflow`, `Payment`, `Advance` | Trả lại số dư khả dụng khi đơn bị từ chối/hủy | Tăng `available_amount`, giảm `hold_amount` |
| `checkAvailability(dto)` | `Workflow (Validators)` | Kiểm tra ngân sách trước khi cho phép nộp đơn | Read-only check kèm Over-budget Policy |

---

## 3. Quản trị Đồng thời & Tính Toàn vẹn Dữ liệu (Concurrency & Integrity)
- **Cơ chế Khóa Bi quan (Pessimistic Locking):** 
  Khi thực hiện `hold` hoặc `commit`, Service bắt buộc thực thi:
  ```typescript
  const budget = await queryRunner.manager.findOne(Budget, {
    where: { id: budgetId },
    lock: { mode: 'pessimistic_write' },
  });
  ```
- **Tự động Đối soát (Auto Reconciliation via Cron):**
  - `BudgetCronService` và `BudgetReconcileService` định kỳ quét toàn bộ `BudgetTransaction` đối chiếu với tổng số dư trên entity `Budget` để phát hiện và tự sửa các sai lệch số học (Drift Detection).
