# ĐẶC TẢ YÊU CẦU NGHIỆP VỤ (PRD) - APPROVAL ENGINE (V4.0.0)

**Tác giả:** Business Analyst Agent
**Module:** `approval` (Approval Engine)
**Mục đích:** Quản lý vòng đời phê duyệt đa cấp (Approval Tree) độc lập với Workflow Engine, cung cấp API cho người dùng thao tác phê duyệt, và tự động gọi lại (callback) Workflow khi hoàn tất/từ chối.

---

## 1. Cơ chế hoạt động cốt lõi (Event-Driven State Machine)

Approval Engine hoạt động như một "Vòng lặp ngầm" (Background Loop) khi một Tờ trình nằm ở trạng thái `Pending_Approval`. 

### Quá trình kích hoạt (Triggering)
1. Workflow Engine chạy một `Post-Function` (Ví dụ: `Start_Approval_Loop`).
2. Post-function này lấy `ApprovalTreeID` dựa trên `BudgetApprovalTree` (Ngân sách mà tờ trình đang xin cấp).
3. Gọi sang `ApprovalService.initApprovalTree(requestId, approvalTreeId)`.
4. Approval Engine sẽ **Clone** toàn bộ cấu trúc của cây (`ApprovalDetail` với các Priority 1, 2, 3...) vào bảng lưu vết chạy thực tế: **`ApprovalTransactionHistory`** (với trạng thái `PENDING`).

### Vòng lặp phê duyệt (The Approval Loop)
1. Hệ thống tìm những bản ghi `ApprovalTransactionHistory` có `Priority` nhỏ nhất (thường là 1) và Status là `PENDING`.
2. Push Notification/Email cho người dùng (Approver) tương ứng. Tờ trình **không đổi trạng thái**, vẫn nằm im ở `Pending_Approval`.

---

## 2. Các hành động của Người Duyệt (Approver Actions)

Khi người quản lý mở Tờ trình lên, họ sẽ có các nút hành động gọi vào các API của `approval.controller.ts`.

### 2.1. Nút "Đồng ý" (Approve)
- **API:** `POST /approval/:transactionId/approve`
- **Logic:**
  1. Cập nhật `ApprovalTransactionHistory.Status = 'APPROVED'`.
  2. Lưu `Notes` (Ý kiến) và `ActionDate`.
  3. **Auto-Transition Check:**
     - Engine kiểm tra xem còn ai có `Priority` tiếp theo (ví dụ: Priority 2) đang ở trạng thái `PENDING` không?
     - Nếu **CÒN**: Gọi thông báo cho người Priority 2. Vòng lặp tiếp tục.
     - Nếu **HẾT** (Toàn bộ cây đã duyệt xong): Approval Engine gọi ngược lại Workflow Engine: `WorkflowService.autoTransition(requestId, 'APPROVE_SUCCESS')` để ép Workflow nhảy sang trạng thái tiếp theo (ví dụ: `Approved`).

### 2.2. Nút "Từ chối" (Reject)
- **API:** `POST /approval/:transactionId/reject`
- **Logic:**
  1. Cập nhật `ApprovalTransactionHistory.Status = 'REJECTED'`. Bắt buộc nhập `Notes` (Lý do từ chối).
  2. Bất kể còn bao nhiêu cấp phía sau, Approval Loop bị **Break** ngay lập tức!
  3. Gọi ngược Workflow Engine: `WorkflowService.autoTransition(requestId, 'APPROVE_REJECTED')` để Workflow nhảy về trạng thái `Rejected` (và kích hoạt Post-Function `Refund_Budget`).

### 2.3. Nút "Ủy quyền" (Delegate / Re-assign) - Nâng cao
- **API:** `POST /approval/:transactionId/delegate`
- **Logic:**
  1. Cho phép người đang giữ quyền duyệt chuyển quyền cho một User khác.
  2. Cập nhật `ApproverID` mới vào dòng `ApprovalTransactionHistory` hiện tại. Ghi Log "Người A ủy quyền cho B".

---

## 3. Thiết kế Backend (Technical Specification)

### Module Structure
```text
backend/src/approval/
 ├── approval.module.ts
 ├── approval.controller.ts  // Chứa các API Approve, Reject, Delegate
 ├── approval.service.ts     // Chứa logic Vòng lặp và Callback
```

### Yêu cầu về Database Repositories
Service sẽ cần truy xuất và cập nhật các bảng sau:
- `ApprovalTree`
- `ApprovalDetail`
- `ApprovalTransactionHistory` (Bảng rải dữ liệu thực thi)

### Liên kết Module (Module Decoupling)
- `ApprovalModule` cần Import `WorkflowModule` (để gọi lệnh chuyển trạng thái).
- `WorkflowModule` cần Import `ApprovalModule` (để gọi lệnh Init Tree khi vào trạng thái chờ).
> **Chú ý cho Backend Engineer:** Cẩn thận lỗi Circular Dependency (Phụ thuộc vòng). Nên thiết kế Pattern Event Emitter hoặc dùng `forwardRef()` trong NestJS để xử lý.

---

## 4. Acceptance Criteria (Tiêu chí nghiệm thu cho Tester)
- [ ] Gửi API `Approve` cho Priority 1 -> Trạng thái tổng của Tờ trình không đổi, tạo history cho Priority 2.
- [ ] Gửi API `Approve` cho Priority cuối cùng -> Tờ trình tự động chuyển trạng thái hoàn tất (Auto-transition).
- [ ] Gửi API `Reject` ở bất kỳ Priority nào -> Tờ trình tự động chuyển về trạng thái Từ chối ngay lập tức.
