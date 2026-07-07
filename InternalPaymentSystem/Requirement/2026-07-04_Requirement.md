

## 1. Kiểm tra Mapping giữa Approval và Workflow
**Ngày ghi nhận**: 04/07/2026

Dưới góc độ BA và DBA, hệ thống đã được thiết kế kiến trúc chuẩn để "Vận hành chạy Request":
- **WorkflowEngineService**: Đã hỗ trợ thực thi Transition, cập nhật Status và gọi các Post-Functions (như khóa ngân sách `BUDGET_HOLD`, `BUDGET_COMMIT`).
- **ApprovalRouterService**: Đã được viết logic đọc dữ liệu từ `ApprovalTree` để tự động định tuyến "Người duyệt tiếp theo" theo độ ưu tiên (Priority) hoặc hạn mức (Limit).
- **RequestService**: Quy trình Tờ trình (Request) gọi trực tiếp `WorkflowEngineService.executeTransition` khi Submit.

**LỖI NGHIÊM TRỌNG (GAP) ĐƯỢC PHÁT HIỆN:**
Mặc dù kiến trúc đã thông, nhưng quá trình mapping dữ liệu khi Lập Tờ Trình đang bị đứt gãy:
- Khi `RequestService.create()` chạy, nó có lưu `ApprovalTreeID` vào bảng `Request`.
- Tuy nhiên, nó **KHÔNG** ghi thông tin `ApprovalTreeID` sang bảng gốc là bảng `Transaction`.
- Điều này rất nguy hiểm vì `ApprovalRouterService` lại tìm Cây phê duyệt thông qua đối tượng `Transaction` (`txn.ApprovalTreeID`).
- **Hậu quả nếu chạy lúc này:** Khi Submit tờ trình, hệ thống sẽ báo warning `Transaction ... missing ApprovalTreeID` và luồng duyệt sẽ bị kẹt ngay ở Bước 1 (Không tìm được người duyệt).

**Đề xuất:**
Cần fix ngay hàm `RequestService.create()` để gán thêm thuộc tính `ApprovalTreeID` cho node gốc thông qua `TransactionService.createNode()` hoặc update trực tiếp vào biến `txNode` trước khi lưu lại.

## 2. Kiểm tra thông tin Table Request và RequestDetail
**Ngày ghi nhận**: 04/07/2026

Dựa trên yêu cầu kiểm tra đối chiếu giữa thiết kế lý thuyết (`databaseschema.md`) và mã nguồn thực tế (`Request.entity.ts`, `RequestDetail.entity.ts`), BA và DBA ghi nhận các khác biệt sau:

### Bảng Request (Tờ trình)
- **Thiết kế (`databaseschema.md`)**: Yêu cầu lưu nhiều trường dạng text (tên mã) để truy vấn nhanh (Denormalized) như `BudgetPeriodCode`, `RequesterName`, `ApprovalTreeName`, `DepartmentName`, v.v. Các trạng thái và TransactionType được gộp chung.
- **Thực tế Source Code**: Bảng `Request` đã được chuẩn hóa (Normalized) sạch sẽ hơn. Thay vì lưu mã/tên, nó chỉ lưu FK liên kết (`DepartmentID`, `BudgetPeriodID`, `ApprovalTreeID`, v.v.). Mọi thông tin chung về Giao dịch (TransactionType, Status) đều được đẩy sang đối tượng gốc `TransactionNodeID`. Tuy nhiên, mã nguồn có thêm các cột `BuyerID`, `TemplateID`, và `Title` mà tài liệu thiết kế chưa cập nhật.
👉 **Đánh giá DBA:** Code thực tế tốt và tối ưu hơn thiết kế nháp. Không cần thêm các trường rác (Code/Name) vào Entity.

### Bảng RequestDetail (Chi tiết Tờ trình)
- **Thiết kế (`databaseschema.md`)**: Yêu cầu có cột `SEQ` (STT), `Description` (Mô tả chi tiết), và các cột Code/Name đi kèm cho Product, Unit, Expense.
- **Thực tế Source Code**: 
  - **THIẾU NGHIÊM TRỌNG:** Cột `Description` (Mô tả) không hề tồn tại trong `RequestDetail.entity.ts`. Đây là một thiếu sót chí mạng vì User không có chỗ để nhập diễn giải chi tiết cho từng dòng hàng hóa/dịch vụ trong Tờ trình.
  - **THIẾU CỘT:** Cột `SEQ` (Số thứ tự dòng) cũng chưa có.
👉 **Đánh giá BA & DBA:** Cần cập nhật bổ sung khẩn cấp cột `Description` (varchar) và `SEQ` (int) vào `RequestDetail.entity.ts` để đồng bộ luồng nghiệp vụ.
