# YÊU CẦU CHI TIẾT: MODULE REQUEST (ĐỀ NGHỊ MUA SẮM / CHI TIÊU)
*Author: Business Analyst*
*Dự án: Internal Payment System (New Version)*
*Ngày: 2026-06-22*

---

## 1. MỤC TIÊU MODULE
Số hóa quy trình Tờ trình đề nghị chi tiêu: Từ việc nhân viên nhập danh sách mặt hàng, Submit → Hold ngân sách → Trình duyệt → Theo dõi thanh toán theo tiến độ. Đây là điểm khởi nguồn của chuỗi dòng tiền.

---

## 2. YÊU CẦU CHỨC NĂNG

### FR-REQ-01: Tạo Tờ trình (Create Request)
- Khi user bấm "Tạo mới" tại phân hệ Request:
  1. Frontend gọi `GET /api/v1/transaction-types?categoryCode=REQUEST` → Hiển thị Modal chọn loại: CAPEX / OPEX / Travel...
  2. User chọn loại → Frontend gửi `transactionTypeId` kèm payload.
  3. Backend tạo **Atomic**: Transaction Node (SEQ) → Request (Header) → Link Node ↔ Request.
- **Thông tin Header Request:**
  - `Title` (Tiêu đề, VD: "Xin mua laptop cho NV mới").
  - `RequesterID` (Mặc định = Current User).
  - `DepartmentID` (Tự lấy theo Department của Requester).
  - `BudgetPeriodID` (Chọn Quỹ ngân sách — CHỈ hiển thị Quỹ mà Phòng ban NV được phép dùng, lọc từ BudgetApprovalTree).
  - `ApprovalTreeID` (Tự động bốc từ BudgetApprovalTree khi chọn BudgetPeriodID).
  - `TotalAmount` (Backend PHẢI tự tính = SUM(RequestDetail.Amount). KHÔNG cho Frontend gửi lên).
  - `TotalAmountPaid`, `TotalAmountRemaining` (Backend tính toán khi Payment được commit).
  - `TransactionID` (FK → Transaction Node — Điểm nối DUY NHẤT).

### FR-REQ-02: Chi tiết Tờ trình (RequestDetail)
- Dạng Master-Detail. Mỗi Tờ trình có N dòng chi tiết (Mặt hàng/Khoản chi).
- Mỗi dòng gồm:
  - `ProductID` → Chọn từ Cây Sản phẩm (CascadeSelect 3 cấp).
  - `ExpenseID` → Tự động fill từ `Product.DefaultExpenseID`. User có thể sửa (Override).
  - `UnitID` → Tự động fill từ `Product.DefaultUnitID`.
  - `Price`, `Quantity` → User nhập.
  - `Amount` = `Price × Quantity` (Backend tự tính).
  - `QuantityRemaining` (Ban đầu = Quantity. Giảm dần khi thanh toán/nhận hàng từng phần).
- Frontend: DataGrid dạng Excel (Nhập trực tiếp trên bảng, thêm/xóa dòng).

### FR-REQ-03: Submit Tờ trình (Cross-Module Orchestration)
- Khi user bấm "Trình duyệt":
  1. Backend tính lại `TotalAmount = SUM(RequestDetail.Amount)`.
  2. Gọi `BudgetService.holdFund(BudgetPeriodID, TotalAmount)` → Kiểm tra OverBudgetPolicy.
  3. Gọi `WorkflowEngine.executeTransition(TransactionID, SUBMIT_TRANSITION)` → Chuyển Status sang PENDING.
  4. Gọi `ApprovalRouter.findNextApprover()` → Tìm sếp đầu tiên + Gửi Notification.
- Toàn bộ trong 1 DB Transaction (ACID). Fail ở bước nào → ROLLBACK tất cả.

### FR-REQ-04: Force Close (Đóng sổ Tờ trình)
- Sếp có thể Force Close tờ trình APPROVED khi không còn muốn thanh toán.
- Công thức Refund: `RefundAmount = TotalAmount - TotalAmountPaid`.
- Backend gọi `BudgetService.cancelFund(RefundAmount)` → Hoàn trả ngân sách dư.
- Chuyển Status sang `CLOSED`.

### FR-REQ-05: Request Template (Mẫu Tờ trình)
- Cho phép Admin tạo mẫu với danh sách chi tiết sẵn (Tiền điện hàng tháng, Internet...).
- API `POST /api/v1/requests/from-template/:templateId` → Copy TemplateDetail → RequestDetail.
- Khi tạo từ Template, Backend PHẢI validate từng dòng: Nếu ProductID/ExpenseID không còn Active → Skip dòng đó + Cảnh báo user.

### FR-REQ-06: Smart Product Select
- Khi chọn Product trên dòng RequestDetail:
  - Tự fill `ExpenseID` từ `Product.DefaultExpenseID`.
  - Tự fill `UnitID` từ `Product.DefaultUnitID`.
  - Tự fill `Price` từ `Product.DefaultPrice` (Nếu có).
- User có thể Override tất cả các giá trị tự fill.

### FR-REQ-07: Budget Realtime Bar
- Trên form tạo Tờ trình, hiển thị Progress Bar ngân sách realtime.
- Khi user thay đổi `BudgetPeriodID` hoặc thay đổi dòng chi tiết → Frontend gọi API `GET /api/v1/budget-periods/:id/availability` → Cập nhật thanh (Available - TotalAmount đang nhập).
- Nếu Available < TotalAmount → Thanh chuyển đỏ + Warning text.

### FR-REQ-08: Approval Timeline
- Hiển thị trên trang Detail của Tờ trình.
- Tracking dọc (Shopee-style): "Đã trình duyệt → Chờ Sếp A → Đã duyệt bởi Sếp B → Đã phê duyệt".
- Data lấy từ `WorkflowHistory` JOIN `Transaction`.

---

## 3. YÊU CẦU RÀNG BUỘC
- **BR-REQ-01:** `TotalAmount` LUÔN LUÔN được Backend tự tính từ SUM(Detail). Frontend KHÔNG được gửi lên giá trị này.
- **BR-REQ-02:** Khi sửa Detail ở trạng thái DRAFT → Backend tính lại TotalAmount tự động.
- **BR-REQ-03:** Khi sửa Title → Backend PHẢI sync `Transaction.Title` để Unified Search không bị lạc hậu.
- **BR-REQ-04:** Ở trạng thái không `editable` (Từ Workflow Properties) → Mọi API PUT/PATCH PHẢI bị từ chối.

---

## 4. YÊU CẦU PHI CHỨC NĂNG
- **NFR-REQ-01:** Submit flow (Hold + Transition + Route) < 2 giây.
- **NFR-REQ-02:** DataGrid chi tiết hỗ trợ > 100 dòng mà không lag.
- **NFR-REQ-03:** Budget Realtime Bar debounce 500ms khi user nhập liệu.
