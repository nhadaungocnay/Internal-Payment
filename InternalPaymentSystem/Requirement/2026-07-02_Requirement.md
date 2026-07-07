# Nhật ký Yêu cầu Nghiệp vụ - 2026-07-02 (Requirement Log)
*Dự án: Hệ thống Thanh toán Nội bộ (Internal Payment System)*
*Hội thoại bàn bạc về Liên kết Approval Tree với các module khác*

---

## 1. Mục đích và Hiện trạng
- **Mục đích:** Sau khi hoàn thiện cây phê duyệt (Approval Tree v2), cần liên kết module phê duyệt với các module khác (Budget, Request, Workflow, Transaction) để khép kín vòng hoạt động của hệ thống (End-to-End Operational Loop).
- **Phân tích từ GitNexus:**
  - `ApprovalRouterService` hiện đang định tuyến người duyệt bằng cách truy vấn `ApprovalTreeID` được gắn cứng trên `TransactionNode`.
  - Tuy nhiên, luồng tạo tờ trình (Request) chưa tự động gán `ApprovalTreeID` từ ngân sách tương ứng.
  - Các bước phê duyệt cuối cùng (Final Approve) chưa liên kết với `ExpenseTransaction` để ghi sổ cái chi phí (hiện tại mới chỉ có `BUDGET_COMMIT`).

## 2. Các điểm cần liên kết (Integration Points)

### 2.1. Tự động gán Cây phê duyệt (Request → BudgetApprovalTree)
- **Vấn đề:** Khi nhân viên tạo tờ trình (Request) và chọn một Ngân sách (BudgetPeriod), hệ thống chưa tự động biết phải dùng cây phê duyệt nào.
- **Giải pháp:** 
  - Khai thác bảng `BudgetApprovalTree` (chứa quan hệ `BudgetID` + `ExecutingDepartmentID` -> `ApprovalTreeID`).
  - Trong `RequestService`, khi tạo mới tờ trình (Submit):
    1. Lấy `BudgetID` từ request.
    2. Lấy `DepartmentID` của người tạo (hoặc `ExecutingDepartmentID` được chỉ định).
    3. Truy vấn `BudgetApprovalTree` để lấy ra `ApprovalTreeID` phù hợp nhất.
    4. Gán `ApprovalTreeID` này vào bản ghi `TransactionNode`.

### 2.2. Kiểm soát quyền sử dụng ngân sách (Workflow Validator → BudgetDepartment)
- **Vấn đề:** Chưa kiểm tra quyền ACL sử dụng ngân sách (ai được phép dùng ngân sách của phòng ban nào) trong quá trình Approval.
- **Giải pháp:**
  - Tạo Validator mới trong `WorkflowValidatorFactory` (ví dụ: `BudgetAclValidator`).
  - Khi luồng duyệt bắt đầu, Validator này sẽ quét bảng `BudgetDepartment` để đảm bảo người tạo tờ trình hoặc người phê duyệt thuộc danh sách được cấp quyền sử dụng/phê duyệt ngân sách đó.

### 2.3. Cập nhật Workflow Engine (Workflow → ExpenseTransaction)
- **Vấn đề:** Khi kết thúc vòng duyệt (thanh toán hoàn tất), hệ thống mới chỉ trừ quỹ (`BUDGET_COMMIT`) nhưng chưa tạo bản ghi sổ cái `ExpenseTransaction` phục vụ báo cáo.
- **Giải pháp:**
  - Viết thêm một Post-Function Executor mới: `EXPENSE_RECORD`.
  - Cấu hình Transition cuối cùng (VD: trạng thái `COMPLETED` của Payment) gọi post-function này.
  - `EXPENSE_RECORD` sẽ tạo bản ghi trong `ExpenseTransaction` với `Amount`, `BudgetID`, `TransactionDate` để kế toán có thể hạch toán chính xác.

### 2.4. Hiển thị UI: Flow của Transaction (TransactionLink)
- **Giải pháp:** Hiển thị cho người duyệt thấy được luồng liên kết (Ví dụ: Tờ trình -> Tạm ứng -> Thanh toán) dựa trên `TransactionLink` để người duyệt có bức tranh tổng thể về các khoản đã chi trước khi phê duyệt khoản tiếp theo.

---

## 3. Đánh giá Impact (Blast Radius)
Theo phân tích từ GitNexus:
- Việc tự động gán cây duyệt sẽ thay đổi tại `RequestService.create()` (impact thấp, chỉ gán thêm ID trước khi insert).
- Thay đổi Workflow Validation ảnh hưởng đến `WorkflowEngineService.executeTransition()` (impact trung bình, thêm 1 lớp validator mới).
- Việc ghi `ExpenseTransaction` là module tách biệt (impact thấp), chỉ bổ sung Executor vào `WorkflowExecutorFactory`.

## 4. Kế hoạch tiếp theo
- Chờ Stakeholder xác nhận phương án liên kết.
- (Người dùng sử dụng lệnh `[APPROVE] mục 2.x` để đồng ý tiến hành triển khai các liên kết này).

---

## 5. [TALK] Phân tích Toàn diện Hệ thống — BA & DBA (10:40 02/07/2026)

**Người tham gia:** BA, DBA
**Mục đích:** Kiểm tra, phân tích, đánh giá lại toàn bộ hệ thống dựa trên GitNexus (5,076 symbols, 7,980 edges, 225 clusters, 109 execution flows) và nguồn tài liệu đã có, nhằm xác định vòng hoạt động (Operational Loop) hoàn chỉnh và các điểm hở cần liên kết.

### 5.1. Kiểm kê Hệ thống Hiện tại (System Inventory)

#### A. Backend — 59 Entity Files | 7 Module chính

