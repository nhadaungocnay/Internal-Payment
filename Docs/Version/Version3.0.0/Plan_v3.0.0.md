# KẾ HOẠCH TRIỂN KHAI V3.0.0 (Budget Engine - Lõi Kế toán)

- **Role:** Backend Engineer
- **Mục tiêu:** Xây dựng Module Budget xử lý nghiệp vụ giữ chỗ và giải ngân ngân sách thông qua bảng Audit `BudgetTransaction`.

## Các công việc:
1. Dùng Nest CLI tạo `BudgetModule`.
2. Viết `BudgetService` chứa các thuật toán:
   - `checkAvailability(budgetPeriodId, amount)` (Check ngân sách dựa trên số dư thực tế `BudgetAmountRemaining`)
   - `reserveFund(budgetPeriodId, referenceId, amount)` (Sinh Transaction `HOLD` và trừ tiền ngay trên `BudgetPeriod`)
   - `commitFund(transactionId)` (Đổi trạng thái thành `SPENT`)
   - `cancelFund(transactionId)` (Chuyển thành `REFUND`, cộng hoàn tiền vào `BudgetPeriod`)
3. Mở các endpoint RESTful để test các chức năng giữ chỗ ngân sách này.
