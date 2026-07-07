# YÊU CẦU CHI TIẾT: MODULE WORKFLOW & APPROVAL (QUY TRÌNH & PHÊ DUYỆT)
*Author: Business Analyst*
*Dự án: Internal Payment System (New Version)*
*Ngày: 2026-06-22*

---

## 1. MỤC TIÊU MODULE
Cung cấp bộ máy điều khiển trung tâm (Central Engine) theo kiểu Jira: State Machine cho chuyển trạng thái, Approval Router cho định tuyến duyệt, Script Sandbox cho logic nghiệp vụ động. Mọi chứng từ đều đi qua Workflow Engine.

---

## 2. YÊU CẦU CHỨC NĂNG

### Cụm 1: State Machine

#### FR-WF-01: Quản lý Status (Trạng thái)
- CRUD Status: `StatusCode`, `StatusName`.
- Gắn với `StatusCategory` (Nhóm trạng thái: `TODO`, `IN_PROGRESS`, `DONE`) để quản lý màu sắc UI (BackgroundColor, TextColor).
- Seed Data ban đầu: `DRAFT`, `PENDING`, `APPROVED`, `REJECTED`, `PARTIALLY_PAID`, `FULLY_PAID`, `CLOSED`, `CANCELLED`.

#### FR-WF-02: Quản lý Workflow
- CRUD Workflow: `WorkflowCode`, `WorkflowName`.
- Mỗi Workflow chứa N trạng thái (`WorkflowStatus`) và M đường chuyển (`WorkflowStatusTransition`).
- Frontend: ReactFlow Designer để vẽ State Machine bằng kéo thả Node (Status) và Edge (Transition).

#### FR-WF-03: WorkflowStatus (Trạng thái trong Quy trình)
- Liên kết `WorkflowID` + `StatusID`.
- Trường `PropertiesJSON` lưu cấu hình hành vi tại trạng thái đó:
  - `editable`: `true`/`false` (Có cho phép sửa chứng từ ở trạng thái này không).
  - `routing.mode`: `APPROVAL_TREE` / `ACCOUNTING_DISPATCH` / `NONE`.
- Khi `editable = false`, Frontend PHẢI disable tất cả input trên form chứng từ.

#### FR-WF-04: WorkflowStatusTransition (Đường chuyển trạng thái)
- Liên kết `FromStatusID` → `ToStatusID` trong cùng 1 Workflow.
- Trường `TransitionName`: Tên nút bấm (VD: "Trình duyệt", "Phê duyệt", "Từ chối").
- Trường `ScreenCode`: Mã Modal tĩnh được mở khi click nút (VD: `REJECT_SCREEN` → Mở RejectModal).
- Trường `PropertiesJSON` chứa 3 thành phần:
  - **Conditions** (Điều kiện hiển thị nút): Cây AND/OR lồng nhau vô hạn.
  - **Validators** (Kiểm tra trước khi chuyển): Mảng Script Reference.
  - **Post-Functions** (Thực thi sau khi chuyển): Mảng Script Reference có `order`.

#### FR-WF-05: Conditions — Nested AND/OR Logic Tree
- Cấu trúc: `{ operator: "AND"|"OR", rules: [{ code: "CONDITION_CODE" }, { operator: ..., rules: [...] }] }`.
- Mỗi `code` trỏ về `WorkflowScriptRegistry` hoặc Built-in Condition.
- Workflow Engine đệ quy evaluate cây Logic: Nếu `AND` → Tất cả rules = true. Nếu `OR` → Ít nhất 1 rule = true.
- Kết quả: Nếu `false` → Nút Transition bị ẩn trên Frontend.

#### FR-WF-06: Validators (Kiểm tra ràng buộc)
- Mảng Script Reference: `[{ code: "VALIDATE_ATTACHMENT", errorMessage: "Thiếu file đính kèm" }]`.
- Được chạy trong Sandbox `isolated-vm`. Nếu Script throw Error → Hiển thị `errorMessage` cho user, ROLLBACK.

#### FR-WF-07: Post-Functions (Nghiệp vụ tự động)
- Mảng Script Reference có `order`: `[{ code: "SCRIPT_RESERVE_BUDGET", order: 1 }, ...]`.
- Chạy tuần tự theo `order ASC` trong cùng DB Transaction.
- Các Post-Function phổ biến: `holdFund`, `commitFund`, `cancelFund`, `sendNotification`, `writeExpenseEntry`.
- Nếu 1 Post-Function fail → ROLLBACK toàn bộ Transition.

### Cụm 2: Script Sandbox

