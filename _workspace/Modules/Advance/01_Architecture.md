# Advance: Tài liệu Kiến trúc Kỹ thuật (Technical Architecture Specification)

## 1. Kiến trúc Tổng thể & Phân tầng (Layered Architecture)
```mermaid
graph TD
    subgraph Frontend["Frontend Layer (Next.js)"]
        UI[Advance Views: List, Create Form, Refund Form, Debt Tracking]
        Store[Zustand Advance Store / React Query]
        UI --> Store
    end

    subgraph Backend["Backend Layer (NestJS)"]
        Ctrl1[AdvanceController]
        Ctrl2[AdvanceRefundController]
        
        subgraph Services["Core Engine Services"]
            AdvanceService[AdvanceService - 20KB Engine]
            RefundService[AdvanceRefundService]
            BudgetBridge[BudgetIntegrationService]
            WorkflowBridge[WorkflowIntegrationService]
        end
        
        Ctrl1 --> AdvanceService
        Ctrl2 --> RefundService
        AdvanceService --> BudgetBridge & WorkflowBridge
        AdvanceService --> Repo[TypeORM Advance Repositories]
    end

    subgraph Database["Database Layer (PostgreSQL)"]
        DB[(Advance, AdvanceRefund, AdvancePayment, AccountingCategoryApprover)]
    end

    Store -->|REST API| Ctrl1 & Ctrl2
    Repo --> DB
```

---

## 2. Tương tác Chéo giữa các Module (Cross-Module Integration)

```mermaid
flowchart LR
    subgraph AdvanceEngine["Module Advance (Tạm Ứng)"]
        Adv["Phiếu Tạm Ứng (Advance)"]
        Refund["Phiếu Hoàn Ứng (AdvanceRefund)"]
    end

    subgraph WorkflowEngine["Workflow Automation Engine"]
        WF_Node["Node Duyệt Tạm Ứng"]
    end

    subgraph BudgetModule["Module Budget"]
        B_Hold["BudgetHoldService.hold()"]
        B_Release["BudgetHoldService.release()"]
    end

    subgraph PaymentModule["Module Payment"]
        P_Clear["Payment Advance Clearing"]
    end

    subgraph PayrollModule["Module Payroll"]
        Pay_Deduct["Khấu trừ lương tự động"]
    end

    Adv --> WF_Node
    WF_Node --> B_Hold
    P_Clear -->|Cấn trừ hóa đơn| Adv
    Refund -->|Hoàn tiền mặt/bank| Adv
    Pay_Deduct -->|Khấu trừ quá hạn| Adv
```

### 2.1 Bảng Hợp đồng Giao tiếp Công khai (Public Service Contracts)
| Module Phụ thuộc | Phương thức gọi | Mục đích Nghiệp vụ |
| :--- | :--- | :--- |
| **`Budget`** | `BudgetHoldService.hold()` | Tạm giữ số dư ngân sách khi phiếu tạm ứng được duyệt giải ngân |
| **`Payment`** | `AdvanceService.applyClearing(advanceId, amount)` | Cập nhật số tiền đã cấn trừ (`ClearingAmount`) từ phiếu thanh toán |
| **`Workflow`** | `WorkflowEngine.startProcess(instanceId)` | Kích hoạt luồng duyệt theo thẩm quyền hạn mức |
| **`Payroll`** | `AdvanceService.recordSalaryDeduction(advanceId, amount)` | Ghi nhận hoàn ứng qua khấu trừ bảng lương tháng |

---

## 3. Tính Toàn vẹn Dữ liệu & Xử lý Giao dịch
- **Pessimistic Locking khi Cấn trừ:** Tránh trường hợp 2 phiếu thanh toán đồng thời cùng cấn trừ vào 1 phiếu tạm ứng dẫn đến dư nợ âm (`RemainingClearingAmount < 0`).
- **Soft Delete:** Hỗ trợ xóa mềm an toàn qua `advance.softDelete.spec.ts`.