| # | Module | Entities | Services chính | Status |
|---|--------|----------|-----------------|--------|
| 0 | **Core** | User, Role, UserRole, Notification, AuditLog, SystemConfig, AppMenu, Attachment, JobSchedule, ModelAccess | AuthService, NotificationGateway, AuditLogSubscriber | ✅ DONE |
| 1a | **Org** | Department, Employee, ApprovalPosition | OrgService | ✅ DONE |
| 1b | **Approval** | ApprovalTree, ApprovalDetail, ApprovalDelegation | ApprovalService (Hybrid JSON+Relational, 4 ApprovalType, Versioning, Clone, Reindex) | ✅ DONE |
| 1c | **Expense & Product** | Expense, ExpenseCategory, ExpenseSubCategory, Product, ProductCategory, ProductSubCategory, Unit, ProductUnit | MasterDataService | ✅ DONE |
| 2 | **Budget** | Budget, Period, BudgetPeriod, BudgetTransaction, BudgetOwner, BudgetDepartment, BudgetTransfer, BudgetTransferDetail, BudgetChange, BudgetChangeDetail, **BudgetApprovalTree**, **ExpenseTransaction** | BudgetService, BudgetTransactionService (hold/commit/cancel/adjust + pessimistic lock), BudgetReconcileService, OverBudgetPolicyService | ✅ DONE |
| 3 | **Transaction** | Transaction, TransactionType, TransactionTypeCategory, TransactionLink | TransactionService (createNode, SEQ Generator) | ✅ DONE |
| 4 | **Workflow** | Workflow, WorkflowStatus, WorkflowStatusTransition, WorkflowHistory, StatusCategory, WorkflowScriptRegistry, WorkflowPropertyDictionary, Status | WorkflowEngineService, ApprovalRouterService, EscalationService, ConditionEvaluatorService, ScriptExecutorService | ✅ DONE |
| 5 | **Request** | Request, RequestDetail, RequestTemplate, RequestTemplateDetail | RequestService (create, submit) | ✅ DONE |
| 6 | **Advance & Payment** | Advance, AdvanceDetail, Payment, PaymentDetail, AdvancePayment, **AccountingCategoryApprover** | AdvanceService, PaymentService (Clearance Algorithm) | ✅ DONE |

#### B. Workflow Executors & Validators

| Type | Code | File | Status |
|------|------|------|--------|
| Executor | `BUDGET_HOLD` | `budget-hold.executor.ts` | ✅ Hoạt động |
| Executor | `BUDGET_COMMIT` | `budget-commit.executor.ts` | ✅ Hoạt động |
| Executor | `BUDGET_CANCEL` | `budget-cancel.executor.ts` | ✅ Hoạt động |
| Executor | `BUDGET_ADJUST` | `budget-adjust.executor.ts` | ✅ Hoạt động |
| Executor | `BUDGET_TRANSFER` | `budget-transfer.executor.ts` | ✅ Hoạt động |
| Executor | `EXPENSE_RECORD` | ❌ Chưa có | 🔴 CẦN TẠO |
| Validator | `BUDGET_REMAINING_VALIDATOR` | `budget-remaining.validator.ts` | ✅ Hoạt động |
| Validator | `BUDGET_ACL_VALIDATOR` | ❌ Chưa có | 🟡 CẦN TẠO |

#### C. Frontend — 54 Pages

| Module | Các trang chính | Status |
|--------|----------------|--------|
| Org | department, employee, position | ✅ DONE |
| Approval | tree, template, delegation, inbox | ✅ DONE |
| Budget | list, period, owners, departments, allocation, transactions, reports, transfers, changes | ✅ DONE |
| Workflow | list, designer (ReactFlow), status, categories, scripts, properties | ✅ DONE |
| Request | list, create, detail | ✅ DONE |
| Advance & Payment | advance/list, advance/create, advance/detail, payment/list, payment/create, payment/detail | ✅ DONE |
| Transaction | list, create, types, categories | ✅ DONE |
| Workspace | approval (Inbox duyệt), accountant workspace | ✅ DONE |
| Search | GlobalSearchBar component | ✅ DONE |

---

### 5.2. Sơ đồ Vòng Hoạt động End-to-End (Operational Loop)

Dưới đây là sơ đồ mô tả vòng hoạt động kỳ vọng hoàn chỉnh của hệ thống, với các mũi tên chỉ rõ điểm liên kết:

