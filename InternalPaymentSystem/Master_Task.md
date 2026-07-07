# MASTER TASK PLAN - INTERNAL PAYMENT SYSTEM (NEW VERSION)

Tài liệu này chi tiết hóa 71 Functional Requirements (FR), 20 Business Rules (BR) và 13 Non-Functional Requirements (NFR) thành các công việc cụ thể (Task) cho toàn bộ hệ thống.

---

## Phase 0: Core System Foundation
**Mục tiêu:** Xây dựng nền tảng hệ thống, Auth, RBAC, File, Notification.

- [ ] `[DBA]` Khởi tạo Database Schema cho Core System (User, Role, ModelAccess, AppMenu, SystemConfig).
- [ ] `[BE]` Setup NestJS Base (TypeORM, Swagger, Winston Logger).
- [ ] `[BE]` FR-CORE-01: Tích hợp JWT Authentication (Login, Refresh Token).
- [ ] `[BE]` FR-CORE-02: Xây dựng RBAC Authorization (RolesGuard, Permission Interceptor).
- [ ] `[BE]` FR-CORE-05: Tích hợp MinIO/S3 cho File Storage (Upload/Download API).
- [ ] `[BE]` FR-CORE-06: Tích hợp WebSocket Gateway cho Notification.
- [ ] `[BE]` FR-CORE-07: Viết TypeORM Subscriber cho Audit Log.
- [ ] `[BE]` FR-CORE-08: API CRUD System Config.
- [ ] `[FE]` Setup NextJS Base (Zustand, Axios Interceptor, Tailwind/CSS Base).
- [ ] `[FE]` FR-CORE-01: UI Login Page.
- [ ] `[FE]` FR-CORE-04: UI Global Layout & Dynamic Sidebar load từ AppMenu.
- [ ] `[FE]` FR-CORE-08: UI Admin System Config (DataGrid).

## Phase 1: Master Data
**Mục tiêu:** Xây dựng danh mục dữ liệu dùng chung.

- [ ] `[DBA]` Schema cho Department, Employee, ApprovalTree, ApprovalDelegation.
- [ ] `[DBA]` Schema cho ExpenseCategory (3 cấp), Product (3 cấp), ProductUnit.
- [ ] `[BE/FE]` FR-MD-01, FR-MD-02: API & UI Quản lý Department, Employee (Sync User).
- [ ] `[BE/FE]` FR-MD-06, FR-MD-07: API & UI Expense Tree 3 cấp (Cascade Select).
- [ ] `[BE/FE]` FR-MD-08, FR-MD-09: API & UI Product Tree + Đơn vị quy đổi.
- [ ] `[BE/FE]` FR-MD-03, FR-MD-04: API & UI Approval Tree Builder (Drag & Drop).
- [ ] `[BE/FE]` FR-MD-05: API & UI Approval Delegation (Gantt Chart View).

## Phase 2: Budget
**Mục tiêu:** Core Budget Engine (Pessimistic Lock, Sổ cái, 4 rổ tiền).

- [ ] `[DBA]` Schema cho Budget, BudgetPeriod, BudgetTransaction, BudgetOwner.
- [ ] `[BE]` FR-BDG-01, FR-BDG-02: API CRUD Budget, BudgetPeriod.
- [ ] `[BE]` FR-BDG-05: Viết 4 Core Service (holdFund, commitFund, cancelFund, adjustFund) với Pessimistic Lock.
- [ ] `[BE]` FR-BDG-04: API ghi sổ cái BudgetTransaction (Append-only).
- [ ] `[BE]` FR-BDG-09: API Budget Transfer (Điều chuyển ngân sách).
- [ ] `[FE]` FR-BDG-01: UI Budget Matrix (Spreadsheet).
- [ ] `[FE]` FR-BDG-03: UI Budget Period Detail (Summary Dashboard + Sổ phụ).
- [ ] `[FE]` FR-BDG-09: UI Budget Transfer (Dual Panel).

## Phase 3: Transaction
**Mục tiêu:** Abstract Node, SEQ, Graph.

