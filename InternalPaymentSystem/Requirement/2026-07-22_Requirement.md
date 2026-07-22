---
## Discussion Session — 14:44 (2026-07-22)

### Context
Đi sâu phân tích chi tiết về **Requester Workspace** (Không gian làm việc của người tạo yêu cầu - Nhân viên bình thường).

### Phân tích Nghiệp vụ (BA) - Chân dung Requester
**1. Nỗi đau (Pain points) của Requester trong quy trình thanh toán:**
- Luôn mơ hồ không biết "Đề xuất của mình đã đi tới đâu?".
- Khi sếp hoặc kế toán "ngâm" quá lâu, không biết phải hối thúc ai.
- Khi bị từ chối/yêu cầu sửa đổi, thường bị trôi thông báo, dẫn đến chậm trễ giải ngân.

**2. Các thông tin BẮT BUỘC phải có trên Workspace của Requester:**

| Khối thông tin (Widget) | Mục đích / Ý nghĩa | Góc nhìn DBA (Cách lấy dữ liệu) |
|-------------------------|--------------------|--------------------------------|
| **1. Cảnh báo đỏ (Need Attention)** | Hiển thị ngay lập tức các phiếu bị **Trả về (Returned)** hoặc **Từ chối (Rejected)**. Đây là ưu tiên số 1 vì cần họ sửa lại chứng từ. | `SELECT * FROM Transactions WHERE CreatedBy = 'me' AND StatusCode IN ('REJECTED', 'RETURNED')` |
| **2. Đang chờ xử lý (Pending My Requests)** | Danh sách các phiếu đang đi trên luồng duyệt. Cần hiển thị rõ **"Đang nằm ở bước nào"** và **"Ai là người đang giữ"** (để Requester biết đường gọi điện hối thúc). | Lấy các phiếu `PENDING`. JOIN với `WorkflowNodes` hiện tại để lấy tên người đang chờ duyệt. |
| **3. Lịch sử hoàn tất (Recently Completed)** | Các phiếu đã được Kế toán chi tiền hoặc Đã hoàn tất trong vòng 30 ngày qua. Giúp họ an tâm là tiền đã về. | Phiếu có status `COMPLETED` hoặc `APPROVED` & Đã chi tiền. |
| **4. Quick Actions (Tạo nhanh)** | Các nút to bự để thao tác ngay: "Tạo Đề nghị thanh toán", "Tạo Tạm ứng", "Tạo Hoàn ứng". | Nút bấm điều hướng (Router push). |
| **5. Thống kê cá nhân (Tùy chọn)** | Tháng này đã tạm ứng bao nhiêu? Còn nợ hoàn ứng bao nhiêu? (Tránh việc nhân viên ôm tiền tạm ứng không hoàn). | `SUM(Amount)` từ các phiếu tạm ứng chưa được clearing. |

### Đề xuất Layout (UI/UX) cho Requester
- **Không dùng Kanban:** Requester không phải là người xử lý hàng loạt, họ không cần kéo thả. Dùng danh sách (List View) dạng Timeline hoặc Card.
- **Tiến độ trực quan:** Mỗi phiếu trong danh sách nên có 1 thanh Progress bar nhỏ (Ví dụ: `Tạo -> Trưởng phòng duyệt -> Kế toán -> Hoàn tất`).

### Open Items
| # | Question | Status |
|---|----------|--------|
| Q-3 | Việc hiển thị "Người đang giữ phiếu" (Current Approver) có bị vi phạm tính bảo mật nào trong công ty không? (Có những công ty không muốn cho nhân viên biết đích danh ai duyệt). | ❓ Pending |
| Q-4 | Có cần cảnh báo "Quá hạn hoàn ứng" (Overdue Advance) ngay trên Workspace này để nhắc nhân viên trả tiền không? | ❓ Pending |
---
