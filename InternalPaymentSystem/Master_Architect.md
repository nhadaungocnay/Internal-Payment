# MASTER ARCHITECT - INTERNAL PAYMENT SYSTEM
### Bản Thiết Kế Kỹ Thuật Tổng Thể
*Tác giả: Systems Architect*
*Ngày: 2026-06-20*
*Nguồn: Tổng hợp từ 6 Module System Docs + Database Schema + Approved Requirements*

---

## MỤC LỤC

1. [Triết Lý Kiến Trúc](#1-triết-lý-kiến-trúc)
2. [Kiến Trúc Tổng Thể (High-Level Architecture)](#2-kiến-trúc-tổng-thể)
3. [Database Architecture](#3-database-architecture)
4. [Backend Architecture (NestJS)](#4-backend-architecture-nestjs)
5. [Frontend Architecture (Next.js)](#5-frontend-architecture-nextjs)
6. [UML Diagrams](#6-uml-diagrams)
7. [Cross-Module Integration Flows](#7-cross-module-integration-flows)
8. [Security Architecture](#8-security-architecture)
9. [Performance & Scalability](#9-performance--scalability)
10. [Risk Matrix](#10-risk-matrix)

---

## 1. TRIẾT LÝ KIẾN TRÚC

### 1.1. Bốn trụ cột bất biến

| # | Trụ cột | Mô tả |
|---|---|---|
| 1 | **Stability First** | Static Components (Frontend) + Feature-based Modules (Backend). TUYỆT ĐỐI KHÔNG dùng Dynamic Views. |
| 2 | **Thin Node + Rich Document** | Bảng `Transaction` là Node trừu tượng (KHÔNG chứa Amount). Mọi nghiệp vụ nằm ở chứng từ gốc. |
| 3 | **OLTP/OLAP Separation** | `BudgetTransaction` (Vận hành) tách bạch `ExpenseTransaction` (Báo cáo). |
| 4 | **Workflow-Driven** | Mọi hành vi tác động đến tiền (Hold/Commit/Release) đều là Post-Function trên Transition. |

### 1.2. Quyết định kiến trúc đã chốt (Architecture Decision Records)

| ADR | Quyết định | Lý do |
|---|---|---|
| ADR-001 | Encumbrance Accounting (3 rổ tiền) | Phân biệt rõ Allocated vs Encumbered vs Expended |
| ADR-002 | Centralized State trên bảng Transaction | Single Source of Truth cho Status/Workflow |
| ADR-003 | Jira-style PropertiesJSON trên Transition | Cấu hình Conditions/Validators/Post-Functions bằng JSON |
| ADR-004 | isolated-vm Sandbox cho Script | An toàn chạy code JS động, ngăn sập server |
| ADR-005 | Append-Only Ledger | KHÔNG DELETE/UPDATE sổ cái. Chỉ ghi Reversal Entry |
| ADR-006 | OverBudgetPolicy 3 mức | HARD_BLOCK / REQUIRE_MANAGER / ALLOW_ALL |
| ADR-007 | Hybrid SCD (BudgetOwner) | Snapshot chủ sở hữu tại thời điểm giao dịch |

---

## 2. KIẾN TRÚC TỔNG THỂ

### 2.1. System Context Diagram

```mermaid
graph TB
    subgraph "External User"
        EMP[👤 Nhân viên]
        MGR[👔 Quản lý]
        CFO[💼 CFO/Giám đốc]
        ACC[📊 Kế toán]
        ADM[⚙️ Admin]
    end

    subgraph "Internal Payment System"
        FE["🖥️ Frontend (Next.js)"]
        BE["⚙️ Backend (NestJS)"]
        DB["🗄️ Database (SQL Server)"]
        VM["🔒 Sandbox (isolated-vm)"]
    end

    EMP --> FE
    MGR --> FE
    CFO --> FE
    ACC --> FE
    ADM --> FE
    FE -->|REST API| BE
    BE --> DB
    BE --> VM
```

### 2.2. Layered Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    PRESENTATION LAYER                           │
│  Next.js (App Router) + TypeScript + TanStack Query             │
│  React Hook Form + Zod + AG Grid + ReactFlow                   │
├─────────────────────────────────────────────────────────────────┤
│                    API GATEWAY LAYER                             │
│  REST API (Express/Fastify) + JWT Auth + Rate Limiting          │
├─────────────────────────────────────────────────────────────────┤
│                    APPLICATION LAYER                             │
│  NestJS Modules: Auth | Org | Budget | Workflow | Transaction   │
│                  Request | Advance | Payment | Expense | Product│
├────────────────────┬────────────────────────────────────────────┤
│  DOMAIN SERVICES   │          ENGINE SERVICES                   │
│  BudgetService     │  WorkflowEngine (Conditions/Validators)    │
│  TransactionService│  ScriptExecutor (isolated-vm Sandbox)      │
│  ApprovalRouter    │  SEQ Generator (Pessimistic Lock)          │
├────────────────────┴────────────────────────────────────────────┤
│                    DATA ACCESS LAYER                             │
│  TypeORM Entities + Repository Pattern + QueryRunner            │
├─────────────────────────────────────────────────────────────────┤
│                    DATABASE LAYER                                │
│  SQL Server / PostgreSQL                                        │
│  ~42 Tables | 11 Schemas | Full-Text Index | Partitioning       │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. DATABASE ARCHITECTURE

### 3.1. Bản đồ Schema tổng thể (11 Schema Groups)

```mermaid
erDiagram
    %% Master Data
    Department ||--o{ Employee : "has"
    Department ||--o{ Department : "parent"
    ExpenseCategory ||--o{ ExpenseSubCategory : "has"
    ExpenseSubCategory ||--o{ Expense : "has"
    ProductCategory ||--o{ ProductSubCategory : "has"
    ProductSubCategory ||--o{ Product : "has"
    Product }o--|| Expense : "defaultExpense"

    %% Approval
    ApprovalTree ||--o{ ApprovalDetail : "has"
    ApprovalDetail }o--|| Employee : "approver"

    %% Transaction Core
    TransactionTypeCategory ||--o{ TransactionType : "has"
    TransactionType ||--o{ Transaction : "creates"
    Transaction ||--o{ TransactionLink : "source"
    Transaction ||--o{ TransactionLink : "destination"

    %% Budget
    Budget ||--o{ BudgetPeriod : "allocated"
    Period ||--o{ BudgetPeriod : "period"
    BudgetPeriod ||--o{ BudgetTransaction : "ledger"

    %% Operational
    Transaction ||--|| Request : "references"
    Transaction ||--|| Advance : "references"
    Transaction ||--|| Payment : "references"
    Request ||--o{ RequestDetail : "items"
    Payment ||--o{ PaymentDetail : "items"
    Advance ||--o{ AdvancePayment : "clearing"

    %% Workflow
    Workflow ||--o{ WorkflowStatus : "has"
    WorkflowStatus ||--o{ WorkflowStatusTransition : "from"
```

### 3.2. Bảng thống kê (~42 bảng)

| Schema | Bảng | Số lượng |
|---|---|---|
| **Core & Identity** | User, Role, RolePermission, AppMenu | 4 |
| **Org** | Department, Employee, ApprovalPosition, ApprovalTree, ApprovalDetail, Approval, ApprovalDelegation | 7 |
| **Expense** | ExpenseCategory, ExpenseSubCategory, Expense | 3 |
| **Product** | ProductCategory, ProductSubCategory, Product, Unit, ProductUnit | 5 |
| **Budget** | Period, Budget, BudgetPeriod, BudgetTransaction, BudgetTransfer, BudgetChange, BudgetOwner, BudgetApprovalTree | 8 |
| **Transaction** | TransactionTypeCategory, TransactionType, Transaction, TransactionLink | 4 |
| **Request** | Request, RequestDetail, RequestTemplate, RequestTemplateDetail | 4 |
| **Advance** | Advance, AdvancePayment | 2 |
| **Payment** | Payment, PaymentDetail | 2 |
| **PaymentConfig** | AccountingApprovalCategory, AccountingCategoryApprover | 2 |
| **Workflow** | Status, Workflow, WorkflowStatus, WorkflowStatusTransition, WorkflowHistory, WorkflowScriptRegistry, WorkflowPropertyDictionary | 7 |
| **Tổng** | | **~48 bảng** |

### 3.3. Bảng Transaction (Bộ não trung tâm - Sau nâng cấp Approved)

```sql
CREATE TABLE [Transaction] (
    id                  uniqueidentifier  NOT NULL PRIMARY KEY,
    SEQ                 int               NULL,
    TransactionSEQ      varchar(255),              -- Mã hiển thị: REQ-00001
    ReferenceID         uniqueidentifier,           -- FK → Chứng từ gốc
    TransactionTypeID   uniqueidentifier,           -- FK → TransactionType
    TransactionTypeCode varchar(255),               -- Denormalized
    TransactionTypeName nvarchar(500),              -- Denormalized

    -- Unified Search
    Title               nvarchar(500),              -- Trích yếu

    -- Centralized State
    StatusID            uniqueidentifier,           -- FK → Status
    StatusCode          varchar(255),
    StatusName          nvarchar(500),
    WorkflowID          uniqueidentifier,           -- FK → Workflow
    WorkflowCode        varchar(255),
    WorkflowName        nvarchar(500),

    -- [MỚI v2.0.0] Approval Routing Snapshot
    CurrentApproverID   uniqueidentifier,           -- Người duyệt hiện tại
    ApprovalTreeID      uniqueidentifier,           -- Cây duyệt đang dùng
    CurrentPriority     int               DEFAULT 0,-- Bậc duyệt hiện tại
    ApprovalTreeVersion int,                        -- Snapshot version cây
    ApprovalType        varchar(20),                -- Snapshot loại duyệt

    CreatedAt           datetime,
    CreatedBy           varchar(255)
);

-- Indexes
CREATE FULLTEXT INDEX ON [Transaction] (Title, TransactionSEQ);
CREATE INDEX IX_Transaction_Status ON [Transaction] (StatusCode, TransactionTypeID)
    INCLUDE (TransactionSEQ, Title, ReferenceID);
```

### 3.4. Bảng BudgetPeriod (Huyết mạch tài chính)

```sql
CREATE TABLE BudgetPeriod (
    PrimaryKey              uniqueidentifier  NOT NULL PRIMARY KEY,
    BudgetPeriodCode        int               NOT NULL,
    BudgetPeriodName        nvarchar(500),
    BudgetID                uniqueidentifier,     -- FK → Budget
    PeriodID                uniqueidentifier,     -- FK → Period
    BudgetAmount            decimal(18,3),        -- AllocatedAmount (CFO cấp)
    BudgetAmountRemaining   decimal(18,3),        -- Computed: Available

    -- [MỚI] 3 Rổ tiền (Encumbrance Accounting)
    EncumberedAmount        decimal(18,3) DEFAULT 0,  -- Tiền đang HOLD
    ExpendedAmount          decimal(18,3) DEFAULT 0,  -- Tiền đã COMMITTED
    OverBudgetPolicy        varchar(50),               -- HARD_BLOCK | REQUIRE_MANAGER | ALLOW_ALL
    BudgetManagerID         uniqueidentifier            -- FK → Employee
);

-- Công thức: Available = BudgetAmount - EncumberedAmount - ExpendedAmount
```

### 3.5. TransactionLink (Đồ thị dòng tiền - DAG)

```sql
CREATE TABLE TransactionLink (
    PrimaryKey                   uniqueidentifier NOT NULL PRIMARY KEY,
    SourceID                     uniqueidentifier,  -- FK → Transaction
    SourceReferenceID            uniqueidentifier,  -- Denormalized
    SourceTypeID                 uniqueidentifier,
    SourceTransactionSEQ         varchar(255),
    DestinationID                uniqueidentifier,  -- FK → Transaction
    DestinationReferenceID       uniqueidentifier,
    DestinationTypeID            uniqueidentifier,
    DestinationTransactionSEQ    varchar(255)
);

-- 3 Composite Indexes
CREATE INDEX IX_Link_Source ON TransactionLink (SourceReferenceID, DestinationTypeID)
    INCLUDE (DestinationID, DestinationReferenceID, DestinationTransactionSEQ);
CREATE INDEX IX_Link_Dest ON TransactionLink (DestinationReferenceID, SourceTypeID)
    INCLUDE (SourceID, SourceReferenceID, SourceTransactionSEQ);
CREATE INDEX IX_Link_Pair ON TransactionLink (SourceID, DestinationID);
```

### 3.6. WorkflowStatusTransition (Jira-style PropertiesJSON)

```sql
CREATE TABLE WorkflowStatusTransition (
    PrimaryKey          uniqueidentifier NOT NULL PRIMARY KEY,
    WorkflowID          uniqueidentifier,
    FromStatusID        uniqueidentifier,
    ToStatusID          uniqueidentifier,
    TransitionName      nvarchar(500),
    ScreenCode          varchar(255),       -- Mã Modal tĩnh (REJECT_SCREEN)
    PropertiesJSON      nvarchar(max)       -- Conditions + Validators + Post-Functions
);

-- Ví dụ PropertiesJSON:
-- {
--   "conditions": { "operator": "AND", "rules": [
--     { "code": "BUDGET_AVAILABLE" },
--     { "operator": "OR", "rules": [{ "code": "IS_HEAD" }, { "code": "IS_DIRECTOR" }] }
--   ]},
--   "validators": [{ "code": "VALIDATE_ATTACHMENT", "errorMessage": "Thiếu file đính kèm" }],
--   "postFunctions": [
--     { "code": "SCRIPT_RESERVE_BUDGET", "order": 1 },
--     { "code": "SCRIPT_SEND_NOTIFICATION", "order": 2 }
--   ]
-- }
```

---

## 4. BACKEND ARCHITECTURE (NestJS)

### 4.1. Cấu trúc Module (10 Feature Modules)

```
src/
  ├── core/                     # Filters, Interceptors, Guards, Decorators
  │   ├── guards/auth.guard.ts
  │   ├── interceptors/logging.interceptor.ts
  │   └── filters/http-exception.filter.ts
  ├── database/                 # TypeORM Config, Migrations, Seeds
  │   └── typeorm.config.ts
  ├── modules/
  │   ├── auth/                 # JWT Authentication + Role-based Access
  │   ├── org/                  # 1. Department, Employee, ApprovalTree, Delegation
  │   ├── expense/              # 2. ExpenseCategory → SubCategory → Expense (Tree 3 cấp)
  │   ├── product/              # 3. ProductCategory → Product → Unit → ProductUnit
  │   ├── budget/               # 4. Budget, Period, BudgetPeriod, Transfer, Change
  │   ├── workflow/             # 5. Workflow Engine + Script Sandbox + Approval Router
  │   ├── transaction/          # 6. Transaction Node + Link + Search + SEQ Generator
  │   ├── request/              # 7. Request + RequestDetail + Template
  │   ├── advance/              # 8. Advance + Clearance Algorithm
  │   └── payment/              # 9. Payment + Audit + Dispatcher
  ├── shared/                   # Utils, Email, Notification
  └── main.ts
```

### 4.2. Dependency Graph giữa các Module

```mermaid
graph TD
    AUTH[Auth Module] --> ORG[Org Module]
    REQUEST[Request Module] --> TRANSACTION[Transaction Module]
    REQUEST --> BUDGET[Budget Module]
    REQUEST --> WORKFLOW[Workflow Module]
    ADVANCE[Advance Module] --> TRANSACTION
    ADVANCE --> BUDGET
    ADVANCE --> WORKFLOW
    PAYMENT[Payment Module] --> TRANSACTION
    PAYMENT --> BUDGET
    PAYMENT --> WORKFLOW
    PAYMENT --> ADVANCE
    WORKFLOW --> TRANSACTION
    BUDGET --> ORG
    REQUEST --> ORG
    REQUEST --> PRODUCT[Product Module]
    REQUEST --> EXPENSE[Expense Module]
```

### 4.3. Core Engine Services

#### 4.3.1. Workflow Engine (`executeTransition`)
```typescript
// workflow-engine.service.ts - Trung tâm điều khiển
async executeTransition(transactionId: string, transitionId: string, payload: any, user: User) {
  return await this.dataSource.transaction(async (manager) => {
    // 1. Lock Transaction (Pessimistic Write)
    const txn = await manager.findOne(Transaction, { where: { id: transactionId }, lock: { mode: "pessimistic_write" } });

    // 2. Evaluate Conditions (Nested AND/OR Tree)
    const transition = await this.getTransition(transitionId);
    if (transition.conditions) {
      const met = await this.conditionEvaluator.evaluate(transition.conditions, txn, user);
      if (!met) throw new ForbiddenException();
    }

    // 3. Run Validators (Script Sandbox)
    for (const v of transition.validators || []) {
      await this.scriptExecutor.runInSandbox(v.code, { txn, payload });
    }

    // 4. Update Status on Transaction (Centralized)
    txn.StatusID = transition.ToStatus.id;
    txn.StatusCode = transition.ToStatus.code;
    await manager.save(txn);

    // 5. Run Post-Functions (Ordered)
    for (const pf of (transition.postFunctions || []).sort((a, b) => a.order - b.order)) {
      await this.scriptExecutor.runInSandbox(pf.code, { txn, payload, manager });
    }

    // 6. Log History (Immutable)
    await manager.save(WorkflowHistory, { TransactionID: transactionId, TransitionID: transitionId, CreatedBy: user.username });

    // 7. Route next approver
    await this.approvalRouter.findNextApprover(txn, manager);
  });
}
```

#### 4.3.2. Budget Fund Management (3 hàm sống còn)
```typescript
// budget-transaction.service.ts

// HOLD: Khi Submit Request
async holdFund(budgetPeriodId, amount, referenceId, manager) {
  const bp = await manager.findOne(BudgetPeriod, { where: { id: budgetPeriodId }, lock: { mode: "pessimistic_write" } });
  const available = bp.BudgetAmount - bp.EncumberedAmount - bp.ExpendedAmount;
  if (amount > available) await this.overBudgetPolicy.handle(bp, amount, available);
  bp.EncumberedAmount += amount;
  await manager.save(bp);
  await manager.save(BudgetTransaction, { Amount: amount, Status: 'HOLD', BudgetPeriodID: budgetPeriodId, ReferenceID: referenceId });
}

// COMMIT: Khi Payment Approved
async commitFund(budgetPeriodId, amount, referenceId, manager) {
  const bp = await manager.findOne(BudgetPeriod, { where: { id: budgetPeriodId }, lock: { mode: "pessimistic_write" } });
  bp.EncumberedAmount -= amount;
  bp.ExpendedAmount += amount;
  await manager.save(bp);
  await manager.update(BudgetTransaction, { ReferenceID: referenceId, Status: 'HOLD' }, { Status: 'COMMITTED' });
}

// CANCEL: Khi Request Rejected
async cancelFund(budgetPeriodId, amount, referenceId, manager) {
  const bp = await manager.findOne(BudgetPeriod, { where: { id: budgetPeriodId }, lock: { mode: "pessimistic_write" } });
  bp.EncumberedAmount -= amount;
  await manager.save(bp);
  await manager.update(BudgetTransaction, { ReferenceID: referenceId, Status: 'HOLD' }, { Status: 'CANCELLED' });
}
```

#### 4.3.3. SEQ Generator (Pessimistic Lock)
```typescript
// seq-generator.service.ts
async generate(transactionTypeId: string, manager: EntityManager): Promise<string> {
  const txType = await manager.findOne(TransactionType, { where: { id: transactionTypeId }, lock: { mode: "pessimistic_write" } });
  const newSEQ = txType.CurrentSEQ + (txType.IncrementSEQ || 1);
  txType.CurrentSEQ = newSEQ;
  await manager.save(txType);
  return `${txType.TransactionTypeCode}-${String(newSEQ).padStart(5, '0')}`;
}
```

#### 4.3.4. Advance Clearance Algorithm
```typescript
// advance-clearance.service.ts
async processClearance(paymentId, advanceId, manager) {
  const payment = await manager.findOne(Payment, { id: paymentId });
  const advance = await manager.findOne(Advance, { id: advanceId });
  const accountantTotal = await this.sumAccountantAmount(paymentId, manager);
  const difference = accountantTotal - advance.AdvanceAmount;

  if (difference > 0) await this.budgetService.holdFund(advance.BudgetPeriodID, difference, manager);
  else if (difference < 0) await this.budgetService.cancelFund(advance.BudgetPeriodID, Math.abs(difference), manager);

  await this.budgetService.commitFund(advance.BudgetPeriodID, accountantTotal, manager);
  advance.ClearingAmount = accountantTotal;
  advance.RemainingClearingAmount = 0;
  await manager.save(advance);
  await this.transactionLinkService.createLink(advance.TransactionID, payment.TransactionID, manager);
}
```

### 4.4. API Endpoints tổng hợp

| Module | Method | Endpoint | Mô tả |
|---|---|---|---|
| **Auth** | POST | `/api/v1/auth/login` | JWT Login |
| **Org** | GET | `/api/v1/departments` | Cây phòng ban |
| **Org** | GET | `/api/v1/employees` | Danh sách NV |
| **Org** | POST | `/api/v1/approval-trees` | Tạo cây duyệt |
| **Org** | POST | `/api/v1/delegations` | Ủy quyền |
| **Expense** | GET | `/api/v1/expenses?subCategoryId=X` | Cascade 3 cấp |
| **Product** | GET | `/api/v1/products?subCategoryId=X` | Cascade 3 cấp |
| **Budget** | POST | `/api/v1/budget-periods/allocate` | Phân bổ ma trận |
| **Budget** | GET | `/api/v1/budget-periods/:id/availability` | Kiểm tra số dư |
| **Budget** | POST | `/api/v1/budget-transfers` | Điều chuyển |
| **Budget** | POST | `/api/v1/budget-changes` | Điều chỉnh |
| **Workflow** | GET | `/api/v1/approval/inbox` | Việc cần duyệt |
| **Workflow** | POST | `/api/v1/approval/:txnId/execute/:transId` | Chuyển trạng thái |
| **Workflow** | POST | `/api/v1/script-registry/test` | Test Script Sandbox |
| **Transaction** | GET | `/api/v1/search?q=keyword` | Unified Search |
| **Transaction** | GET | `/api/v1/transaction-types?categoryCode=X` | Danh sách loại |
| **Transaction** | GET | `/api/v1/transactions/:id/related` | Đồ thị dòng tiền |
| **Request** | POST | `/api/v1/requests` | Tạo tờ trình |
| **Request** | POST | `/api/v1/requests/:id/submit` | Submit → Hold Budget |
| **Request** | POST | `/api/v1/requests/:id/close` | Force Close + Refund |
| **Advance** | POST | `/api/v1/advances` | Tạo tạm ứng |
| **Advance** | GET | `/api/v1/advances/uncleared?employeeId=X` | Danh sách nợ |
| **Payment** | POST | `/api/v1/payments/direct` | Thanh toán thẳng |
| **Payment** | POST | `/api/v1/payments/clearance` | Hoàn ứng |
| **Payment** | PUT | `/api/v1/payments/:id/audit` | KT chốt số |

---

## 5. FRONTEND ARCHITECTURE (Next.js)

### 5.1. Technology Stack

| Thư viện | Vai trò | Phiên bản |
|---|---|---|
| **Next.js** (App Router) | Framework React | 14+ |
| **TypeScript** | Type safety | 5+ |
| **TanStack Query** | Data fetching + Cache | v5 |
| **React Hook Form + Zod** | Form + Validation | Latest |
| **AG Grid** | DataGrid (Virtual Scroll) | Latest |
| **ReactFlow** | Workflow Designer + Graph | Latest |
| **React DnD** | Drag & Drop (Approval Tree) | Latest |
| **Monaco Editor** | Code Editor (Scripts) | Latest |
| **Zustand** | Global State | Latest |

### 5.2. Cấu trúc Routing (Module-based)

```
src/
  ├── app/
  │   ├── (auth)/login/page.tsx
  │   ├── (dashboard)/                    # GlobalLayout duy nhất
  │   │   ├── org/
  │   │   │   ├── departments/page.tsx    ← Tree View phòng ban
  │   │   │   ├── employees/page.tsx      ← DataGrid NV
  │   │   │   ├── approval-trees/page.tsx ← Drag & Drop Builder
  │   │   │   └── delegations/page.tsx    ← Calendar View
  │   │   ├── expense/page.tsx            ← Tree 3 cấp
  │   │   ├── product/page.tsx            ← Tree 3 cấp + Unit
  │   │   ├── budget/
  │   │   │   ├── periods/page.tsx        ← Excel-like Matrix
  │   │   │   ├── periods/[id]/page.tsx   ← Detail + Ledger
  │   │   │   ├── transfers/page.tsx      ← Dual Panel
  │   │   │   ├── changes/page.tsx
  │   │   │   └── reports/page.tsx        ← Dashboard Charts
  │   │   ├── workflow/
  │   │   │   ├── [id]/designer/page.tsx  ← ReactFlow Canvas
  │   │   │   ├── scripts/page.tsx        ← Monaco Editor
  │   │   │   └── properties/page.tsx
  │   │   ├── approval/inbox/page.tsx     ← Kanban Board
  │   │   ├── requests/
  │   │   │   ├── page.tsx                ← DataGrid + Filter
  │   │   │   ├── create/page.tsx         ← TypeSelector → Form
  │   │   │   ├── [id]/page.tsx           ← Detail + Timeline
  │   │   │   └── templates/page.tsx
  │   │   ├── advances/
  │   │   │   ├── page.tsx
  │   │   │   ├── create/page.tsx
  │   │   │   └── [id]/page.tsx
  │   │   └── payments/
  │   │       ├── page.tsx
  │   │       ├── direct/create/page.tsx
  │   │       ├── clearance/create/page.tsx  ← Split View
  │   │       ├── [id]/page.tsx
  │   │       └── accountant/page.tsx        ← Kanban Board KT
  ├── components/
  │   ├── layout/
  │   │   ├── GlobalLayout.tsx
  │   │   ├── DynamicSidebar.tsx          ← API-driven menu
  │   │   └── GlobalSearchBar.tsx         ← Unified Search
  │   ├── shared/
  │   │   ├── TransitionButtons.tsx       ← Render nút từ Workflow API
  │   │   ├── ApprovalTimeline.tsx        ← Tracking dọc (Shopee-style)
  │   │   ├── CascadeSelect.tsx           ← Chọn 3 cấp
  │   │   ├── BudgetProgressBar.tsx       ← Thanh 3 rổ tiền
  │   │   └── TransactionTypeSelector.tsx ← Modal chọn loại
  │   ├── workflow/
  │   │   ├── WorkflowDesigner.tsx        ← ReactFlow Canvas
  │   │   ├── QueryBuilder.tsx            ← AND/OR Logic Builder
  │   │   └── ScriptEditor.tsx            ← Monaco wrapper
  │   └── modals/
  │       ├── RejectModal.tsx
  │       ├── TaxModal.tsx
  │       └── CommentModal.tsx
  └── hooks/
      ├── useGlobalSearch.ts
      ├── useBudgetAvailability.ts
      ├── useAvailableTransitions.ts
      └── useAdvanceDebtCheck.ts
```

### 5.3. ScreenCode → Modal Mapping (Static, Type-safe)

```typescript
// screen-map.ts - Map ScreenCode từ Workflow → React Component
export const SCREEN_MAP: Record<string, React.ComponentType> = {
  'REJECT_SCREEN':  RejectModal,
  'TAX_SCREEN':     TaxModal,
  'COMMENT_SCREEN': CommentModal,
};
// TransitionButtons đọc ScreenCode → Mở Modal tương ứng → Gửi payload
```

---

## 6. UML DIAGRAMS

### 6.1. Use Case Diagram

```mermaid
graph LR
    subgraph "Internal Payment System"
        UC1["Tạo tờ trình (Request)"]
        UC2["Phê duyệt (Approve/Reject)"]
        UC3["Tạm ứng (Advance)"]
        UC4["Thanh toán (Payment)"]
        UC5["Hoàn ứng (Clearance)"]
        UC6["Quản lý ngân sách"]
        UC7["Điều chuyển/Điều chỉnh"]
        UC8["Cấu hình Workflow"]
        UC9["Tìm kiếm toàn cục"]
        UC10["Báo cáo P&L"]
    end

    EMP["👤 Nhân viên"] --> UC1
    EMP --> UC3
    EMP --> UC9
    MGR["👔 Quản lý"] --> UC2
    MGR --> UC7
    CFO["💼 CFO"] --> UC6
    CFO --> UC10
    ACC["📊 Kế toán"] --> UC4
    ACC --> UC5
    ADM["⚙️ Admin"] --> UC8
```

### 6.2. Class Diagram (Core Domain)

```mermaid
classDiagram
    class Transaction {
        +UUID id
        +String transactionSEQ
        +UUID referenceID
        +UUID transactionTypeID
        +String title
        +UUID statusID
        +String statusCode
        +UUID workflowID
        +createNode()
        +updateStatus()
    }

    class TransactionType {
        +UUID id
        +String code
        +int currentSEQ
        +int incrementSEQ
        +UUID workflowID
        +UUID categoryID
    }

    class BudgetPeriod {
        +UUID id
        +decimal allocatedAmount
        +decimal encumberedAmount
        +decimal expendedAmount
        +String overBudgetPolicy
        +getAvailable() decimal
    }

    class BudgetTransaction {
        +UUID id
        +decimal amount
        +String calculation
        +String status
        +UUID budgetPeriodID
        +UUID referenceID
    }

    class Request {
        +UUID id
        +UUID transactionID
        +String title
        +UUID requesterID
        +UUID budgetPeriodID
        +decimal totalAmount
        +decimal totalAmountPaid
        +decimal totalAmountRemaining
    }

    class Payment {
        +UUID id
        +UUID transactionID
        +UUID requestID
        +UUID advanceID
        +boolean advanceClearingTransaction
        +decimal totalAmount
        +decimal accountantTotalAmount
    }

    class Advance {
        +UUID id
        +UUID transactionID
        +decimal advanceAmount
        +decimal clearingAmount
        +decimal remainingClearingAmount
    }

    class WorkflowStatusTransition {
        +UUID id
        +UUID fromStatusID
        +UUID toStatusID
        +String transitionName
        +String screenCode
        +JSON propertiesJSON
    }

    Transaction "1" --> "1" TransactionType
    Transaction "1" --> "0..1" Request
    Transaction "1" --> "0..1" Payment
    Transaction "1" --> "0..1" Advance
    Request "1" --> "1" BudgetPeriod
    BudgetPeriod "1" --> "*" BudgetTransaction
    Payment "*" --> "0..1" Advance
```

### 6.3. Sequence Diagram: Submit Request Flow

```mermaid
sequenceDiagram
    actor User
    participant FE as Frontend
    participant API as Request API
    participant TXN as Transaction Service
    participant WF as Workflow Engine
    participant BDG as Budget Service
    participant APR as Approval Router
    participant DB as Database

    User->>FE: Click "Submit"
    FE->>API: POST /requests/:id/submit
    API->>DB: BEGIN TRANSACTION

    API->>API: Recalculate TotalAmount = SUM(Detail)
    API->>TXN: getTransaction(request.TransactionID)
    TXN->>DB: SELECT ... FOR UPDATE (Lock)

    API->>BDG: holdFund(budgetPeriodId, amount)
    BDG->>DB: SELECT BudgetPeriod FOR UPDATE (Lock)
    BDG->>BDG: Check OverBudgetPolicy
    alt HARD_BLOCK & Over Budget
        BDG-->>API: throw BudgetExceededException
        API->>DB: ROLLBACK
        API-->>FE: 400 OVER_BUDGET
    end
    BDG->>DB: UPDATE EncumberedAmount += amount
    BDG->>DB: INSERT BudgetTransaction (HOLD)

    API->>WF: executeTransition(txnId, SUBMIT)
    WF->>WF: Evaluate Conditions
    WF->>WF: Run Validators
    WF->>DB: UPDATE Transaction.StatusID
    WF->>WF: Run Post-Functions

    WF->>APR: findNextApprover(txn)
    APR->>DB: Query ApprovalDetail WHERE Priority > current
    APR->>APR: Check Delegation
    APR->>DB: INSERT Notification

    API->>DB: COMMIT TRANSACTION
    API-->>FE: 200 OK
    FE->>User: Hiện "Đã trình duyệt thành công"
```

### 6.4. Sequence Diagram: Advance Clearance Flow

```mermaid
sequenceDiagram
    actor KT as Kế toán
    participant FE as Frontend
    participant API as Payment API
    participant CLR as Clearance Service
    participant BDG as Budget Service
    participant DB as Database

    KT->>FE: Nhập hóa đơn + Chốt AccountantAmount
    FE->>API: POST /payments/clearance
    API->>DB: BEGIN TRANSACTION

    API->>CLR: processClearance(paymentId, advanceId)
    CLR->>DB: SUM(AccountantAmount) from PaymentDetail
    Note over CLR: accountantTotal = 11M, advanceAmount = 10M
    Note over CLR: difference = +1M (Công ty chi thêm)

    alt difference > 0
        CLR->>BDG: holdFund(difference = 1M)
        BDG->>DB: EncumberedAmount += 1M
    else difference < 0
        CLR->>BDG: cancelFund(|difference|)
        BDG->>DB: EncumberedAmount -= |difference|
    end

    CLR->>BDG: commitFund(accountantTotal = 11M)
    BDG->>DB: EncumberedAmount -= 11M, ExpendedAmount += 11M

    CLR->>DB: UPDATE Advance (ClearingAmount, Remaining = 0)
    CLR->>DB: INSERT AdvancePayment record
    CLR->>DB: INSERT TransactionLink (Advance → Payment)
    CLR->>DB: INSERT ExpenseTransaction (OLAP)

    API->>DB: COMMIT TRANSACTION
    API-->>FE: 200 OK
    FE->>KT: Hiện "Hoàn ứng thành công"
```

### 6.5. State Machine Diagram (Request Workflow)

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Tạo mới
    DRAFT --> PENDING : Submit (Hold Budget)
    PENDING --> APPROVED : Sếp duyệt
    PENDING --> REJECTED : Sếp từ chối (Cancel Budget)
    APPROVED --> PARTIALLY_PAID : Thanh toán 1 phần
    APPROVED --> FULLY_PAID : Thanh toán hết
    PARTIALLY_PAID --> FULLY_PAID : Thanh toán phần còn lại
    APPROVED --> CLOSED : Force Close (Refund Budget dư)
    PARTIALLY_PAID --> CLOSED : Force Close (Refund phần còn)
    REJECTED --> [*]
    FULLY_PAID --> [*]
    CLOSED --> [*]
```

### 6.6. Activity Diagram: End-to-End Cash Outflow

```mermaid
flowchart TD
    START([NV tạo tờ trình]) --> CHOOSE{Chọn TransactionType}
    CHOOSE -->|CAPEX| FORM[Điền form tờ trình]
    CHOOSE -->|OPEX| FORM
    CHOOSE -->|Travel| FORM
    FORM --> SUBMIT[Submit → Hold Budget]
    SUBMIT --> APPROVE{Sếp duyệt?}
    APPROVE -->|Reject| CANCEL[Cancel Budget → Hoàn trả]
    APPROVE -->|Approve| DECIDE{Cần tạm ứng?}
    DECIDE -->|Có| ADVANCE[Tạo phiếu Tạm ứng]
    ADVANCE --> ADV_HOLD[Hold Budget cho Advance]
    ADV_HOLD --> BUY[NV đi mua hàng]
    BUY --> CLEARANCE[Hoàn ứng: Nộp hóa đơn]
    CLEARANCE --> AUDIT[KT chốt số AccountantAmount]
    AUDIT --> COMMIT[Commit Budget → Ghi sổ chi phí]
    DECIDE -->|Không| DIRECT[Thanh toán thẳng]
    DIRECT --> AUDIT2[KT chốt số]
    AUDIT2 --> COMMIT2[Commit Budget → Ghi sổ chi phí]
    COMMIT --> DONE([Hoàn tất])
    COMMIT2 --> DONE
    CANCEL --> DONE
```

### 6.7. Deployment Diagram

```mermaid
graph TB
    subgraph "Client Layer"
        BROWSER["🌐 Web Browser"]
    end

    subgraph "Application Layer"
        NEXTJS["Next.js (SSR/CSR)\nPort 3000"]
        NESTJS["NestJS API Server\nPort 4000"]
        SANDBOX["isolated-vm\nSandbox (8MB/5s limit)"]
    end

    subgraph "Data Layer"
        SQLSRV["SQL Server / PostgreSQL\n~48 Tables | 11 Schemas"]
    end

    BROWSER -->|HTTPS| NEXTJS
    NEXTJS -->|REST API| NESTJS
    NESTJS --> SANDBOX
    NESTJS -->|TypeORM| SQLSRV
```

---

## 7. CROSS-MODULE INTEGRATION FLOWS

### 7.1. Ma trận tương tác giữa các Module

| Caller ↓ / Callee → | Transaction | Budget | Workflow | Approval |
|---|---|---|---|---|
| **Request** | createNode() | holdFund() | executeTransition() | findNextApprover() |
| **Payment** | createNode(), createLink() | commitFund() | executeTransition() | dispatchToAccountant() |
| **Advance** | createNode(), createLink() | holdFund() | executeTransition() | findNextApprover() |
| **BudgetTransfer** | createNode() | holdFund() × 2 quỹ | executeTransition() | findNextApprover() |
| **BudgetChange** | createNode() | adjustAllocated() | executeTransition() | findNextApprover() |

### 7.2. Data Routing via TransactionTypeCategory

```
Frontend bấm "Create" ở phân hệ X
    ↓
GET /api/v1/transaction-types?categoryCode=X
    ↓
Hiển thị N loại (VD: CAPEX, OPEX, Travel)
    ↓
User chọn → Gửi transactionTypeId
    ↓
Backend:
  1. createNode(transactionTypeId) → Sinh SEQ + Gắn Workflow
  2. createDocument(payload)       → Tạo Request/Advance/Payment
  3. Link Node ↔ Document         → ReferenceID
```

---

## 8. SECURITY ARCHITECTURE

| Layer | Cơ chế | Chi tiết |
|---|---|---|
| **Authentication** | JWT + Refresh Token | Hết hạn 15 phút, Refresh 7 ngày |
| **Authorization** | Role-based (RBAC) | `AppMenu.Role` quyết định menu hiển thị |
| **API Protection** | Rate Limiting | 100 requests/phút/user |
| **Script Sandbox** | isolated-vm | RAM: 8MB, Timeout: 5s, Chặn `process`/`require`/`fetch` |
| **Data Protection** | Soft Delete | KHÔNG bao giờ DELETE cứng bản ghi tài chính |
| **Audit Trail** | 3 lớp chồng | WorkflowHistory + BudgetTransaction + ExpenseTransaction |
| **Concurrency** | Pessimistic Lock | `SELECT FOR UPDATE` trên BudgetPeriod + TransactionType |
| **Input Validation** | Class-validator + Zod | Backend (DTO) + Frontend (Schema) song song |

---

## 9. PERFORMANCE & SCALABILITY

### 9.1. Database Optimization

| Kỹ thuật | Áp dụng cho | Điều kiện |
|---|---|---|
| **Full-Text Index** | `Transaction.Title + TransactionSEQ` | Unified Search O(log N) |
| **Covering Index** | `TransactionLink` (3 bộ) | Graph traversal không cần table lookup |
| **Composite Index** | `ApprovalDetail(ApprovalID, Priority, Limit)` | Tìm người duyệt tiếp theo |
| **Table Partitioning** | `BudgetTransaction`, `ExpenseTransaction`, `WorkflowHistory` | Khi > 1 triệu dòng |
| **DB Sequence** | Thay `CurrentSEQ` on TransactionType | Khi > 100 tạo/giây |

### 9.2. Backend Optimization

| Kỹ thuật | Chi tiết |
|---|---|
| **Lock Order** | Luôn lock BudgetPeriod theo ID ASC → Tránh Deadlock |
| **Max Transition Depth** | Giới hạn 10 lần chuyển trạng thái/request → Tránh Circular Transition |
| **Reconciliation Job** | Cron 2:00 AM: Đối soát SUM(BudgetTransaction) vs BudgetPeriod |
| **Debt Reminder Job** | Cron 8:00 AM: Email nhắc nhở hoàn ứng sau 30/60/90 ngày |

### 9.3. Frontend Optimization

| Kỹ thuật | Chi tiết |
|---|---|
| **Dynamic Import** | ReactFlow (200KB), Monaco Editor (2MB) → Lazy load |
| **Virtual Scrolling** | AG Grid cho DataGrid > 100 dòng |
| **Debounce** | GlobalSearch: 300ms, BudgetCheck: 500ms |
| **Stale Time** | MasterData: 10 phút, Budget: 30 giây, Search: 0 (Luôn fresh) |
| **Auto-save Draft** | localStorage backup mỗi 30 giây |

---

## 10. RISK MATRIX

### 10.1. Rủi ro mức 🔴 NGUY HIỂM (Phải xử lý trước khi Go-live)

| # | Rủi ro | Module | Khắc phục |
|---|---|---|---|
| 1 | Deadlock khi 2 phiếu Hold cùng lúc | Budget | Lock Order cố định (Sort ID ASC) |
| 2 | Inconsistency BudgetPeriod vs BudgetTransaction | Budget | Atomic DB Transaction + Reconciliation Job |
| 3 | Clearance Algorithm tính sai | Advance_Payment | Unit Test 100% (3 kịch bản: =, <, >) |
| 4 | Double Payment | Payment | Validator: `TotalAmountRemaining >= PaymentAmount` |
| 5 | Race Condition trên CurrentSEQ | Transaction | Pessimistic Write Lock |
| 6 | Orphan Nodes | Transaction | Atomic Transaction bọc toàn bộ |
| 7 | Script độc hại trong Sandbox | Workflow | isolated-vm: Chặn process/require, RAM 8MB, Timeout 5s |
| 8 | Circular Transition vô hạn | Workflow | Max Transition Depth = 10 |
| 9 | PropertiesJSON corrupt | Workflow | AJV/Zod validate JSON schema trước khi lưu |
| 10 | Cascade Delete mất dữ liệu | MasterData | TUYỆT ĐỐI Soft Delete, check FK trước khi disable |

### 10.2. Rủi ro mức ⚠️ TRUNG BÌNH (Cần xử lý trong Sprint 1-2)

| # | Rủi ro | Module | Khắc phục |
|---|---|---|---|
| 1 | Denormalization Drift | MasterData | SCD hoặc Sync Background Job |
| 2 | Delegation bị lợi dụng | Org | DelegationLimit <= Limit gốc |
| 3 | Số dư âm (Negative Balance) | Budget | Frontend hiển thị đỏ + Email notification |
| 4 | ExpenseTransaction out-of-sync | Budget | Ghi đồng bộ trong DB Transaction |
| 5 | NV quên hoàn ứng (Nợ xấu) | Advance | Validator chặn tạo mới + Email reminder 30/60/90 ngày |
| 6 | KT sửa số quá nhiều | Payment | Lưu vết EmployeeAmount vs AccountantAmount song song |
| 7 | SearchVector lạc hậu | Transaction | Sync Transaction.Title khi Update Document |
| 8 | Approval Tree Deadlock | Workflow | Fallback tới Super Approver |
| 9 | Stale Budget Data trên UI | Frontend | refetchInterval: 30s + Invalidate sau Submit |
| 10 | Form mất dữ liệu khi tắt tab | Frontend | Auto-save localStorage mỗi 30s |

---

## PHỤ LỤC: DANH SÁCH TÀI LIỆU THAM CHIẾU

| File | Thư mục | Nội dung |
|---|---|---|
| Master_System.md | `/InternalPaymentSystem/` | Tổng quan kiến trúc + Kế hoạch triển khai 6 Phase |
| MasterData_System.md | `/MasterData/` | Module MasterData tổng thể |
| MasterData_Databaseschema.md | `/MasterData/` | Schema chi tiết Org/Expense/Product |
| MasterData_Backend.md | `/MasterData/` | NestJS API + Business Logic |
| MasterData_UXUI.md | `/MasterData/` | Wireframes + Interaction Design |
| MasterData_Frontend.md | `/MasterData/` | Next.js Components + Hooks |
| Budget_System.md | `/Budget/` | Module Budget tổng thể |
| Budget_Databaseschema.md | `/Budget/` | Schema Budget + Approved tables |
| Budget_Backend.md | `/Budget/` | NestJS holdFund/commitFund/cancelFund |
| Budget_UXUI.md | `/Budget/` | Matrix Grid + Progress Bar wireframes |
| Budget_Frontend.md | `/Budget/` | Next.js Budget components |
| Reuirement_Approved.md | `/Budget/` | 7 ADRs đã chốt |
| Workflow_System.md | `/Workflow/` | Module Workflow tổng thể |
| Workflow_Databaseschema.md | `/Workflow/` | Schema Workflow + Script Registry |
| Workflow_Backend.md | `/Workflow/` | Engine + Condition Evaluator + Sandbox |
| Workflow_UXUI.md | `/Workflow/` | Designer + Query Builder + Inbox |
| Workflow_Frontend.md | `/Workflow/` | ReactFlow + Monaco + TransitionButtons |
| Transaction_System.md | `/Transaction/` | Module Transaction tổng thể |
| Transaction_Databaseschema.md | `/Transaction/` | Schema + Index Strategy |
| Transaction_Backend.md | `/Transaction/` | SEQ Generator + Search + Graph |
| Transaction_UXUI.md | `/Transaction/` | GlobalSearch + TypeSelector + Graph |
| Transaction_Frontend.md | `/Transaction/` | Next.js Search + Selector components |
| Requirement_Approved.md | `/Transaction/` | 4 ADRs đã chốt |
| Request_System.md | `/Request/` | Module Request tổng thể |
| Request_Databaseschema.md | `/Request/` | Schema Request + Template |
| Request_Backend.md | `/Request/` | Submit + ForceClose + Template logic |
| Request_UXUI.md | `/Request/` | Form wireframes + Budget Bar |
| Request_Frontend.md | `/Request/` | RequestForm + SmartProductSelect |
| Advance_Payment_System.md | `/Advance_Payment/` | Module Advance+Payment tổng thể |
| Advance_Payment_Databaseschema.md | `/Advance_Payment/` | Schema Advance/Payment/Config |
| Advance_Payment_Backend.md | `/Advance_Payment/` | Clearance Algorithm + Dispatcher |
| Advance_Payment_UXUI.md | `/Advance_Payment/` | Split View + Kanban wireframes |
| Advance_Payment_Frontend.md | `/Advance_Payment/` | ClearanceForm + DebtWarning + Kanban |