- [ ] `[DBA]` Schema cho Transaction (Abstract Node), TransactionType, TransactionLink.
- [ ] `[BE]` FR-TXN-04: Viết SEQ Generator an toàn (Race-safe, Lock).
- [ ] `[BE]` FR-TXN-05: Centralized Status Management Service.
- [ ] `[BE]` FR-TXN-06: Service ghi/đọc TransactionLink DAG.
- [ ] `[BE]` FR-TXN-07: Unified Search Engine API.
- [ ] `[FE]` FR-TXN-07: UI Global Search Bar trên Header.
- [ ] `[FE]` FR-TXN-01: UI Transaction Type Selector Modal.
- [ ] `[FE]` FR-TXN-06: UI Transaction Graph (Sơ đồ dòng tiền).

## Phase 4: Workflow Engine
**Mục tiêu:** State Machine, Jira-style Scripting, Sandbox.

- [ ] `[DBA]` Schema cho Workflow, WorkflowStatus, Transition, ScriptRegistry.
- [ ] `[BE]` FR-WF-08, FR-WF-09: Tích hợp `isolated-vm` chạy Validator/Post-Functions (8MB, 5s timeout).
- [ ] `[BE]` FR-WF-04, FR-WF-05: Parser cho Nested AND/OR Conditions.
- [ ] `[BE]` FR-WF-11: Approval Router Engine (Tính toán người duyệt tiếp theo).
- [ ] `[FE]` FR-WF-02: UI Workflow Designer (ReactFlow kéo thả).
- [ ] `[FE]` FR-WF-05: UI Query Builder cho Conditions.
- [ ] `[FE]` FR-WF-08: UI Script Editor (Monaco/VSCode-like).
- [ ] `[FE]` FR-WF-12: UI Approval Inbox (Kanban Board).

## Phase 5: Request
**Mục tiêu:** Tờ trình chi tiêu (Nghiệp vụ khởi nguồn).

- [ ] `[DBA]` Schema cho Request, RequestDetail.
- [ ] `[BE]` CR-01, FR-REQ-01: API Create Request (Bọc DB Transaction 4 bước).
- [ ] `[BE]` FR-REQ-03: Submit API (Hold Budget -> Transition -> Route Approver).
- [ ] `[FE]` FR-REQ-01: UI Danh sách Tờ trình.
- [ ] `[FE]` FR-REQ-02: UI Request Form (Master-Detail Excel-like).
- [ ] `[FE]` FR-REQ-06: Smart Product Select trên lưới chi tiết.
- [ ] `[FE]` FR-REQ-07: UI Budget Realtime Bar.
- [ ] `[FE]` FR-REQ-08: UI Approval Timeline (Tracking dọc).

## Phase 6: Advance & Payment
**Mục tiêu:** Tạm ứng, Thanh toán thẳng, Hoàn ứng cấn trừ công nợ.

- [ ] `[DBA]` Schema cho Advance, AdvanceDetail, Payment, PaymentDetail, AdvancePayment (Cấn trừ).
- [ ] `[BE]` FR-ADV-01, FR-ADV-02: API Create & Submit Advance (Hold Budget).
- [ ] `[BE]` FR-PAY-01: API Create & Submit Direct Payment (Commit Budget).
- [ ] `[BE]` FR-PAY-05: Thuật toán Clearance (Advance Clearance Payment).
- [ ] `[BE]` FR-PAY-07: API Accounting Dispatcher (Chia việc kế toán).
- [ ] `[FE]` FR-ADV-01, FR-ADV-03: UI Advance Form (Có Debt Warning Banner).
- [ ] `[FE]` FR-PAY-01: UI Direct Payment Form.
- [ ] `[FE]` FR-PAY-02: UI Advance Clearance Form (Dual panel, Tóm tắt cấn trừ).
- [ ] `[FE]` FR-PAY-07: UI Accountant Workspace (Kanban).

## Phase 7: Validation, Testing & NFR
**Mục tiêu:** Đảm bảo tải, Race condition, Automation.

- [ ] `[QA]` Test NFR-05, NFR-07: Loadtest `holdFund` và `SEQ Generation` (Race condition).
- [ ] `[QA]` Test CR-01: DB Rollback test.
- [ ] `[QA]` Test FR-WF-09: Sandbox timeout test (Infinite loop test).
- [ ] `[QA]` Test FR-PAY-06: Chống Double Payment test.
- [ ] `[DBA]` Tối ưu NFR-08: Indexing cho Full-Text Search.