```
┌─────────────────── VÒNG HOẠT ĐỘNG HỆ THỐNG THANH TOÁN NỘI BỘ ───────────────────┐
│                                                                                    │
│  ① NHÂN VIÊN TẠO TỜ TRÌNH (Request)                                               │
│  ├── Chọn BudgetPeriod ──→ [AUTO] BudgetApprovalTree ──→ Gán ApprovalTreeID       │
│  ├── Validate BudgetDepartment ACL ✅ (đã có trong RequestService.create)           │
│  ├── Tạo TransactionNode (SEQ, WorkflowID, StatusID=DRAFT)                         │
│  └── Tạo RequestDetail (Products + Expenses)                                       │
│                              │                                                     │
│                              ▼                                                     │
│  ② SUBMIT TỜ TRÌNH (Request → Workflow Engine)                                     │
│  ├── WorkflowEngine.executeTransition(DRAFT → PENDING)                             │
│  ├── [VALIDATOR] BUDGET_REMAINING_VALIDATOR ← Kiểm tra quỹ còn                     │
│  ├── [VALIDATOR] BUDGET_ACL_VALIDATOR ← 🔴 CHƯA CÓ trong Workflow                  │
│  ├── [POST-FUNC] BUDGET_HOLD ← Giữ tiền (Encumbered)                              │
│  └── [ROUTING] ApprovalRouter.findNextApprover() ← Gán CurrentApproverID           │
│                              │                                                     │
│                              ▼                                                     │
│  ③ LUỒNG PHÊ DUYỆT (Approval Flow)                                                │
│  ├── ApprovalRouterService: ORG mode (Priority + Limit routing)                     │
│  ├── resolveTargetId: EMPLOYEE (trực tiếp) | POSITION (dynamic, parent fallback)   │
│  ├── ApprovalDelegation: Ủy quyền tự động check                                    │
│  ├── EscalationService: CronJob nhắc nhở + leo cấp khi quá hạn                     │
│  ├── Notification: Gửi cho người duyệt tiếp theo                                   │
│  └── WorkflowHistory: Snapshot immutable                                            │
│                              │                                                     │
│                ┌─────────────┼──────────────┐                                      │
│                ▼             ▼              ▼                                      │
│  ④ TẠM ỨNG (Advance)    ⑤ THANH TOÁN (Payment)    ⑥ REJECT / FORCE CLOSE          │
│  ├── Liên kết RequestID  ├── Liên kết RequestID    ├── [POST-FUNC] BUDGET_CANCEL   │
│  ├── Submit → Workflow   ├── Clearance Algorithm   │   🟡 Force Close chưa         │
│  ├── BUDGET_HOLD         ├── AdvancePayment (cấn)  │   triển khai đầy đủ           │
│  └── TransactionLink     ├── Submit → Workflow     └── Reversal Entry              │
│       (DAG Parent)       ├── [POST-FUNC] BUDGET_COMMIT                             │
│                          ├── [POST-FUNC] EXPENSE_RECORD ← 🔴 CHƯA CÓ              │
│                          └── TransactionLink (DAG Parent)                           │
│                              │                                                     │
│                              ▼                                                     │
│  ⑦ SỔ CÁI & BÁO CÁO                                                              │
│  ├── BudgetTransaction (OLTP): Hold/Commit/Cancel/Adjust                           │
│  ├── ExpenseTransaction (OLAP): 🔴 Entity có nhưng chưa ghi dữ liệu               │
│  ├── BudgetReconcileService: CronJob 2h sáng đối chiếu                             │
│  └── Budget Reports: Dashboard + P&L ← 🟡 Chưa kết nối ExpenseTransaction         │
│                                                                                    │
│  ⑧ ACCOUNTING DISPATCH                                                             │
│  ├── AccountingCategoryApprover entity: ✅ Có                                       │
│  ├── dispatchToAccountant(): 🟡 Stub, chưa triển khai logic                        │
│  └── Accountant Workspace Page: ✅ Có nhưng chưa có data pipeline                   │
│                                                                                    │
│  ⑨ VISUALIZE DÒNG TIỀN                                                             │
│  ├── TransactionLink entity: ✅ Có (DAG)                                            │
│  └── Graph UI: 🟢 Chưa có trang hiển thị                                           │
│                                                                                    │
└────────────────────────────────────────────────────────────────────────────────────┘
```

---

### 5.3. Ma trận Gap — Đối chiếu Source Code vs. Vòng Hoạt Động

| # | Gap | Bước trong Loop | Mức độ | Source Code hiện tại | Cần làm |
|---|-----|-----------------|--------|----------------------|---------|
| G1 | **Auto-assign ApprovalTree** | ① Request Create | 🔴 CRITICAL | `RequestService.create()` nhận `ApprovalTreeID` từ payload (user chọn thủ công trên UI) | Khi user chọn `BudgetPeriodID`, tự động query `BudgetApprovalTree` (BudgetID + DepartmentID) → gán `ApprovalTreeID` vào Transaction. Nếu không tìm thấy → fallback hoặc báo lỗi. |
| G2 | **Budget ACL Validator trong Workflow** | ② Submit | 🟡 MEDIUM | `BudgetDepartment` ACL check **đã có** trong `RequestService.create()` (line 34-44), nhưng **chưa có** ở lớp Workflow Validator khi chuyển trạng thái Approve | Tạo `BudgetAclValidator` đăng ký vào `WorkflowValidatorFactory` để check ACL ở mỗi bước chuyển trạng thái quan trọng (Submit, Approve) |
| G3 | **EXPENSE_RECORD Executor** | ⑤ Payment Complete | 🔴 CRITICAL | `WorkflowExecutorFactory` chỉ có 5 executors (HOLD/COMMIT/CANCEL/ADJUST/TRANSFER). `ExpenseTransaction` entity tồn tại nhưng không ai ghi vào. | Tạo `ExpenseRecordExecutor` → đăng ký `EXPENSE_RECORD` vào Factory. Cấu hình Transition cuối của Payment gọi executor này. |
| G4 | **Force Close Request** | ⑥ Force Close | 🟡 MEDIUM | Không có endpoint/transition riêng. `BUDGET_CANCEL` executor có nhưng chưa trigger. | Tạo transition FORCE_CLOSE trong Workflow → gọi `BUDGET_CANCEL` → update Transaction status |
| G5 | **Accounting Dispatcher** | ⑧ Dispatch | 🟡 MEDIUM | `ApprovalRouterService.dispatchToAccountant()` tại line 210 là **stub trống** (chỉ log). Entity `AccountingCategoryApprover` tồn tại. | Triển khai logic phân công KT viên dựa trên `AccountingCategoryApprover`, gắn vào routing mode `ACCOUNTING_DISPATCH`. |
| G6 | **Transaction Link Graph UI** | ⑨ Visualize | 🟢 LOW | `TransactionLink` entity có. Backend API có. Frontend chưa có trang graph. | Tạo trang `/transaction/graph/[id]` dùng ReactFlow hiển thị DAG quan hệ Request↔Advance↔Payment. |
| G7 | **Budget Reports kết nối ExpenseTransaction** | ⑦ Reporting | 🟢 LOW | Trang `/budget/reports` đã có. `ExpenseTransaction` entity có nhưng chưa có data. | Sau khi G3 hoàn thành, bổ sung query ExpenseTransaction vào Report Dashboard. |
| G8 | **Snapshot ApprovalTree khi Submit** | ② Submit | 🟡 MEDIUM | `WorkflowEngineService` tại line 157-165 đã snapshot `ApprovalTreeVersion` + `ApprovalType` vào Transaction khi routing mode = `APPROVAL_TREE`. **Tuy nhiên**, chỉ snapshot khi thiếu, không bắt buộc. | Đảm bảo luôn snapshot version tại thời điểm Submit (không phải lần route đầu tiên). |

---

### 5.4. Phân tích Chi tiết Các Luồng Execution (GitNexus Processes)

