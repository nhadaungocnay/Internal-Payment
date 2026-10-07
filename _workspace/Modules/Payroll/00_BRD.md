# Payroll: Đặc tả Yêu cầu Nghiệp vụ (BRD - Business Requirements Document)

## 1. Tổng quan Nghiệp vụ (Business Overview)
- **Mục tiêu module:** Quản lý quy trình lập đề xuất chi trả lương, phụ cấp, thưởng và trích nộp bảo hiểm xã hội hàng tháng cho toàn thể cán bộ nhân viên công ty. Module tích hợp cơ chế tự động đọc số tiền thành chữ (`TotalAmountText`), liên kết kiểm tra ngân sách quỹ lương theo từng phòng ban (`BudgetCheckStatus`), và tự động kích hoạt Action Executor trừ quỹ khi bảng lương được phê duyệt.
- **Phạm vi áp dụng:** Bộ phận Nhân sự (HR), Kế toán tiền lương, Ban Giám đốc (CFO/CEO).

---

## 2. Các Tác nhân & Quyền hạn (Actors & Permissions)
| Tác nhân | Vai trò | Quyền hạn chính |
| :--- | :--- | :--- |
| **HR Specialist (Chuyên viên Nhân sự)** | Lập bảng lương | Nhập liệu bảng tính lương, phân bổ chi phí lương theo từng phòng ban (`PayrollDetail`), gửi duyệt |
| **CFO / CEO** | Phê duyệt chi lương | Kiểm tra tổng quỹ lương, phê duyệt hoặc từ chối đợt chi trả lương |
| **Kế toán tiền lương** | Kiểm soát & Chi trả | Đối soát ngân sách quỹ lương, tạo lệnh thanh toán lô chuyển khoản lương ngân hàng |

---

## 3. Quy tắc Nghiệp vụ Cốt lõi (Business Rules)
1. **BR-PAYROLL-01 (Kiểm soát Ngân sách Quỹ lương - Budget Checking):** Mỗi dòng chi tiết lương `PayrollDetail` bắt buộc liên kết với một `BudgetPeriodID` (Quỹ lương phòng ban). Hệ thống tự động kiểm tra `BudgetCheckStatus = 'PASSED'` trước khi cho phép trình duyệt.
2. **BR-PAYROLL-02 (Tự động Đọc Số thành Chữ):** Hệ thống tự động chuyển đổi `TotalAmount` thành văn bản tiếng Việt chuẩn (`TotalAmountText`) để in phiếu chi và lưu trữ kiểm toán.
3. **BR-PAYROLL-03 (Tự động Trừ Quỹ khi Duyệt):** Khi CFO duyệt đợt chi lương, `payroll-budget-commit.executor` tự động kích hoạt trừ số tiền tương ứng vào ngân sách nhân sự.
