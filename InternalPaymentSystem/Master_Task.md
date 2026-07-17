# MASTER TASK PLAN - INTERNAL PAYMENT SYSTEM (NEW VERSION)

Tài liệu này chi tiết hóa 71 Functional Requirements (FR), 20 Business Rules (BR) và 13 Non-Functional Requirements (NFR) thành các công việc cụ thể (Task) cho toàn bộ hệ thống.

---

## Phase 0: Core System Foundation
**Mục tiêu:** Xây dựng nền tảng hệ thống, Auth, RBAC, File, Notification.

- [x] `[DBA]` Khởi tạo Database Schema cho Core System (User, Role, ModelAccess, AppMenu, SystemConfig).
- [x] `[BE]` Setup NestJS Base (TypeORM, Swagger, Winston Logger).
- [x] `[BE]` FR-CORE-01: Tích hợp JWT Authentication (Login, Refresh Token).
- [x] `[BE]` FR-CORE-02: Xây dựng RBAC Authorization (RolesGuard, Permission Interceptor).
- [x] `[BE]` FR-CORE-05: Tích hợp MinIO/S3 cho File Storage (Upload/Download API).
- [x] `[BE]` FR-CORE-06: Tích hợp WebSocket Gateway cho Notification.
- [x] `[BE]` FR-CORE-07: Xây dựng AuditLogService dùng chung thay cho TypeORM Subscriber.
- [x] `[BE]` FR-CORE-08: API CRUD System Config.
- [x] `[FE]` Setup NextJS Base (Zustand, Axios Interceptor, Tailwind/CSS Base).
- [x] `[FE]` FR-CORE-01: UI Login Page.
- [x] `[FE]` FR-CORE-04: UI Global Layout & Dynamic Sidebar load từ AppMenu.
- [x] `[FE]` FR-CORE-08: UI Admin System Config (DataGrid).

## Phase 1: Master Data
**Mục tiêu:** Xây dựng danh mục dữ liệu dùng chung.

- [x] `[DBA]` Schema cho Department, Employee, ApprovalTree, ApprovalDelegation.
- [x] `[DBA]` Schema cho ExpenseCategory (3 cấp), Product (3 cấp), ProductUnit.
- [x] `[BE/FE]` FR-MD-01, FR-MD-02: API & UI Quản lý Department, Employee (Sync User).
- [x] `[BE/FE]` FR-MD-06, FR-MD-07: API & UI Expense Tree 3 cấp (Cascade Select).
- [x] `[BE/FE]` FR-MD-08, FR-MD-09: API & UI Product Tree + Đơn vị quy đổi.
- [x] `[BE/FE]` FR-MD-03, FR-MD-04: API & UI Approval Tree Builder (Drag & Drop).
- [x] `[BE/FE]` FR-MD-05: API & UI Approval Delegation (Gantt Chart View).

## Phase 2: Budget
**Mục tiêu:** Core Budget Engine (Pessimistic Lock, Sổ cái, 4 rổ tiền).

- [x] `[DBA]` Schema cho Budget, BudgetPeriod, BudgetTransaction, BudgetOwner.
- [x] `[BE]` FR-BDG-01, FR-BDG-02: API CRUD Budget, BudgetPeriod.
- [x] `[BE]` FR-BDG-05: Viết 4 Core Service (holdFund, commitFund, cancelFund, adjustFund) với Pessimistic Lock.
- [x] `[BE]` FR-BDG-04: API ghi sổ cái BudgetTransaction (Append-only).
- [x] `[BE]` FR-BDG-09: API Budget Transfer (Điều chuyển ngân sách).
- [x] `[FE]` FR-BDG-01: UI Budget Matrix (Spreadsheet).
- [x] `[FE]` FR-BDG-03: UI Budget Period Detail (Summary Dashboard + Sổ phụ).
- [x] `[FE]` FR-BDG-09: UI Budget Transfer (Dual Panel).

## Phase 3: Transaction
**Mục tiêu:** Abstract Node, SEQ, Graph.

