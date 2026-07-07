# YÊU CẦU CHI TIẾT: MODULE ADVANCE & PAYMENT (TẠM ỨNG & THANH TOÁN)
*Author: Business Analyst*
*Dự án: Internal Payment System (New Version)*
*Ngày: 2026-06-22*

---

## 1. MỤC TIÊU MODULE
Xử lý khâu cuối cùng của chuỗi dòng tiền: Tạm ứng (Advance) để xin tiền trước, Thanh toán (Payment) để chi tiền thực tế, và Hoàn ứng (Clearance) để cấn trừ công nợ. Đây là nơi tiền THỰC SỰ rời khỏi công ty.

---

## 2. YÊU CẦU CHỨC NĂNG — ADVANCE (TẠM ỨNG)

### FR-ADV-01: Tạo phiếu Tạm ứng
- Quy trình tương tự Request: Chọn TransactionType (categoryCode=ADVANCE) → Tạo Transaction Node → Tạo Advance.
- Thông tin Header:
  - `AdvanceAmount` (Số tiền xin ứng trước).
  - `ClearingAmount` (Đã hoàn ứng bao nhiêu — Ban đầu = 0).
  - `RemainingClearingAmount` (= AdvanceAmount — ClearingAmount. Còn nợ bao nhiêu).
  - `RequestID` / `RequestTransactionID` (FK → Request gốc đã được duyệt).
  - `TransactionID` (FK → Transaction Node).
- Backend tạo `TransactionLink`: Request Node → Advance Node.

### FR-ADV-02: Submit Tạm ứng → Hold Budget
- Khi Submit, Backend gọi `BudgetService.holdFund(AdvanceAmount)`.
- **Nguyên tắc:** Tạm ứng CHỈ Hold ngân sách, TUYỆT ĐỐI không ghi vào Sổ cái Chi phí (ExpenseTransaction). Vì tạm ứng là công nợ, chưa phát sinh chi phí thực tế.

### FR-ADV-03: Danh sách nợ Tạm ứng
- API `GET /api/v1/advances/uncleared?employeeId=X` trả về danh sách Advance có `RemainingClearingAmount > 0`.
- Frontend: DebtWarningBanner hiển thị khi NV còn nợ tạm ứng.
- Validator Script: Nếu NV có Advance quá `ADVANCE_MAX_DEBT_DAYS` ngày chưa clear → CHẶN tạo phiếu mới.

### FR-ADV-04: Partial Clearing (Đối trừ từng phần)
- 1 phiếu Advance có thể được hoàn ứng bằng nhiều phiếu Payment (Partial Clearing).
- Bảng `AdvancePayment` lưu từng lần đối trừ: `CurrentRemainingAmount` → `NewRemainingAmount`, `ClearingAmount`.

---

## 3. YÊU CẦU CHỨC NĂNG — PAYMENT (THANH TOÁN)

### FR-PAY-01: Thanh toán Thẳng (Direct Payment)
- Không cần Tạm ứng trước. Thanh toán thẳng từ Request đã APPROVED.
- Trường `AdvanceClearingTransaction = false`.
- Khi Payment được APPROVED → `commitFund()` → Ghi sổ `ExpenseTransaction`.
- Backend tạo `TransactionLink`: Request Node → Payment Node.

### FR-PAY-02: Hoàn ứng (Advance Clearance Payment)
- Cần chọn Advance gốc. `AdvanceClearingTransaction = true`.
- Frontend: **Split View** — Nửa trái: Thông tin Advance gốc. Nửa phải: Nhập hóa đơn (PaymentDetail).
- Backend tạo `TransactionLink`: Advance Node → Payment Node.

### FR-PAY-03: PaymentDetail (Chi tiết hóa đơn)
- Mỗi dòng có 2 cột số tiền song song:
  - `EmployeeAmount` (Số tiền NV khai — NV nhập).
  - `AccountantAmount` (Số tiền KT chốt hợp lệ — KT sửa).
- Backend tính: `Payment.TotalAmount = SUM(EmployeeAmount)`, `Payment.AccountantTotalAmount = SUM(AccountantAmount)`.
- Hệ thống KHÔNG XÓA số liệu gốc của NV. Cả 2 cột được giữ song song để đối chiếu và kiểm toán.

