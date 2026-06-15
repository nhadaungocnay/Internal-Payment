# MODULE: BUDGETING ENGINE (SỔ CÁI NGÂN SÁCH)

## 1. Mục Tiêu (Goal)
Quản lý dòng tiền nội bộ cực kỳ chặt chẽ theo nguyên lý **Encumbrance Accounting**. Nghĩa là không chỉ trừ tiền khi chi thực tế, mà phải "giữ chỗ" (Hold) tiền ngay từ lúc mới lập Tờ trình để tránh việc chi lố quỹ.

## 2. Các Bảng Tham Gia (Entities)
- `Budget`, `Period`, `BudgetPeriod` (Dữ liệu gốc).
- `BudgetTransaction` (Sổ cái chi tiết).
- `BudgetChange`, `BudgetTransfer` (Giao dịch điều chỉnh).

## 3. Tính Năng & API Cần Làm
### 3.1. Hệ thống Trạng thái Kép
Mọi thao tác trừ/cộng tiền vào quỹ phải thông qua bảng `BudgetTransaction` thay vì update thẳng số lượng vào cột `BudgetAmountRemaining`.
Có 3 loại trạng thái dòng tiền:
- **PENDING (Giữ chỗ):** Bị trừ đi khỏi "Số dư khả dụng" nhưng chưa trừ ở "Số dư thực tế". Được sinh ra khi Ticket vừa Submit.
- **COMMITTED (Chính thức):** Trừ thật sự. Sinh ra khi Ticket được Duyệt cuối cùng.
- **CANCELLED (Hoàn lại):** Hủy giữ chỗ. Sinh ra khi Ticket bị Reject.

### 3.2. Chức năng Điều Chuyển (Budget Transfer)
- Chuyển tiền từ Quỹ A (Source) sang Quỹ B (Destination).
- Logic sinh ra 2 dòng `BudgetTransaction`: 1 dòng trừ (-) ở Quỹ A, 1 dòng cộng (+) ở Quỹ B.

### 3.3. API Cung Cấp Cho Sandbox
Module này sẽ cung cấp ra các Wrapper function để Sandbox Engine gọi:
- `budget.reserve(amount, budgetPeriodId)`
- `budget.commit(transactionId)`
- `budget.release(transactionId)`
- `budget.getRemaining(budgetPeriodId)` -> Dùng để check Validator.
