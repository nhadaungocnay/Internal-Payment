# YÊU CẦU CHI TIẾT PHASE 5: MODULE ADVANCE & PAYMENT (TẠM ỨNG & THANH TOÁN)
*Author: Business Analyst Persona*
*Dự án: Internal Payment System (New Version)*

## 1. TỔNG QUAN MODULE
Đây là khâu cuối cùng trong chuỗi giao dịch dòng tiền (Cash Outflow). 
- **Advance (Tạm ứng):** Xin ứng trước một cục tiền để đi công tác, mua hàng, sự kiện... chưa biết chính xác hóa đơn sẽ là bao nhiêu.
- **Payment (Thanh toán):** Trả tiền thực tế. Đặc biệt phức tạp ở nghiệp vụ **Advance Clearance (Hoàn ứng)**: Phải đối trừ giữa số tiền đã tạm ứng và hóa đơn thực tế mang về (Có thể là thanh toán bù phần thiếu, hoặc thu hồi phần thừa).
- Quá trình này sẽ quyết định việc chuyển trạng thái ngân sách từ **HOLD** sang **COMMITTED** (Thực chi).

---

## 2. PHÂN TÍCH YÊU CẦU CHỨC NĂNG (FUNCTIONAL REQUIREMENTS)

### 2.1. Quản lý Tạm Ứng (Advance)
**1. Mô tả luồng:**
Hoạt động độc lập giống hệt một cái `Request` nhưng bản chất dòng tiền khác.
- Dữ liệu cốt lõi: `TotalAmount` (Xin ứng), `ClearingAmount` (Số tiền đã mang hóa đơn về đối trừ), `RemainingClearingAmount` (Còn nợ công ty bao nhiêu).
- Khi Submit Advance: Hệ thống Reserve Budget quỹ (Trạng thái HOLD).

**2. Quản trị rủi ro nợ xấu:**
Hệ thống phải có Validator kiểm soát công nợ. Nhân viên đang còn nợ tạm ứng vượt quá N ngày hoặc N triệu sẽ **không được phép** tạo thêm phiếu Advance hoặc Request mới.

### 2.2. Quản lý Thanh toán (Payment)
**1. Thanh toán thông thường (Direct Payment):**
- Trả thẳng cho 1 tờ `Request` đã duyệt.
- Thanh toán có thể chia làm nhiều đợt (Partial Payment). Mỗi tờ Payment tạo ra sẽ link về `RequestId`. 
- **Quy tắc ngân sách:** Khi Payment duyệt xong, tiền sẽ chuyển từ HOLD -> COMMITTED.

**2. Nghiệp vụ Hoàn Ứng (Advance Clearance) - SIÊU QUAN TRỌNG:**
Khi tạo Payment, User tick chọn cờ `IsAdvanceClearance = true` và chọn Phiếu Tạm Ứng gốc (`AdvanceId`).

*Kịch bản kinh điển: Nhân viên ứng 10 triệu đi công tác. Mang về hóa đơn 12 triệu.*
- Bước 1: User tạo Phiếu Thanh Toán (Hoàn ứng). Nhập hóa đơn (`EmployeeAmount`) là 12 triệu.
- Bước 2: Kế toán vào kiểm tra, gạt bỏ 1 triệu tiền bia rựơu không hợp lệ. Ghi `AccountantAmount = 11 triệu`. Số tiền thực tế chốt để đối trừ là 11 triệu.
- Bước 3: Thuật toán cấn trừ (Clearance Algorithm) tại Backend tính toán:
  - `TotalAdvanceAmount` (Số tiền ứng gốc) = 10 triệu.
  - `ClearingAmount` (Số cấn trừ) = 11 triệu.
  - Sự chênh lệch = 11 - 10 = 1 triệu.
- Bước 4: Xử lý ngân sách.
  - Do tờ trình gốc Advance đã Hold 10 triệu trong ngân sách. Giờ thực chi tới 11 triệu, vậy cần Hold THÊM 1 triệu ngân sách nữa trước khi cho phép Duyệt tờ Payment này. (Chỗ này Backend phải gọi API Budget kiểm tra. Nếu quỹ đã cạn, tờ Payment này không thể duyệt).
  - Trạng thái ngân sách của 11 triệu này sẽ chuyển thành COMMITTED.
  - Cập nhật tờ Advance gốc: `ClearingAmount` = 11M, `RemainingClearingAmount` = 0. Trạng thái Advance là `Fully Cleared`.
  - Công ty phải chuyển khoản bù cho nhân viên 1 triệu.

*Kịch bản ngược lại: Ứng 10 triệu, hóa đơn chỉ có 8 triệu.*
- `ClearingAmount` = 8M.
- Khớp ngân sách: Trả lại (Refund) 2 triệu từ HOLD về lại cho `availableBudget` của phòng ban.
- Cập nhật Advance: Nhân viên phải nộp lại 2 triệu tiền mặt cho kế toán.

### 2.3. Tích hợp Phê duyệt của Kế toán
Payment là nơi Kế toán nắm quyền cao nhất.
Trong Cây phê duyệt, bước cuối cùng của Payment bắt buộc phải là `AccountantPosition`. Tại đây Kế toán không chỉ duyệt mà có quyền can thiệp sửa số tiền `Amount` dựa theo chứng từ gốc trước khi chốt phiếu.

---

## 3. THIẾT KẾ UX/UI (NON-DYNAMIC VIEWS)

**1. Màn hình Advance Clearance (Giao diện Hoàn ứng chuyên biệt):**
- Không dùng chung Form tạo Payment bình thường. Cần xây dựng màn hình Split View:
  - Nửa trái: Hiển thị thông tin tờ Tạm Ứng gốc (Đã ứng bao nhiêu, lý do gì).
  - Nửa phải: Bảng liệt kê các Hóa đơn/Chứng từ mang về. Kế toán có ô Input riêng để gõ số tiền từ chối thanh toán.
  - Góc dưới bên phải: Bảng Tóm tắt Cấn trừ (Dạng Widget nổi bật) báo rõ: "Công ty phải chi thêm X triệu" hoặc "Nhân viên phải nộp lại Y triệu".

**2. Giao diện Kế toán viên (Accountant Workspace):**
Bảng Kanban chuyên biệt cho đội Tài chính - Kế toán, chỉ liệt kê các phiếu đã qua ải Trưởng phòng / Giám đốc và đang ở trạng thái `Pending_Accounting`.

## 4. API ENDPOINTS CHÍNH

**Advance:**
- `POST /api/v1/advances` -> Tạo tạm ứng.
- `GET /api/v1/advances/uncleared?employeeId=123` -> Trả danh sách phiếu còn nợ chưa hoàn.

**Payment & Clearance:**
- `POST /api/v1/payments/direct` -> Thanh toán thẳng.
- `POST /api/v1/payments/clearance` -> API chuyên dụng cho hoàn ứng. Bắt buộc truyền lên `advanceId` và danh sách hóa đơn. Backend tự tính thuật toán chênh lệch.
- `PUT /api/v1/payments/:id/accountant-audit` -> API để kế toán chốt số tiền hợp lệ của hóa đơn.