Từ GitNexus, hệ thống nhận diện được **109 execution flows**. Các luồng quan trọng liên quan đến vòng hoạt động:

| Process | Mô tả | Bước | Trạng thái |
|---------|--------|------|-----------|
| `Submit → Run` | Request Submit → WorkflowEngine.executeTransition | 5 steps | ✅ Hoạt động |
| `SubmitAdvance → Run` | Advance Submit → WorkflowEngine.executeTransition | 5 steps | ✅ Hoạt động |
| `SubmitPayment → Run` | Payment Submit → WorkflowEngine.executeTransition | 5 steps | ✅ Hoạt động |
| `ProcessEscalations → GetCreatorDepartmentId` | Escalation → resolveTargetId → getCreatorDepartmentId | 4 steps | ✅ Hoạt động |
| `ProcessEscalations → FindEmployeeWithPosition` | Escalation → resolveTargetId → findEmployeeWithPosition (parent fallback) | 4 steps | ✅ Hoạt động |
| `ProcessEscalations → SendNotification` | Escalation → sendNotification | 3 steps | ✅ Hoạt động |
| `SeedTransferWorkflow` | Seed dữ liệu Workflow Transfer | 2 steps | ✅ Tiện ích |
| Request → ExpenseTransaction | Request hoàn tất → Ghi sổ cái chi phí | - | 🔴 Chưa có |
| Request → Auto ApprovalTree | Request tạo → Tự động gán cây duyệt | - | 🔴 Chưa có |

---

### 5.5. Đánh giá Rủi ro & Impact (Blast Radius Assessment)

| Thay đổi | File bị ảnh hưởng | Blast Radius | Rủi ro |
|----------|-------------------|-------------|--------|
| G1: Auto-assign ApprovalTree | `RequestService.create()`, `request/create/page.tsx` (FE) | **THẤP** — Chỉ thêm logic query `BudgetApprovalTree` trước khi tạo TransactionNode. Không thay đổi schema. | Rủi ro nếu `BudgetApprovalTree` chưa có data seed → cần plan seed data |
| G2: Budget ACL Validator | `budget-acl.validator.ts` (NEW), `workflow-validator.factory.ts` (1 dòng thêm vào map) | **THẤP** — Thêm class mới, thêm 1 entry vào factory map. Không sửa logic cũ. | Không có rủi ro. Cần cấu hình Transition PropertiesJSON. |
| G3: EXPENSE_RECORD Executor | `expense-record.executor.ts` (NEW), `workflow-executor.factory.ts` (1 dòng), `ExpenseTransaction` entity (đã có) | **THẤP** — Tương tự G2, thêm class mới. | Cần đảm bảo data `ExpenseID`, `ExpenseSubCategoryID`, `BudgetOwnerID` có sẵn trong context Payment. |
| G4: Force Close | `WorkflowEngineService` (không sửa, chỉ cấu hình Transition mới), Frontend (thêm nút) | **TRUNG BÌNH** — Cần tạo Transition mới trong Workflow Designer + logic hoàn tiền | Cần test kỹ scenario có Advance đang chạy dở. |
| G5: Accounting Dispatcher | `approval-router.service.ts` (sửa stub `dispatchToAccountant`), FE: accountant workspace | **TRUNG BÌNH** — Thay đổi code trong service đang hoạt động | Cần xác nhận quy tắc phân công KT viên. |

---

### 5.6. Đề xuất Thứ tự Ưu tiên Triển khai (Phân nhóm)

#### 🎯 Nhóm A — Khớp nối vòng lõi (P0 — Bắt buộc để Operational Loop chạy được)

| # | Gap | Công việc | Ước lượng |
|---|-----|-----------|-----------|
| A1 | G1 | Auto-assign ApprovalTree từ BudgetApprovalTree khi tạo Request | 0.5 ngày |
| A2 | G3 | Tạo `EXPENSE_RECORD` executor + đăng ký vào Factory | 0.5 ngày |
| A3 | G8 | Đảm bảo snapshot ApprovalTree version khi Submit | 0.5 ngày |

> **Hoàn thành Nhóm A = Vòng hoạt động chính (Create → Submit → Approve → Hold → Commit → Expense Record) chạy end-to-end.**

#### 🎯 Nhóm B — Tăng cường Kiểm soát (P1)

| # | Gap | Công việc | Ước lượng |
|---|-----|-----------|-----------|
| B1 | G2 | Tạo `BudgetAclValidator` trong Workflow Validator | 0.5 ngày |
| B2 | G4 | Triển khai Force Close (Transition + BUDGET_CANCEL) | 1 ngày |

#### 🎯 Nhóm C — Nâng cấp Trải nghiệm (P2)

| # | Gap | Công việc | Ước lượng |
|---|-----|-----------|-----------|
| C1 | G5 | Triển khai Accounting Dispatcher | 1 ngày |
| C2 | G6 | TransactionLink Graph UI | 1 ngày |
| C3 | G7 | Budget Reports + ExpenseTransaction Dashboard | 0.5 ngày |

---

### 5.7. Câu hỏi mở cần Stakeholder Quyết định

1. **G1 — Auto-assign ApprovalTree**: 
   - Khi `BudgetApprovalTree` không có bản ghi phù hợp (chưa cấu hình cho BudgetID + DepartmentID), hệ thống nên:
     - *Phương án A*: Báo lỗi không cho tạo Request.
     - *Phương án B*: Cho phép tạo nhưng để trống ApprovalTreeID (user tự chọn sau).
     - *Phương án C*: Fallback về cây duyệt mặc định (default tree) theo Department.

2. **G3 — EXPENSE_RECORD**: 
   - Ghi chi phí tại thời điểm nào?
     - *A*: Khi Payment chuyển sang `COMPLETED`.
     - *B*: Khi Advance hoặc Payment duyệt xong (cả hai đều ghi).

3. **G4 — Force Close**:
   - Ai có quyền Force Close? Admin / Người tạo / Cấp duyệt cao nhất?
   
4. **Thứ tự triển khai**: Đồng ý với phân nhóm A → B → C?