- [x] `[DBA]` Schema cho Transaction (Abstract Node), TransactionType, TransactionLink.
- [x] `[BE]` FR-TXN-04: Viết SEQ Generator an toàn (Race-safe, Lock).
- [x] `[BE]` FR-TXN-05: Centralized Status Management Service.
- [x] `[BE]` FR-TXN-06: Service ghi/đọc TransactionLink DAG.
- [x] `[BE]` FR-TXN-07: Unified Search Engine API.
- [x] `[FE]` FR-TXN-07: UI Global Search Bar trên Header.
- [x] `[FE]` FR-TXN-01: UI Transaction Type Selector Modal.
- [x] `[FE]` FR-TXN-06: UI Transaction Graph (Sơ đồ dòng tiền).

## Phase 4: Workflow Engine
**Mục tiêu:** State Machine, Jira-style Scripting, Sandbox.

- [x] `[DBA]` Schema cho Workflow, WorkflowStatus, Transition, ScriptRegistry.
- [x] `[BE]` FR-WF-08, FR-WF-09: Tích hợp `isolated-vm` chạy Validator/Post-Functions (8MB, 5s timeout).
- [x] `[BE]` FR-WF-04, FR-WF-05: Parser cho Nested AND/OR Conditions.
- [x] `[BE]` FR-WF-11: Approval Router Engine (Tính toán người duyệt tiếp theo).
- [x] `[FE]` FR-WF-02: UI Workflow Designer (ReactFlow kéo thả).
- [x] `[FE]` FR-WF-05: UI Query Builder cho Conditions.
- [x] `[FE]` FR-WF-08: UI Script Editor (Monaco/VSCode-like).
- [x] `[FE]` FR-WF-12: UI Approval Inbox (Kanban Board).

## Phase 5: Request
**Mục tiêu:** Tờ trình chi tiêu (Nghiệp vụ khởi nguồn).

- [x] `[DBA]` Schema cho Request, RequestDetail.
- [x] `[BE]` CR-01, FR-REQ-01: API Create Request (Bọc DB Transaction 4 bước).
- [x] `[BE]` FR-REQ-03: Submit API (Hold Budget -> Transition -> Route Approver).
- [x] `[FE]` FR-REQ-01: UI Danh sách Tờ trình.
- [x] `[FE]` FR-REQ-02: UI Request Form (Master-Detail Excel-like).
- [x] `[FE]` FR-REQ-06: Smart Product Select trên lưới chi tiết.
- [x] `[FE]` FR-REQ-07: UI Budget Realtime Bar.
- [x] `[FE]` FR-REQ-08: UI Approval Timeline (Tracking dọc).

## Phase 6: Advance & Payment
**Mục tiêu:** Tạm ứng, Thanh toán thẳng, Hoàn ứng cấn trừ công nợ.

- [x] `[DBA]` Schema cho Advance, AdvanceDetail, Payment, PaymentDetail, AdvancePayment (Cấn trừ).
- [x] `[BE]` FR-ADV-01, FR-ADV-02: API Create & Submit Advance (Hold Budget).
- [x] `[BE]` FR-PAY-01: API Create & Submit Direct Payment (Commit Budget).
- [x] `[BE]` FR-PAY-05: Thuật toán Clearance (Advance Clearance Payment).
- [x] `[BE]` FR-PAY-07: API Accounting Dispatcher (Chia việc kế toán).
- [x] `[FE]` FR-ADV-01, FR-ADV-03: UI Advance Form (Có Debt Warning Banner).
- [x] `[FE]` FR-PAY-01: UI Direct Payment Form.
- [x] `[FE]` FR-PAY-02: UI Advance Clearance Form (Dual panel, Tóm tắt cấn trừ).
- [x] `[FE]` FR-PAY-07: UI Accountant Workspace (Kanban).

## Phase 7: Validation, Testing & NFR
**Mục tiêu:** Đảm bảo tải, Race condition, Automation.

- [ ] `[QA]` Test NFR-05, NFR-07: Loadtest `holdFund` và `SEQ Generation` (Race condition).
- [ ] `[QA]` Test CR-01: DB Rollback test.
- [ ] `[QA]` Test FR-WF-09: Sandbox timeout test (Infinite loop test).
- [ ] `[QA]` Test FR-PAY-06: Chống Double Payment test.
- [ ] `[DBA]` Tối ưu NFR-08: Indexing cho Full-Text Search.
- [x] `[SEC]` Security Audit (OWASP Top 10): Áp dụng Helmet, Throttler, Auth Guard.
