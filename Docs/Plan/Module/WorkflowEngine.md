# MODULE: WORKFLOW ENGINE & DYNAMIC SCRIPTING

## 1. Mục Tiêu (Goal)
Tạo ra cỗ máy điều hướng luồng đi của hệ thống dựa trên mô hình Toán học (Graph). Điểm ăn tiền nhất của Module này là khả năng "Tự lập trình" (Dynamic Scripting) của Admin trên UI.

## 2. Các Bảng Tham Gia (Entities)
- `Workflow`, `Status`, `WorkflowStatus`, `WorkflowStatusTransition`.
- `WorkflowScriptRegistry` (Bảng chứa mã kịch bản lõi).
- `TransitionCondition`, `TransitionValidator`, `TransitionFunction` (Bảng ánh xạ Script).

## 3. Tính Năng & API Cần Làm
### 3.1. CRUD Cấu Hình
- API cho phép Admin vẽ sơ đồ (Map `Status` vào `Workflow` qua `Transition`).
- API cho phép Admin viết code Javascript/Typescript và lưu vào `WorkflowScriptRegistry`.

### 3.2. Sandbox Execution Engine (SIL-like)
Đây là service quan trọng nhất trong Backend.
- Sử dụng package `isolated-vm` (hoặc module `vm` mặc định của Node) để cô lập môi trường chạy.
- **Context Injection:** Khi chạy 1 PostFunction, Backend sẽ "tiêm" vào môi trường chạy các Wrapper Object an toàn (Ví dụ: `ticket`, `workflow.setStatus()`, `email.send()`, `budget.reserve()`).
- Điều này cho phép Admin viết script rất ngắn gọn:
```javascript
  // Ví dụ SIL-like script lưu trong DB
  if (ticket.totalAmount > 50000000) {
      budget.hold(ticket.budgetPeriodId, ticket.totalAmount);
      workflow.addWatchers(['cfo@company.com']);
  }
```

### 3.3. Xử lý Transition (Execute Transition API)
- Khi User bấm nút chuyển trạng thái:
  1. Chạy tất cả Scripts trong `TransitionCondition` -> Nếu false -> Ẩn nút bấm.
  2. Chạy tất cả Scripts trong `TransitionValidator` -> Nếu throw Error -> Bắn lỗi về UI.
  3. Update trạng thái trong DB sang Status mới.
  4. Bắn Event chạy bất đồng bộ các Scripts trong `TransitionFunction` (Gửi Email, Kích hoạt Approval Engine...).