---

## 6. Kế hoạch Hành động

- Anh/chị vui lòng review Sơ đồ Vòng Hoạt Động (**Mục 5.2**) và Ma trận Gap (**Mục 5.3**).
- Phản hồi các Câu hỏi mở (**Mục 5.7**).
- Sử dụng `[APPROVE] mục 5.6` để đồng ý thứ tự triển khai và kích hoạt `[PLAN]` cho Version 3.0.0.

---

## 7. [TALK] Làm rõ Nghiệp vụ 3 Module Chứng từ: Request / Advance / Payment (15:16 02/07/2026)

**Người tham gia:** Stakeholder, BA, DBA

### 7.1. Nguyên tắc Tổng thể

> **3 module này là ĐỘC LẬP nhau** — mỗi module có workflow riêng, vòng đời riêng — nhưng **có liên kết dữ liệu** với nhau thông qua `RequestID`, `AdvanceID`, bảng trung gian `AdvancePayment`, và `TransactionLink` (DAG).

```
┌────────────────────────────────────────────────────────────────────┐
│                   3 MODULE ĐỘC LẬP + LIÊN KẾT                     │
│                                                                    │
│  ┌─────────┐         ┌─────────┐         ┌──────────────┐         │
│  │ REQUEST │ ─FK───→ │ ADVANCE │ ─FK───→ │   PAYMENT    │         │
│  │ (Mua    │         │ (Tạm    │   via   │ (Thanh toán) │         │
│  │  hàng)  │         │  ứng)   │ AdvPmt  │              │         │
│  └────┬────┘         └────┬────┘         └──────┬───────┘         │
│       │                   │                     │                 │
│       └───────┬───────────┴─────────────────────┘                 │
│               ▼                                                   │
│       TransactionLink (DAG quan hệ cha-con)                       │
│       TransactionNode (trạng thái Workflow tập trung)              │
└────────────────────────────────────────────────────────────────────┘
```

---

### 7.2. MODULE REQUEST — Đề nghị Mua hàng

#### Workflow kỳ vọng (4 bước)

| Bước | Người thực hiện | Hành động | Trạng thái chuyển |
|------|----------------|-----------|-------------------|
| 1 | **Người đề nghị** | Tạo đề nghị mua hàng (chọn BudgetPeriod, nhập chi tiết hàng hóa) | `DRAFT` |
| 2 | **Hệ thống** | Kiểm tra ngân sách (BUDGET_REMAINING_VALIDATOR + BUDGET_HOLD) | `DRAFT → PENDING` |
| 3 | **Cấp quản lý** | Phê duyệt theo cây phê duyệt (ORG/ANY/ALL/VOTE routing) | `PENDING → APPROVED` |
| 4 | **Bộ phận cung ứng** | Tiếp nhận, xử lý mua hàng | `APPROVED → RECEIVED` |

> **Stakeholder xác nhận:** Request workflow chỉ đến bước 4 (RECEIVED) là **kết thúc**.

#### Đối chiếu Source Code hiện tại

| Yếu tố | Kỳ vọng | Source Code | Gap? |
|---------|---------|-------------|------|
| Tạo Request | Chọn BudgetPeriod + chi tiết | `RequestService.create()` ✅ | Không |
| Kiểm tra ngân sách | Validator khi Submit | `BUDGET_REMAINING_VALIDATOR` ✅, `BudgetDepartment` ACL ✅ (trong create) | Không |
| Hold ngân sách | Post-Function khi Submit | `BUDGET_HOLD` executor ✅ | Không |
| Phê duyệt | ApprovalRouter + Cây duyệt | `ApprovalRouterService.findNextApprover()` ✅ | Không |
| Bộ phận cung ứng tiếp nhận | Transition riêng (APPROVED → RECEIVED) | ⚠️ **Cần cấu hình Transition** trong Workflow Designer | Cần cấu hình |
| Tracking TotalAmountPaid/Remaining | Trừ dần khi Payment liên kết | Entity có `TotalAmountPaid`, `TotalAmountRemaining` ✅ | Cần logic cập nhật |

> **Kết luận:** Module Request cơ bản **đã đầy đủ**. Chỉ cần cấu hình thêm Workflow Transition cho bước "Bộ phận cung ứng tiếp nhận".

---

### 7.3. MODULE ADVANCE — Đề nghị Tạm ứng Chi phí

#### Workflow kỳ vọng (5 bước)

| Bước | Người thực hiện | Hành động | Trạng thái chuyển |
|------|----------------|-----------|-------------------|
| 1 | **Người đề nghị** | Tạo đề nghị tạm ứng chi phí | `DRAFT` |
| 2 | **Hệ thống** | Kiểm tra ngân sách | `DRAFT → PENDING` |
| 3 | **Cấp quản lý** | Phê duyệt theo cây duyệt | `PENDING → APPROVED` |
| 4 | **Kế toán** | Kiểm tra thông tin đề nghị được duyệt → **Giải ngân** | `APPROVED → DISBURSED` |
| 5 | **Kế toán** | Theo dõi tạm ứng còn treo → chờ hoàn ứng | `DISBURSED` (ongoing, xem `RemainingClearingAmount`) |

#### Đối chiếu Source Code hiện tại

| Yếu tố | Kỳ vọng | Source Code | Gap? |
|---------|---------|-------------|------|
| Tạo Advance | Liên kết RequestID (tùy chọn) | `AdvanceService.create()` ✅ có `RequestID` | Không |
| Kiểm tra ngân sách | BUDGET_HOLD | ⚠️ **Cần cấu hình** post-function trên Transition | Cấu hình |
| Phê duyệt | Cây duyệt | ✅ `WorkflowEngine` sẵn sàng | Cấu hình |
| Kế toán giải ngân | Bước riêng **SAU** cấp quản lý duyệt | 🔴 **CHƯA CÓ** trạng thái `DISBURSED` và bước kế toán | Cần tạo |
| Theo dõi treo | `RemainingClearingAmount > 0` | ✅ Entity `Advance` đã có `RemainingClearingAmount` | Không |
| API lọc treo | Lọc tạm ứng chưa hoàn ứng hết | ✅ `findAll` có `query.uncleared` filter | Không |

