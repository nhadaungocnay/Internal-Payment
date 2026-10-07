# Workflow: Tài liệu Kiến trúc Kỹ thuật (Technical Architecture Specification)

## 1. Kiến trúc Động cơ Luồng (Engine Architecture & Design Patterns)

```mermaid
graph TD
    subgraph Client["Client / Caller Modules"]
        PaymentMod[Payment Service]
        AdvanceMod[Advance Service]
        RequestMod[Request Service]
        PayrollMod[Payroll Service]
    end

    subgraph WorkflowCore["Workflow Engine Core"]
        WFController[WorkflowController]
        TransitionEngine[WorkflowTransitionService]
        ConditionEvaluator[WorkflowConditionEvaluator]
        ScriptEngine[WorkflowScriptRegistry Engine - VM Sandbox]
        ExecutorFactory[WorkflowExecutorFactory]
    end

    subgraph Executors["28 Dedicated Action Executors"]
        BudgetExecutors[Budget Executors: hold, commit, cancel, transfer, adjust]
        PaymentExecutors[Payment Executors: clearing, profile-update, budget-commit]
        PayrollExecutors[Payroll Executors: payroll-commit, payroll-hold]
        EventExecutors[Event Executors: fire-event, assign-to-field]
    end

    subgraph Database["Database Layer (PostgreSQL)"]
        DB[(Workflow, WorkflowStatus, WorkflowStatusTransition, WorkflowHistory, ScriptRegistry)]
    end

    Client -->|executeTransition| TransitionEngine
    TransitionEngine --> ConditionEvaluator
    ConditionEvaluator --> ScriptEngine
    TransitionEngine --> ExecutorFactory
    ExecutorFactory --> Executors
    TransitionEngine --> DB
```

---

## 2. Các Mẫu Thiết kế Áp dụng (Design Patterns)
1. **Finite State Machine (FSM Pattern):** 
   - Quản trị hữu hạn các trạng thái `WorkflowStatus` và các bước chuyển `WorkflowStatusTransition`.
2. **Factory & Strategy Pattern (`WorkflowExecutorFactory`):**
   - Động cơ nạp động các Executor dựa trên tên cấu hình trong database (`budget-hold`, `payment-advance-clearing`...).
3. **Sandbox Execution (`WorkflowScriptRegistry`):**
   - Chạy các đoạn mã điều kiện phức tạp (Complex Branching Condition) trong môi trường `node:vm` an toàn, chống chèn mã độc.

---

## 3. Tương tác Chéo giữa các Module (Cross-Module Integration)

```mermaid
flowchart LR
    WF[Workflow Engine] -->|Gọi trừ/giữ quỹ| BDG[Module Budget]
    WF -->|Cập nhật trạng thái giao dịch| TX[Module Transaction]
    WF -->|Bắn sự kiện thông báo| NOTI[Module NotificationScheme]
    
    PAY[Module Payment] -->|Kích hoạt chuyển trạng thái| WF
    ADV[Module Advance] -->|Kích hoạt chuyển trạng thái| WF
    REQ[Module Request] -->|Kích hoạt chuyển trạng thái| WF
```

### 3.1 Public Service Contracts (Dành cho Module khác gọi vào)
```typescript
export interface IWorkflowEngine {
  startWorkflow(transactionId: string, workflowCode: string): Promise<WorkflowInstance>;
  executeTransition(transactionId: string, actionCode: string, payload: any, userId: string): Promise<TransitionResult>;
  getAvailableTransitions(transactionId: string, userId: string): Promise<TransitionActionDto[]>;
  getHistory(transactionId: string): Promise<WorkflowHistoryDto[]>;
}
```
