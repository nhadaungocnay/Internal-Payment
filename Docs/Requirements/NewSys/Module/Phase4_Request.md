# YÊU CẦU CHI TIẾT PHASE 4: MODULE REQUEST (ĐỀ NGHỊ MUA SẮM / CHI TIÊU)
*Author: Business Analyst Persona*
*Dự án: Internal Payment System (New Version)*

## 1. TỔNG QUAN MODULE
Đề nghị mua sắm (Request) là điểm khởi nguồn của chuỗi giao dịch cốt lõi (Core Transactions). Đây là bước nhân viên xin cấp trên một số tiền nhất định để thực hiện các hoạt động của công ty. 
Việc tạo phiếu Request thành công sẽ đánh dấu một khoản tiền bị "Giữ chỗ" (Encumbrance) khỏi ngân sách của công ty.

---

## 2. PHÂN TÍCH YÊU CẦU CHỨC NĂNG (FUNCTIONAL REQUIREMENTS)

### 2.1. Quản lý Phiếu Yêu cầu (Request Header)
**1. Thông tin cốt lõi (Entity: Request):**
- `RequestCode`: Mã tự tăng (VD: REQ-2026-0001). Backend phải cấu hình Sequence.
- `Title`: Tiêu đề tờ trình (VD: Xin mua laptop cho nhân sự mới).
- `RequesterId`: ID người tạo (Mặc định lấy Current User).
- `DepartmentId`: Tự động lấy theo Department của `RequesterId`. Nếu user thuộc nhiều bộ phận, cho phép chọn (chuyển phòng ban chi phí).
- `BudgetId`: Túi ngân sách cần xin tiền (VD: Quỹ thiết bị IT).
- `TotalAmount`: Tổng số tiền xin cấp. Trường này bắt buộc được Backend tính toán bằng tổng tiền ở các RequestDetail, Frontend chỉ hiển thị không cho nhập tay.
- `Status`: Theo dõi trạng thái hiện tại (Draft -> Pending -> Approved -> Partially Paid -> Fully Paid).
- `TotalAmountPaid`, `TotalAmountRemaining`: Phục vụ cho việc thanh toán nhỏ lẻ nhiều đợt.

**2. Tích hợp Xuyên Module (Cross-module Orchestration):**
Khi User ấn Submit, một Transaction Database (ACID) kích hoạt:
- Chuyển `Status` sang Pending.
- Kích hoạt `BudgetService.reserveFund(BudgetId, TotalAmount)` để báo module Ngân sách giữ chỗ tiền. Nếu quỹ không đủ -> Báo lỗi, Rollback không cho Submit.
- Kích hoạt `ApprovalService.initTree(Request)` để tìm vị sếp đầu tiên cần duyệt.

### 2.2. Chi tiết Yêu cầu (Request Detail & Templates)
**1. Request Detail (Danh sách mặt hàng/khoản chi):**
Mỗi tờ trình là một Master-Detail form. Bao gồm nhiều mặt hàng.
- `ProductId`: Tham chiếu bảng Product.
- `ExpenseId`: Tự động lấy từ `Product.DefaultExpenseId`. User có thể sửa.
- `Price`, `Quantity`, `Amount`: Công thức `Amount = Price * Quantity`.
- `QuantityRemaining`: Số lượng chưa thanh toán (Hỗ trợ việc thanh toán / nhận hàng theo tiến độ).

**2. Request Template (Mẫu yêu cầu):**
Dành cho các khoản chi cố định hàng tháng (VD: Tiền điện, Cước Internet, Lương, Chi phí trà nước).
- Người dùng thay vì tạo mới từ đầu có thể chọn "Tạo từ mẫu".
- Backend sao chép toàn bộ `RequestTemplateDetail` sang `RequestDetail` mới.

### 2.3. Quy trình Đóng Phiếu & Hủy Phiếu
- **Hoàn thành (Done):** Phiếu Request chỉ thực sự "Done" khi đã thanh toán ĐỦ tiền thông qua các phiếu Payment. Nếu không thanh toán hết, Sếp phải vào ấn nút "Đóng phiếu" (Force Close). Khi đó hệ thống sẽ Refund khoản tiền dư thừa đang bị Hold trong ngân sách để trả lại cho công ty.
- **Hủy phiếu (Cancel):** Chỉ cho phép hủy khi phiếu đang ở trạng thái Draft hoặc Pending (chưa duyệt xong). Khi hủy, kích hoạt `BudgetService.cancelFund()` để trừ `usedAmount`.

---

## 3. THIẾT KẾ UX/UI (NON-DYNAMIC VIEWS)

**1. Màn hình Tạo/Sửa Tờ Trình (Request Form):**
- **Cấu trúc chia 2 phần (Split View):** 
  - Phần trên: Thông tin chung (Tiêu đề, Người tạo, Ngân sách...).
  - Phần dưới: Bảng danh sách chi tiết các khoản mục (Handsontable / DataGrid).
- **Trải nghiệm nhập liệu tốc độ cao:** User có thể nhập trực tiếp trên lưới ở phần dưới giống Excel, tự động sum tổng tiền hiện lên phía trên.
- **Thanh cảnh báo Ngân sách (Realtime Budget Bar):** Dưới màn hình sẽ có thanh Progress Bar. Khi User gõ số tiền, thanh này sẽ chạy (Màu xanh: An toàn, Màu vàng: Sắp hết, Màu đỏ: Vượt quỹ). Giúp User biết trước có bị chặn Submit hay không.

**2. Bảng theo dõi tiến độ Phê duyệt (Approval Timeline):**
- Hiển thị theo chiều dọc giống giao diện tracking giao hàng của Shopee. "Đã trình" -> "Chờ Sếp A duyệt" -> "Đã duyệt bởi Sếp B".

## 4. API ENDPOINTS CHÍNH
- `GET /api/v1/requests` -> Trả về danh sách, hỗ trợ filter trạng thái.
- `POST /api/v1/requests` -> Trả về ID phiếu Draft vừa tạo.
- `POST /api/v1/requests/:id/details` -> Cập nhật/Thêm các mặt hàng vào phiếu.
- `POST /api/v1/requests/:id/submit` -> Kích hoạt quy trình Reserve Budget & Approval.
- `POST /api/v1/requests/:id/close` -> Force close, hoàn trả budget dư thừa.