#### Phát hiện GAP mới: Vai trò Kế toán trong Advance

> Source code hiện tại: `Advance` workflow chỉ có 3 trạng thái cơ bản (DRAFT → PENDING → APPROVED). **Thiếu bước Kế toán giải ngân** (`APPROVED → DISBURSED`) và chưa phân biệt vai trò "Kế toán kiểm tra" vs "Cấp quản lý phê duyệt".

**Đề xuất:** Cấu hình Workflow cho Advance với 2 routing mode:
- `APPROVAL_TREE` cho bước Quản lý phê duyệt (bước 3).
- `ACCOUNTING_DISPATCH` cho bước Kế toán giải ngân (bước 4) — gán kế toán viên dựa trên `AccountingCategoryApprover`.

---

### 7.4. MODULE PAYMENT — Thanh toán Chi phí

Payment là module **phức tạp nhất**, có **3 loại nghiệp vụ con** (A, B, C) chia sẻ chung workflow 7 bước nhưng khác nhau về dữ liệu đầu vào và logic xử lý ngân sách.

#### Workflow chung (7 bước)

| Bước | Người thực hiện | Hành động | Trạng thái chuyển |
|------|----------------|-----------|-------------------|
| 1 | **Người đề nghị** | Tạo đề nghị thanh toán | `DRAFT` |
| 2 | **Hệ thống** | Kiểm tra ngân sách | `DRAFT → SUBMITTED` |
| 3 | **KT Thanh toán** | Kiểm tra bộ hồ sơ chứng từ scan (Attachment) | `SUBMITTED → VERIFIED` |
| 4 | **Cấp quản lý** | Phê duyệt theo cây duyệt | `VERIFIED → APPROVED` |
| 5 | **KT Thanh toán** | Nhận chứng từ gốc + Hạch toán | `APPROVED → ACCOUNTED` |
| 6 | **KT Trưởng / KT Quản lý CP** | Duyệt thanh toán cuối cùng | `ACCOUNTED → FINAL_APPROVED` |
| 7 | **KT Thanh toán** | Làm thủ tục thanh toán → **Hoàn thành** | `FINAL_APPROVED → COMPLETED` |

#### Đối chiếu Source Code hiện tại

| Yếu tố | Kỳ vọng | Source Code | Gap? |
|---------|---------|-------------|------|
| Tạo Payment | 3 loại (A/B/C) + Attachments | `PaymentService.create()` có `AdvanceClearingTransaction` flag ✅ | Thiếu `PaymentCategory` |
| Chứng từ scan | KT kiểm tra file đính kèm | `Attachment` entity có (`ReferenceModel`, `ReferenceID`) ✅ | Cần UI upload |
| Dual Amount | Nhân viên kê khai vs KT kiểm tra | `PaymentDetail` có `EmployeeAmount`, `AccountantAmount` ✅ | Không |
| Clearance (cấn trừ) | Chọn Advance cần hoàn ứng | `PaymentService.create()` có `ClearingAdvances` + `AdvancePayment` ✅ | Không |
| **7 bước Workflow** | 7 trạng thái tuần tự | 🔴 **Hiện chỉ có 3 bước** (DRAFT/PENDING/APPROVED) | **Cần bổ sung** |
| Kế toán thanh toán | `ACCOUNTING_DISPATCH` routing | 🔴 `dispatchToAccountant()` là stub | **Cần triển khai** |
| KT Trưởng duyệt cuối | Bước phê duyệt thứ 2 (khác cấp QL) | 🔴 **Chưa có** | **Cần thiết kế** |

---

### 7.5. Phân tích Chi tiết 3 Loại Payment

#### A. Thanh toán chi phí bình thường

```
Người đề nghị → Tạo Payment (không liên kết Request/Advance)
    → Submit → Kiểm tra ngân sách (BUDGET_HOLD)
    → KT Thanh toán: Kiểm tra chứng từ scan
    → Cấp QL: Phê duyệt
    → KT Thanh toán: Hạch toán (BUDGET_COMMIT)
    → KT Trưởng: Duyệt cuối
    → KT Thanh toán: Thủ tục TT → COMPLETED
```

**Source code đã đáp ứng cơ bản.** Chỉ cần bổ sung các Workflow Transition.

---

#### B. Thanh toán Tạm ứng (Payment ↔ Advance)

```
Người đề nghị → Tạo Payment + Chọn danh sách Advance cần hoàn ứng
    → Hệ thống: Tính toán chênh lệch (PaymentAmount vs SUM(AdvanceClearingAmount))
    → Cùng 7 bước workflow như loại A
    → Khi COMPLETED: Cập nhật Advance.RemainingClearingAmount
```

**Phân tích bài toán hoàn ứng — 3 kịch bản:**

| Kịch bản | Giải thích | Xử lý ngân sách |
|----------|-----------|-----------------|
| **TT = TU** | Thanh toán bằng đúng số tiền tạm ứng | `RemainingClearingAmount = 0`. Đóng tạm ứng. |
| **TT > TU** | Thanh toán nhiều hơn tạm ứng (phát sinh thêm CP) | `RemainingClearingAmount = 0`. Phần chênh lệch = `PaymentAmount - AdvanceAmount` → **BUDGET_HOLD thêm** phần chênh lệch. |
| **TT < TU** | Thanh toán ít hơn tạm ứng (nhân viên dư tiền) | `RemainingClearingAmount = AdvanceAmount - PaymentAmount`. Nhân viên phải **hoàn trả** phần dư. |

**Kịch bản TT < TU — Hoàn trả tiền dư vào lương:**

> **Câu hỏi từ Stakeholder:** Làm thế nào biết phiếu tạm ứng nào đã áp vào lương?

**Đề xuất DBA — Bổ sung Entity `SalaryDeduction` (Khấu trừ lương):**