#### FR-WF-08: WorkflowScriptRegistry (Kho Script)
- CRUD Script: `ScriptCode`, `ScriptName`, `ScriptType` (`CONDITION`/`VALIDATOR`/`POST_FUNCTION`), `ScriptContent` (JS source code).
- Admin PHẢI test Script trước khi lưu bằng API `POST /api/v1/workflow/registry/test`.
- Frontend: Monaco Editor (Code Editor) với Syntax Highlighting + IntelliSense.

#### FR-WF-09: Sandbox Execution (isolated-vm)
- Mỗi lần chạy Script, tạo 1 Isolate mới với giới hạn: **RAM = 8MB**, **Timeout = 5 giây**.
- Inject context chỉ đọc: `transaction`, `payload`, `currentUser`.
- **CHẶN HOÀN TOÀN:** `process`, `require`, `fetch`, `setTimeout`, `setInterval`, `eval`.
- Script chỉ trả về kết quả (boolean/object). Mọi thao tác GHI phải qua API nội bộ Backend kiểm soát.
- Khi Script vượt giới hạn RAM hoặc Timeout → Kill Isolate + Throw Error.

#### FR-WF-10: WorkflowPropertyDictionary (Từ điển Properties)
- Bảng lưu danh sách các Property Key hợp lệ: `PropertyKey`, `DataType`, `Description`.
- Khi Admin cấu hình `PropertiesJSON`, Frontend gợi ý autocomplete từ Dictionary.
- Backend validate JSON keys phải tồn tại trong Dictionary (Chống gõ sai).

### Cụm 3: Approval Routing

#### FR-WF-11: Approval Router (Tìm người duyệt tiếp theo)
- Khi Transition đến trạng thái có `routing.mode = APPROVAL_TREE`:
  1. Lấy `ApprovalTreeID` từ chứng từ (Request/Advance) hoặc từ `BudgetApprovalTree`.
  2. Query `ApprovalDetail WHERE Priority > currentPriority AND Limit >= TotalAmount ORDER BY Priority ASC LIMIT 1`.
  3. Kiểm tra `ApprovalDelegation`: Nếu ngày hiện tại nằm trong khoảng ủy quyền → Thay thế Approver.
  4. Gửi Notification cho Approver tìm được.
- Nếu KHÔNG tìm được ai → Fallback tới `BudgetManagerID` hoặc Super Approver.

#### FR-WF-12: Approval Inbox (Hộp phê duyệt)
- API `GET /api/v1/approval/inbox` trả về danh sách chứng từ đang chờ User hiện tại duyệt.
- Query JOIN: `Transaction WHERE StatusCode IN ('PENDING', 'AWAITING_APPROVAL') AND CurrentApproverID = currentUser.id`.
- Frontend: Kanban Board chia 3 cột: Chờ tôi duyệt | Tôi đã duyệt | Tôi đã từ chối.

#### FR-WF-13: WorkflowHistory (Lịch sử duyệt — Immutable)
- Mỗi lần `executeTransition()`, INSERT 1 dòng: `TransactionID`, `TransitionID`, `FromStatusID`, `ToStatusID`, Snapshot tên hiển thị (`TransitionName`, `FromStatusName`, `ToStatusName`), `CreatedBy`, `Comment`, `Timestamp`.
- Lưu cứng Snapshot Name để đảm bảo UI lịch sử không bị lệch nếu tương lai Admin đổi tên Status.
- TUYỆT ĐỐI không UPDATE/DELETE. Đây là bằng chứng kiểm toán.
- Frontend: ApprovalTimeline (Tracking dọc kiểu Shopee).

#### FR-WF-14: ScreenCode → Modal Mapping (Frontend)
- Map tĩnh, Type-safe: `REJECT_SCREEN` → `RejectModal`, `TAX_SCREEN` → `TaxModal`, `COMMENT_SCREEN` → `CommentModal`.
- Khi user click nút Transition → Frontend kiểm tra `ScreenCode` → Mở Modal tương ứng → User nhập dữ liệu → Gửi payload kèm API `executeTransition()`.

---

## 3. YÊU CẦU RÀNG BUỘC
- **BR-WF-01:** Max Transition Depth = 10 lần chuyển trạng thái trong 1 API request. Vượt quá → Throw Exception + Rollback (Chống Circular Transition).
- **BR-WF-02:** PropertiesJSON PHẢI được Backend validate JSON schema (AJV/Zod) trước khi lưu.
- **BR-WF-03:** Script PHẢI qua test Sandbox thành công trước khi được sử dụng trong Transition thật.

---

## 4. YÊU CẦU PHI CHỨC NĂNG
- **NFR-WF-01:** `executeTransition()` response < 2 giây (bao gồm cả chạy Script Sandbox).
- **NFR-WF-02:** Approval Inbox query < 500ms cho 10,000 chứng từ đang chờ duyệt.
- **NFR-WF-03:** ReactFlow Designer hỗ trợ tối đa 50 Status nodes + 100 Transition edges.
