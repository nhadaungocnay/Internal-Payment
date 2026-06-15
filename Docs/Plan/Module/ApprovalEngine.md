# MODULE: APPROVAL ENGINE (CỖ MÁY QUYẾT ĐỊNH)

## 1. Mục Tiêu (Goal)
Tách rời danh sách người duyệt khỏi luồng Workflow. Hệ thống này phải biết tự tìm ra người duyệt tiếp theo dựa trên Ngân sách, Phòng ban và Hạn mức (Limit).

## 2. Các Bảng Tham Gia (Entities)
- `ApprovalTree`, `ApprovalDetail`, `ApprovalTransactionHistory`, `AprrovalPosition`.
- Bảng liên kết chéo: `WorkflowStatus` (chứa `ApprovalTreeID`).

## 3. Tính Năng & API Cần Làm
### 3.1. Approval Resolver (Bộ quy nạp người duyệt)
- Được trigger (kích hoạt) bởi Workflow khi Tờ trình đi vào trạng thái có gắn cờ duyệt (Ví dụ: `Pending_Approval`).
- **Logic hoạt động:**
  - Nhìn vào `ApprovalTreeID` đang được gắn trong Status.
  - Clone danh sách người duyệt từ `ApprovalDetail` sang `ApprovalTransactionHistory` với trạng thái `PENDING`.

### 3.2. Vòng Lặp Phê Duyệt Ngầm (Internal Loop)
- Gửi Notification cho người duyệt có `Priority` nhỏ nhất (Ví dụ cấp 1).
- Khi người cấp 1 bấm Approve -> Cập nhật `ApprovalTransactionHistory` -> Tìm người cấp 2 và lặp lại.
- **Luật Hạn Mức (Limit Rule):** Chỉ lấy những người duyệt có `Limit` >= `TotalAmount` của tờ trình.

### 3.3. Call-back Workflow (Đảo ngược điều khiển)
- Nếu một người trong chuỗi bấm **Reject** -> Approval Engine lập tức gọi sang thư viện của Workflow Engine để kích hoạt Transition chuyển thẳng Ticket về `Rejected` (hoặc `Draft`).
- Nếu người cuối cùng trong chuỗi (Max Priority) bấm **Approve** -> Approval Engine kích hoạt Transition chuyển Ticket sang `Approved`.

## 4. Chú ý Kỹ thuật
Module này nên được viết dưới dạng một `Service` hoặc `Listener` tách biệt hoàn toàn với API Controller. Nó lắng nghe các Event do Workflow bắn ra để chạy ngầm, không block kết nối API của người dùng.
