# MODULE: CORE TRANSACTIONS (GIAO DỊCH CỐT LÕI)

## 1. Mục Tiêu (Goal)
Là bề mặt tiếp xúc trực tiếp với người dùng (End-User). Đây là nơi các tờ trình thực tế (Request, Advance, Payment) được tạo ra và tiêu thụ sức mạnh của cả 3 Engine ngầm (Workflow, Approval, Budget).

## 2. Các Bảng Tham Gia (Entities)
- **Cấu trúc Lõi:** `Transaction`, `TransactionType`, `TransactionLink`.
- **Nghiệp vụ Mua Sắm:** `Request`, `RequestDetail`, `Purchase`, `RequestTemplate`.
- **Nghiệp vụ Tạm Ứng:** `Advance`.
- **Nghiệp vụ Thanh Toán & Hoàn Ứng:** `Payment`, `PaymentDetail`, `AdvancePayment`.

## 3. Tính Năng & API Cần Làm
### 3.1. Base Transaction Framework
Vì chúng ta đã tinh gọn CSDL ở V5 (bỏ đi các trường rườm rà), phía Backend sẽ xây dựng một class `BaseTransactionService` xử lý các logic chung như:
- Lookup đúng WorkflowID cho loại giao dịch.
- Tạo mã Transaction Code tự động.
- Map tự động DepartmentID và BudgetPeriodID để chèn vào Ticket.

### 3.2. Chức năng Thanh Toán Kép (Advance Clearing)
Đây là logic phức tạp nhất của nghiệp vụ kế toán:
- Khi tạo Phiếu Payment, người dùng check vào cờ `IsAdvanceClearance`.
- Hệ thống bắt buộc người dùng chọn `AdvanceID` muốn cấn trừ.
- API Backend sẽ lưu thông tin giao cắt vào bảng `AdvancePayment`.
- Xử lý Audit: Cập nhật `RemainingClearingAmount` trên phiếu Tạm ứng cũ một cách chuẩn xác theo cơ chế ACID transaction (chống thất thoát dòng tiền).

### 3.3. Quyền Can Thiệp của Kế Toán (Accountant Override)
- Tại bảng `PaymentDetail`, Kế toán có quyền sửa lại số tiền qua cột `AccountantAmount` dựa trên hóa đơn chứng từ thực tế thay vì dùng `EmployeeAmount` mà nhân viên đề nghị.
- Workflow Post-Function phải dùng con số `AccountantAmount` này để commit vào Budget Transaction thay vì con số cũ.
