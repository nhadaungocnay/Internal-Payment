# MASTER REQUIREMENT — INTERNAL PAYMENT SYSTEM (NEW VERSION)
### Tổng hợp Yêu cầu Chức năng & Phi chức năng cho toàn bộ hệ thống
*Author: Business Analyst*
*Ngày: 2026-06-22*
*Nguồn: Tổng hợp từ 7 Module Requirement Documents*

---

## MỤC LỤC

1. [Tổng quan Hệ thống](#1-tổng-quan-hệ-thống)
2. [Tổng hợp Yêu cầu theo Module](#2-tổng-hợp-yêu-cầu-theo-module)
3. [Yêu cầu Cross-Module (Xuyên hệ thống)](#3-yêu-cầu-cross-module)
4. [Quy tắc Kiến trúc Bắt buộc](#4-quy-tắc-kiến-trúc-bắt-buộc)
5. [Ma trận Yêu cầu Phi chức năng](#5-ma-trận-yêu-cầu-phi-chức-năng)
6. [Danh sách Tham chiếu](#6-danh-sách-tham-chiếu)

---

## 1. TỔNG QUAN HỆ THỐNG

**Internal Payment System** (Hệ thống Thanh toán Nội bộ) quản lý toàn bộ vòng đời dòng tiền nội bộ doanh nghiệp: từ lúc nhân viên đề nghị chi tiêu → Sếp phê duyệt → Giữ chỗ ngân sách → Thanh toán → Ghi sổ chi phí → Báo cáo P&L.

**7 Module:**

| # | Module | Vai trò | File Requirement |
|---|---|---|---|
| 0 | **Core System** | Nền tảng hạ tầng (Auth, Menu, File, Notification, Config, Jobs) | `Core/Core_Requirement.md` |
| 1 | **Master Data** | Danh mục nền tảng (Org, Expense 3 cấp, Product 3 cấp, Approval Tree) | `MasterData/MasterData_Requirement.md` |
| 2 | **Budget** | Quản lý ngân sách 3 rổ tiền + Sổ cái + Điều chuyển/Điều chỉnh | `Budget/Budget_Requirement.md` |
| 3 | **Transaction** | Node trừu tượng trung tâm + SEQ + Search + DAG Graph | `Transaction/Transaction_Requirement.md` |
| 4 | **Workflow** | State Machine + Approval Router + Script Sandbox (Jira-style) | `Workflow/Workflow_Requirement.md` |
| 5 | **Request** | Tờ trình đề nghị chi tiêu + Template + Smart Product Select | `Request/Request_Requirement.md` |
| 6 | **Advance & Payment** | Tạm ứng + Thanh toán + Hoàn ứng (Clearance Algorithm) | `Advance_Payment/Advance_Payment_Requirement.md` |

---

## 2. TỔNG HỢP YÊU CẦU THEO MODULE

### 2.1. Core System (9 yêu cầu: FR-CORE-01 → FR-CORE-09)

| ID | Yêu cầu | Mức ưu tiên |
|---|---|---|
| FR-CORE-01 | JWT Authentication (Login, Refresh Token) | P0 |
| FR-CORE-02 | RBAC Authorization (Role → ModelAccess → C/R/U/D) | P0 |
| FR-CORE-03 | User Management (CRUD + Sync Employee) | P0 |
| FR-CORE-04 | Dynamic Menu (AppMenu Tree, Role-based filter) | P1 |
| FR-CORE-05 | File Storage (Upload, Download, Orphan Cleanup) | P1 |
| FR-CORE-06 | Notification (WebSocket + In-app) | P1 |
| FR-CORE-07 | Audit Log (Dùng AuditLogService, truyền dữ liệu để tự động diff và lưu lịch sử dưới dạng JSONB) | P2 |
| FR-CORE-08 | System Config (Key-Value, Admin UI) | P1 |
| FR-CORE-09 | Background Jobs (Cron, Scheduler) | P2 |

### 2.2. Master Data (9 yêu cầu: FR-MD-01 → FR-MD-09)

| ID | Yêu cầu | Mức ưu tiên |
|---|---|---|
| FR-MD-01 | Department CRUD (Tree, Soft Delete) | P1 |
| FR-MD-02 | Employee CRUD (1:1 User, Active sync, **PositionID** FK → ApprovalPosition) | P1 |
| FR-MD-03 | ApprovalPosition (DefaultPriority, DefaultLimit) | P1 |
| FR-MD-04 | ApprovalTree v2.0.0: Hybrid (JSON `Nodes` + Relational `ApprovalDetail`), 4 ApprovalType (`ORG`/`ANY`/`ALL`/`VOTE`), `IsTemplate`, `Version` auto-increment | P0 |
| FR-MD-05 | ApprovalDelegation (`FromEmployeeID`→`ToEmployeeID`, Date range) | P1 |
| FR-MD-06 | Expense Tree 3 cấp (Category → SubCategory → Expense) | P1 |
| FR-MD-07 | Cascade Select Component | P1 |
| FR-MD-08 | Product Tree 3 cấp (+ DefaultExpenseID auto-mapping) | P1 |
| FR-MD-09 | Unit & ProductUnit (Quy đổi đơn vị) | P2 |

### 2.3. Budget (12 yêu cầu: FR-BDG-01 → FR-BDG-12)

| ID | Yêu cầu | Mức ưu tiên |
|---|---|---|
| FR-BDG-01 | Budget CRUD + DefaultOverBudgetPolicy | P1 |
| FR-BDG-02 | Period CRUD | P1 |
| FR-BDG-03 | BudgetPeriod 4 rổ tiền (Allocated/Adjustment/Encumbered/Expended) | P0 |
| FR-BDG-04 | BudgetTransaction Sổ cái (Append-Only, HOLD/COMMITTED/CANCELLED) | P0 |
| FR-BDG-05 | 4 Hàm Core: holdFund / commitFund / cancelFund / adjustFund (Pessimistic Lock) | P0 |
| FR-BDG-06 | OverBudget Policy (HARD_BLOCK / REQUIRE_MANAGER / ALLOW_ALL) | P0 |
| FR-BDG-07 | BudgetOwner (Hybrid SCD, Snapshot) | P1 |
| FR-BDG-08 | BudgetApprovalTree (ACL Shared Service) | P1 |
| FR-BDG-09 | BudgetTransfer (Điều chuyển, 2 bút toán đối ứng, tác động AdjustmentAmount) | P2 |
| FR-BDG-10 | BudgetChange (Điều chỉnh Kế hoạch, tác động AdjustmentAmount) | P2 |
| FR-BDG-10.5 | Expense Adjustment (Điều chỉnh Thực chi: Khấu hao, Refund, tác động ExpendedAmount) | P1 |
| FR-BDG-11 | ExpenseTransaction (Sổ cái Chi phí OLAP, Reversal Entry) | P1 |
| FR-BDG-12 | Reconciliation Job (Đối soát tự động) | P2 |

### 2.4. Transaction (8 yêu cầu: FR-TXN-01 → FR-TXN-08)

| ID | Yêu cầu | Mức ưu tiên |
|---|---|---|
| FR-TXN-01 | TransactionTypeCategory (Điều phối Frontend) | P0 |
| FR-TXN-02 | TransactionType (SEQ config, WorkflowID) | P0 |
| FR-TXN-03 | Transaction Node (Thin, Centralized State) | P0 |
| FR-TXN-04 | SEQ Generator (Pessimistic Lock, Race-safe) | P0 |
| FR-TXN-05 | Centralized Status Management (updateStatus) | P0 |
| FR-TXN-06 | TransactionLink DAG (Denormalized edges, N:N) | P0 |
| FR-TXN-07 | Unified Search Engine (Full-Text, GlobalSearchBar) | P1 |
| FR-TXN-08 | Index Strategy (3 Composite + Full-Text) | P0 |

### 2.5. Workflow (14 yêu cầu: FR-WF-01 → FR-WF-14)

| ID | Yêu cầu | Mức ưu tiên |
|---|---|---|
| FR-WF-01 | Status CRUD + Seed Data | P0 |
| FR-WF-02 | Workflow CRUD + ReactFlow Designer | P0 |
| FR-WF-03 | WorkflowStatus (PropertiesJSON: editable, routing.mode) | P0 |
| FR-WF-04 | WorkflowStatusTransition (Conditions/Validators/Post-Functions) | P0 |
| FR-WF-05 | Nested AND/OR Logic Tree (Conditions) | P0 |
| FR-WF-06 | Validators (Script Sandbox, errorMessage) | P0 |
| FR-WF-07 | Post-Functions (Ordered, Atomic) | P0 |
| FR-WF-08 | WorkflowScriptRegistry (CRUD + Test API) | P0 |
| FR-WF-09 | Sandbox Execution (isolated-vm, 8MB RAM, 5s timeout) | P0 |
| FR-WF-10 | WorkflowPropertyDictionary (Autocomplete, Validation) | P1 |
| FR-WF-11 | Approval Router (Priority, Limit, Delegation check) | P0 |
| FR-WF-12 | Approval Inbox (Kanban Board) | P1 |
| FR-WF-13 | WorkflowHistory (Immutable, ApprovalTimeline) | P1 |
| FR-WF-14 | ScreenCode → Modal Mapping (Static, Type-safe) | P1 |

### 2.6. Request (8 yêu cầu: FR-REQ-01 → FR-REQ-08)

| ID | Yêu cầu | Mức ưu tiên |
|---|---|---|
| FR-REQ-01 | Tạo Tờ trình (TransactionTypeSelector → Atomic create) | P0 |
| FR-REQ-02 | RequestDetail (Master-Detail, Price × Quantity) | P0 |
| FR-REQ-03 | Submit (Hold Budget → Transition → Route Approver) | P0 |
| FR-REQ-04 | Force Close (Refund Budget dư) | P1 |
| FR-REQ-05 | Request Template | P2 |
| FR-REQ-06 | Smart Product Select (Auto-fill Expense/Unit) | P1 |
| FR-REQ-07 | Budget Realtime Bar | P1 |
| FR-REQ-08 | Approval Timeline (Shopee-style tracking) | P1 |

### 2.7. Advance & Payment (12 yêu cầu: FR-ADV-01 → FR-ADV-04, FR-PAY-01 → FR-PAY-07, BR)

| ID | Yêu cầu | Mức ưu tiên |
|---|---|---|
| FR-ADV-01 | Tạo phiếu Tạm ứng + TransactionLink | P0 |
| FR-ADV-02 | Submit → Hold Budget (KHÔNG ghi ExpenseTransaction) | P0 |
| FR-ADV-03 | Danh sách nợ + DebtWarning + Chặn tạo mới | P1 |
| FR-ADV-04 | Partial Clearing (AdvancePayment records) | P1 |
| FR-PAY-01 | Direct Payment (Thanh toán thẳng) | P0 |
| FR-PAY-02 | Advance Clearance Payment (Hoàn ứng, Split View) | P0 |
| FR-PAY-03 | PaymentDetail (EmployeeAmount vs AccountantAmount) | P0 |
| FR-PAY-04 | Accountant Audit (KT chốt số) | P0 |
| FR-PAY-05 | Clearance Algorithm (3 kịch bản: =, <, >) | P0 |
| FR-PAY-06 | Chống Double Payment | P0 |
| FR-PAY-07 | Accounting Dispatcher (Chia bài KT) | P2 |

---

## 3. YÊU CẦU CROSS-MODULE (XUYÊN HỆ THỐNG)

### CR-01: Atomic Document Creation
Khi tạo bất kỳ chứng từ nào (Request, Advance, Payment, BudgetTransfer), Backend PHẢI bọc trong 1 DB Transaction:
1. Tạo Transaction Node (SEQ).
2. Tạo Document (Request/Payment/Advance).
3. Link Node ↔ Document (ReferenceID).
4. Tạo TransactionLink (Source → Destination) nếu có.

Fail ở bất kỳ bước nào → ROLLBACK toàn bộ. KHÔNG tạo Orphan Node.

### CR-02: Submit Flow (Mẫu chung cho mọi chứng từ)
1. Validate dữ liệu.
2. Tính lại TotalAmount (SUM từ Detail).
3. Hold Budget (nếu áp dụng).
4. Execute Workflow Transition (Conditions → Validators → Update Status → Post-Functions).
5. Route to Approver.
6. Log to WorkflowHistory.

### CR-03: Centralized State
- Mọi truy vấn Status/Workflow của chứng từ đều qua bảng Transaction.
- Bảng chứng từ gốc (Request, Payment, Advance) KHÔNG CÒN cột Status/Workflow.
- JOIN: `Request JOIN Transaction ON Request.TransactionID = Transaction.PrimaryKey`.

### CR-04: Denormalization Strategy
- Master Data (Department, Employee, Product, Expense names) được copy vào chứng từ tại thời điểm tạo.
- Khi Master Data thay đổi tên → Chứng từ cũ giữ nguyên tên cũ (SCD Type 1).
- KHÔNG chạy batch update ngược lại.

### CR-05: Soft Delete toàn hệ thống
- TUYỆT ĐỐI không DELETE cứng bất kỳ bản ghi tài chính nào.
- Sổ cái (BudgetTransaction, ExpenseTransaction): Sửa sai bằng Reversal Entry (Số tiền Âm).
- Master Data: Đánh dấu `Active = false`. Kiểm tra FK trước khi disable.

---

## 4. QUY TẮC KIẾN TRÚC BẮT BUỘC

| # | Quy tắc | Giải thích |
|---|---|---|
| 1 | **Static Frontend Components** | TUYỆT ĐỐI KHÔNG dùng Dynamic Views. UI code cứng bằng React Component. |
| 2 | **Thin Node + Rich Document** | Bảng Transaction KHÔNG chứa Amount. Mọi nghiệp vụ ở chứng từ gốc. |
| 3 | **OLTP/OLAP Separation** | BudgetTransaction (Vận hành) ≠ ExpenseTransaction (Báo cáo). |
| 4 | **Workflow-Driven** | Mọi hành vi tác động đến tiền đều là Post-Function, không hardcode. |
| 5 | **Append-Only Ledger** | Sổ cái KHÔNG UPDATE/DELETE. Chỉ INSERT mới + Reversal. |
| 6 | **Pessimistic Locking** | Lock BudgetPeriod + TransactionType khi thao tác tài chính. |
| 7 | **TypeORM Migrations** | Quản lý Schema bằng Migration files, không sửa DB tay. |
| 8 | **Sandbox Isolation** | Script chạy trong isolated-vm (8MB RAM, 5s timeout). |

---

## 5. MA TRẬN YÊU CẦU PHI CHỨC NĂNG

| ID | Yêu cầu | Module | Giá trị |
|---|---|---|---|
| NFR-01 | API Login response | Core | < 500ms |
| NFR-02 | File upload đồng thời | Core | >= 10 files |
| NFR-03 | WebSocket delay | Core | < 1 giây |
| NFR-04 | Cascade Select response | MasterData | < 200ms |
| NFR-05 | holdFund() response | Budget | < 500ms (10 concurrent) |
| NFR-06 | BudgetTransaction partitioning | Budget | > 1M rows |
| NFR-07 | SEQ Generation | Transaction | > 50 concurrent safe |
| NFR-08 | Unified Search response | Transaction | < 300ms (1M records) |
| NFR-09 | executeTransition() response | Workflow | < 2 giây |
| NFR-10 | Approval Inbox query | Workflow | < 500ms (10K items) |
| NFR-11 | Submit flow (end-to-end) | Request | < 2 giây |
| NFR-12 | Clearance Algorithm | Advance_Payment | < 2 giây |
| NFR-13 | Reconciliation Job | Budget | < 5 phút (100K txns) |

---

## 6. DANH SÁCH THAM CHIẾU

| File | Module | Nội dung |
|---|---|---|
| `Core/Core_Requirement.md` | Core | 9 FR + 4 NFR |
| `MasterData/MasterData_Requirement.md` | MasterData | 9 FR + 4 BR + 3 NFR |
| `Budget/Budget_Requirement.md` | Budget | 12 FR + 3 NFR |
| `Transaction/Transaction_Requirement.md` | Transaction | 8 FR + 4 NFR |
| `Workflow/Workflow_Requirement.md` | Workflow | 14 FR + 3 BR + 3 NFR |
| `Request/Request_Requirement.md` | Request | 8 FR + 4 BR + 3 NFR |
| `Advance_Payment/Advance_Payment_Requirement.md` | Advance & Payment | 11 FR + 5 BR + 4 NFR |
| `Master_Architect.md` | Toàn hệ thống | Thiết kế kỹ thuật DB/BE/FE/UML |
| `Master_System.md` | Toàn hệ thống | Tổng quan kiến trúc + Kế hoạch 6 Phase |
| `InternalPaymentSystem_PlanDetail.md` | Toàn hệ thống | Kế hoạch triển khai chi tiết 7 Phase |

---

> **Tổng cộng: 71 Functional Requirements + 20 Business Rules + 13 Non-Functional Requirements**
> 
> Sếp vui lòng review và đánh giá lại xem cần điều chỉnh hoặc bổ sung gì trước khi chúng ta khởi động Phase 0.