### FR-PAY-04: Kế toán Chốt số (Accountant Audit)
- API `PUT /api/v1/payments/:id/accountant-audit`.
- KT có thể sửa `AccountantAmount` trên từng dòng PaymentDetail.
- Sau khi KT chốt, hệ thống tính lại `AccountantTotalAmount` và hiển thị chênh lệch.

### FR-PAY-05: Thuật toán Cấn trừ (Clearance Algorithm)
Khi Hoàn ứng được APPROVED:
1. Tính `accountantTotal = SUM(AccountantAmount)` từ PaymentDetail.
2. Tính `difference = accountantTotal - advance.AdvanceAmount`.
3. Xử lý:
   - Nếu `difference > 0` (Chi thêm): Hold thêm `difference` từ Budget.
   - Nếu `difference < 0` (NV trả lại): Cancel `|difference|` về Budget.
   - Nếu `difference = 0`: Không tác động Budget thêm.
4. Commit toàn bộ: `commitFund(accountantTotal)`.
5. Cập nhật Advance: `ClearingAmount += accountantTotal`, `RemainingClearingAmount = AdvanceAmount - ClearingAmount`.
6. INSERT `AdvancePayment` record (Lưu lịch sử đối trừ).
7. Ghi sổ `ExpenseTransaction` (OLAP).
8. Tạo `TransactionLink`: Advance → Payment.

**Unit Test BẮT BUỘC cho 3 kịch bản:**
- Kịch bản A: Ứng 10M, Chi 10M (difference = 0).
- Kịch bản B: Ứng 10M, Chi 12M (difference = +2M → Hold thêm 2M).
- Kịch bản C: Ứng 10M, Chi 8M (difference = -2M → NV trả lại 2M).

### FR-PAY-06: Chống Double Payment (Trả tiền trùng)
- Validator Backend: Khi tạo Payment cho Request, kiểm tra `Request.TotalAmountRemaining`.
- Nếu `PaymentAmount > TotalAmountRemaining` → Chặn ngay + Thông báo lỗi.
- Khi Payment được COMMITTED → Cập nhật: `Request.TotalAmountPaid += AccountantTotalAmount`, `Request.TotalAmountRemaining = TotalAmount - TotalAmountPaid`.

### FR-PAY-07: Accounting Dispatcher (Chia bài Kế toán)
- Bảng `AccountingApprovalCategory`: Danh mục (VD: Chi phí IT, Chi phí Marketing).
- Bảng `AccountingCategoryApprover`: Map Category → Kế toán viên.
- Khi chứng từ đến trạng thái "Awaiting Dispatch" (WorkflowStatus Properties: `routing.mode = ACCOUNTING_DISPATCH`):
  - Hệ thống tự động gán KT viên cho phiếu (Round-robin hoặc Least-loaded).
  - Gửi Notification cho KT được giao.
- Frontend: **AccountantWorkspace** — Kanban Board chỉ hiện phiếu đã qua ải Sếp.

---

## 4. YÊU CẦU RÀNG BUỘC
- **BR-ADV-01:** Tạm ứng TUYỆT ĐỐI không ghi vào ExpenseTransaction. Chỉ Hold Budget.
- **BR-ADV-02:** NV có Advance quá hạn (`ADVANCE_MAX_DEBT_DAYS` từ SystemConfig) → CHẶN tạo Advance/Request mới.
- **BR-PAY-01:** `AccountantAmount` CHỈ KT mới được sửa (Role = ACCOUNTANT). NV chỉ thấy cột `EmployeeAmount`.
- **BR-PAY-02:** Sổ cái chi phí (ExpenseTransaction) KHÔNG DELETE. Khi hủy thanh toán → Sinh Bút toán đảo (Reversal Entry) số tiền Âm.
- **BR-PAY-03:** Cập nhật `Request.TotalAmountPaid` và `TotalAmountRemaining` PHẢI nằm trong cùng DB Transaction với `commitFund()`.

---

## 5. YÊU CẦU PHI CHỨC NĂNG
- **NFR-ADV-01:** Clearance Algorithm response < 2 giây.
- **NFR-PAY-01:** PaymentDetail DataGrid hỗ trợ > 50 dòng hóa đơn.
- **NFR-PAY-02:** Reconciliation Job chạy 2h sáng: Đối soát `SUM(BudgetTransaction)` vs `BudgetPeriod` trong < 5 phút cho 100,000 giao dịch.
- **NFR-PAY-03:** Debt Reminder Job gửi Email cho tối đa 500 NV trong 1 lần chạy.