```
┌─────────────────────────────────────────────────────┐
│ SalaryDeduction (NEW)                                │
├─────────────────────────────────────────────────────┤
│ id           : uuid (PK)                             │
│ AdvanceID    : uuid (FK → Advance)                   │
│ PaymentID    : uuid (FK → Payment, nullable)         │
│ EmployeeID   : uuid (FK → Employee)                  │
│ Amount       : decimal(18,2) -- Số tiền khấu trừ     │
│ SalaryMonth  : varchar(7)    -- Tháng lương (VD: "2026-08") │
│ Status       : varchar(20)   -- PENDING / DEDUCTED / CANCELLED │
│ Note         : text                                  │
│ CreatedBy    : uuid                                  │
│ CreatedAt    : datetime                              │
│ UpdatedAt    : datetime                              │
└─────────────────────────────────────────────────────┘
```

**Luồng hoạt động Khấu trừ lương:**

```
① Kế toán TT hoàn tất Payment (TT < TU)
    → Hệ thống tính: DưAmount = Advance.RemainingClearingAmount
    → Tạo bản ghi SalaryDeduction (Status = PENDING, SalaryMonth = tháng kế tiếp)
    
② Cuối tháng, Kế toán lương:
    → Query SalaryDeduction WHERE Status = 'PENDING' AND SalaryMonth = current_month
    → Export danh sách để trừ lương
    → Sau khi trừ lương xong → Update Status = 'DEDUCTED'
    → Advance.RemainingClearingAmount = 0 (đóng hẳn)
    
③ Trường hợp đặc biệt:
    → Nhân viên nộp tiền mặt hoàn trả → Kế toán tạo Payment hoàn trả riêng
       → SalaryDeduction.Status = CANCELLED (không trừ lương nữa)
```

**Quản lý RemainingClearingAmount (Câu trả lời cho Stakeholder):**

> ✅ **Cách anh đang làm là ĐÚNG.** Source code hiện tại đã có sẵn logic này:
> - `Advance` entity có `RemainingClearingAmount` — trừ dần khi thanh toán.
> - `AdvancePayment` entity ghi log từng lần cấn trừ (`ClearingAmount`, `CurrentRemainingAmount`, `NewRemainingAmount`).
> - `PaymentService.create()` đã có `ClearingAdvances` loop trừ dần `RemainingClearingAmount` với pessimistic lock.
> 
> Bổ sung: Thêm `SalaryDeduction` entity cho trường hợp TT < TU để theo dõi khoản áp vào lương.

---

#### C. Thanh toán Đề nghị Mua hàng (Payment ↔ Request)

##### C.a. Thanh toán 1 lần

```
Người đề nghị → Tạo Payment + Chọn Request liên kết
    → Cùng 7 bước workflow
    → Khi COMPLETED:
        Nếu PaymentAmount > Request.TotalAmount → BUDGET_HOLD thêm phần chênh lệch
        Nếu PaymentAmount < Request.TotalAmount → BUDGET_CANCEL phần dư (trả lại ngân sách)
    → Update Request.TotalAmountPaid += PaymentAmount
    → Update Request.TotalAmountRemaining = Request.TotalAmount - TotalAmountPaid
```

**Source code hiện tại:** Entity `Request` đã có `TotalAmountPaid` và `TotalAmountRemaining` ✅. **Chỉ cần triển khai logic cập nhật** khi Payment COMPLETED (qua Post-Function hoặc trong PaymentService).

##### C.b. Thanh toán nhiều lần theo Hợp đồng (⭐ PHỨC TẠP)

> **Mô hình Jira hiện tại của Stakeholder:**
> - Issue gốc (Type: "Thanh toán có hợp đồng") = Header quản lý dòng tiền tổng.
> - Issue Sub-task (Type: "Thanh toán") = Từng lần thanh toán cụ thể.

**Đề xuất DBA — Mô hình `ContractPayment` (Thanh toán theo Hợp đồng):**

```
┌──────────────────────────────────────────────────────────────────┐
│ ContractPayment (NEW) — Header quản lý dòng tiền hợp đồng       │
├──────────────────────────────────────────────────────────────────┤
│ id                : uuid (PK)                                    │
│ TransactionNodeID : uuid (FK → Transaction)                      │
│ RequestID         : uuid (FK → Request)                          │
│ ContractCode      : varchar(100) -- Mã hợp đồng                 │
│ ContractName      : varchar(500) -- Tên hợp đồng                │
│ TotalContractAmount : decimal(18,2) -- Tổng giá trị HĐ          │
│ TotalPaidAmount     : decimal(18,2) -- Đã thanh toán             │
│ RemainingAmount     : decimal(18,2) -- Còn lại                   │
│ PaymentCount        : int          -- Số lần đã TT               │
│ Status            : varchar(20)    -- OPEN / CLOSED / FORCE_CLOSED│
│ Note              : text                                         │
│ CreatedBy         : uuid                                         │
│ CreatedAt         : datetime                                     │
│ UpdatedAt         : datetime                                     │
└──────────────────────────────────────────────────────────────────┘

Quan hệ:
  Payment.ContractPaymentID : uuid (FK → ContractPayment, nullable)
  → Mỗi Payment (lần TT) liên kết về 1 ContractPayment (Header)
```

**Luồng hoạt động:**

```
① Tạo ContractPayment (Header)
    → Liên kết với Request (đề nghị mua hàng gốc)
    → Nhập TotalContractAmount (VD: 100tr)
    → Status = OPEN
    → TransactionNode riêng (để tracking tổng thể)

② Tạo Payment lần 1 (Sub-task)
    → ContractPaymentID = header.id
    → PaymentAmount = 30tr
    → Chạy workflow 7 bước
    → Khi COMPLETED:
        header.TotalPaidAmount += 30tr  → 30tr
        header.RemainingAmount = 100tr - 30tr → 70tr
        header.PaymentCount += 1

③ Tạo Payment lần 2 (Sub-task)
    → ContractPaymentID = header.id
    → PaymentAmount = 30tr
    → Chạy workflow 7 bước
    → Khi COMPLETED:
        header.TotalPaidAmount += 30tr  → 60tr
        header.RemainingAmount = 100tr - 60tr → 40tr
        header.PaymentCount += 1

④ Đóng ContractPayment
    → Khi TotalPaidAmount == TotalContractAmount → Auto CLOSED
    → Hoặc: KT Thanh toán Force Close (nếu không TT hết)
        → BUDGET_CANCEL phần dư (RemainingAmount) trả lại ngân sách
        → Status = FORCE_CLOSED
```

