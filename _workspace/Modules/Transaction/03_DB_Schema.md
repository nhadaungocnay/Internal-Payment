# Transaction: Thiết kế Cơ sở Dữ liệu (Database Schema)

## 1. Danh sách 6 Thực thể Database Cốt lõi
- **`Transaction`**: Bảng chính quản lý định danh, mã code duy nhất, người được giao việc hiện tại (`CurrentAssigneeID`), phòng ban, trạng thái luồng và số tiền.
- **`TransactionType`**: Định nghĩa loại giao dịch (`PAYMENT`, `ADVANCE`, `REQUEST`, `PAYROLL`), tiền tố sinh mã và hành vi thanh toán (`PaymentBehavior`).
- **`TransactionTypeCategory`**: Nhóm loại giao dịch.
- **`TransactionLink`**: Liên kết chéo giữa 2 giao dịch (`SourceTransactionID`, `TargetTransactionID`, `LinkType`).
- **`TransactionWatcher`**: Danh sách nhân viên theo dõi giao dịch (`TransactionID`, `EmployeeID`).
- **`TransactionAuditLog`**: Nhật ký kiểm toán mọi biến động trạng thái.

## 2. Chỉ mục Tối ưu
- `CREATE UNIQUE INDEX idx_tx_code ON "Transaction"("Code");`
- `CREATE INDEX idx_tx_assignee ON "Transaction"("CurrentAssigneeID");`
- `CREATE INDEX idx_tx_type ON "Transaction"("TransactionTypeID");`