**Ví dụ minh họa từ Stakeholder:**
```
ContractPayment: Tổng = 100tr
├── Payment #1: 30tr → COMPLETED → TotalPaid=30, Remaining=70
├── Payment #2: 30tr → COMPLETED → TotalPaid=60, Remaining=40
├── Payment #3: 40tr → COMPLETED → TotalPaid=100, Remaining=0 → AUTO CLOSED
│
│ HOẶC (trường hợp thay đổi):
├── Payment #3: 20tr → COMPLETED → TotalPaid=80, Remaining=20
└── KT Force Close → BUDGET_CANCEL 20tr → Status=FORCE_CLOSED
```

---

### 7.6. So sánh Tổng hợp: Source Code Hiện tại vs. Yêu cầu Nghiệp vụ Thực tế

| Module | Workflow hiện tại | Workflow cần có | Thiếu gì? |
|--------|-------------------|-----------------|-----------|
| **Request** | DRAFT → PENDING → APPROVED | DRAFT → PENDING → APPROVED → **RECEIVED** | +1 trạng thái (RECEIVED) |
| **Advance** | DRAFT → PENDING → APPROVED | DRAFT → PENDING → APPROVED → **DISBURSED** | +1 trạng thái + KT giải ngân |
| **Payment** | DRAFT → PENDING → APPROVED | DRAFT → SUBMITTED → **VERIFIED** → APPROVED → **ACCOUNTED** → **FINAL_APPROVED** → **COMPLETED** | +4 trạng thái + 2 vai trò KT |

| Tính năng | Source Code | Cần thêm |
|-----------|------------|----------|
| Clearance (cấn trừ tạm ứng) | ✅ `AdvancePayment` + `RemainingClearingAmount` | Không |
| Khấu trừ lương (TT < TU) | ❌ Chưa có | `SalaryDeduction` entity (NEW) |
| Thanh toán 1 lần Request | ✅ Partial (entity sẵn sàng) | Logic cập nhật `TotalAmountPaid` |
| Thanh toán nhiều lần HĐ | ❌ Chưa có | `ContractPayment` entity (NEW) |
| Upload chứng từ scan | ✅ `Attachment` entity có | UI upload + validator kiểm tra |
| KT Thanh toán routing | 🟡 `dispatchToAccountant()` stub | Triển khai logic |
| KT Trưởng duyệt cuối | ❌ Chưa có | Cây duyệt riêng hoặc routing mode mới |

---

### 7.7. Đề xuất Kiến trúc Thay đổi (BA & DBA)

#### Entity mới cần tạo:

| # | Entity | Mục đích |
|---|--------|---------|
| 1 | `SalaryDeduction` | Quản lý khấu trừ lương cho tạm ứng dư |
| 2 | `ContractPayment` | Header quản lý thanh toán nhiều lần theo HĐ |

#### Cột mới cần thêm vào Entity hiện tại:

| Entity | Cột mới | Mục đích |
|--------|---------|---------|
| `Payment` | `ContractPaymentID` (uuid, nullable, FK) | Liên kết Payment con về ContractPayment header |
| `Payment` | `PaymentCategory` (varchar, nullable) | Phân loại: `NORMAL` / `ADVANCE_CLEARING` / `REQUEST_PAYMENT` / `CONTRACT_PAYMENT` |

#### Workflow Transitions cần cấu hình:

| Module | Transitions cần thêm |
|--------|---------------------|
| Request | `APPROVED → RECEIVED` (routing: supply dept) |
| Advance | `APPROVED → DISBURSED` (routing: ACCOUNTING_DISPATCH) |
| Payment | `DRAFT → SUBMITTED`, `SUBMITTED → VERIFIED` (KT TT), `VERIFIED → APPROVED` (QL), `APPROVED → ACCOUNTED` (KT TT), `ACCOUNTED → FINAL_APPROVED` (KT Trưởng), `FINAL_APPROVED → COMPLETED` (KT TT) |

---

### 7.8. Câu hỏi mở cần Stakeholder Quyết định

1. **Khấu trừ lương:**
   - Đồng ý tạo entity `SalaryDeduction` để tracking?
   - Tháng lương mặc định là tháng kế tiếp hay cho KT chọn?

2. **ContractPayment:**
   - Ai có quyền tạo ContractPayment header? Người đề nghị hay KT?
   - Force Close ContractPayment: Chỉ KT Trưởng hay Admin cũng được?

3. **Workflow Payment 7 bước:**
   - Bước 3 (KT Thanh toán kiểm tra chứng từ) và Bước 5 (KT Thanh toán hạch toán) có cùng 1 người hay khác người?
   - Bước 6 (KT Trưởng duyệt cuối): Dùng cùng cây phê duyệt (ApprovalTree) hay routing riêng?

4. **Advance → Payment liên kết:**
   - Một Payment có thể hoàn ứng **nhiều Advance** cùng lúc? (Source code hiện tại ĐÃ HỖ TRỢ — `ClearingAdvances` là mảng)
   - Khi Payment bị Reject ở giữa workflow, có cần rollback `RemainingClearingAmount` của Advance không?

5. **Thứ tự triển khai (đề xuất):**
   - Ưu tiên cấu hình Workflow 7 bước Payment trước (vì phức tạp nhất)?
   - Hay bắt đầu từ Request (đơn giản nhất) rồi mở rộng dần?

---

*Anh vui lòng phản hồi các câu hỏi mở trên. Sau khi thống nhất, BA và DBA sẽ lên kế hoạch chi tiết (`[PLAN]`) và bắt đầu triển khai.*
