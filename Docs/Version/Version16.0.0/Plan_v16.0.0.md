# Kế hoạch Triển khai (Phase 2: Budget)

Mục tiêu của Phase này là xây dựng hoàn chỉnh Core Hệ thống Ngân sách theo đúng tài liệu thiết kế (Budget_Requirement, Budget_Backend, Reuirement_Approved), bao gồm: Sổ cái (Ledger), Cơ chế Rổ tiền (Encumbrance Accounting), và 4 hàm Core xử lý đồng thời (Concurrency) bằng Pessimistic Lock.

## 1. Database Architecture (Tầng Database)
Thêm các Entity mới vào `backend/src/entities/budget/`:

### [NEW] `Budget.entity.ts`
Chứa thông tin gốc của quỹ (`BudgetCode`, `BudgetName`, `DefaultBudgetManagerID`, `DefaultOverBudgetPolicy`).

### [NEW] `BudgetPeriod.entity.ts`
Chứa ma trận Kỳ × Quỹ. Bao gồm 4 rổ tiền:
- `AllocatedAmount`: Số tiền được cấp.
- `AdjustmentAmount`: Số tiền điều chỉnh.
- `EncumberedAmount`: Số tiền đang bị giữ chỗ (Hold).
- `ExpendedAmount`: Số tiền thực chi (Committed).

### [NEW] `BudgetTransaction.entity.ts` (Sổ cái Ngân sách)
Bảng Append-only lưu vết mọi biến động ngân sách. Các cột chính: `BudgetPeriodID`, `Amount`, `Calculation` (+/-), `Status` (HOLD/COMMITTED/CANCELLED), `BudgetOwnerID` (Snapshot), `ExecutingDepartmentID`.

### [NEW] `ExpenseTransaction.entity.ts` (Sổ cái Chi phí)
Bảng Denormalized phục vụ báo cáo P&L siêu tốc. Lưu 3 cấp: `ExpenseID`, `ExpenseSubCategoryID`, `ExpenseCategoryID`.

### [NEW] `BudgetOwner.entity.ts` & `BudgetApprovalTree.entity.ts`
Lưu trữ quyền sở hữu theo lịch sử (SCD Type 2) và map ma trận phân quyền sử dụng quỹ (Shared Service).

---

## 2. Backend Services (Tầng Logic)

### [NEW] `budget-transaction.service.ts`
Xây dựng 4 hàm sống còn, chạy trong DB Transaction với `pessimistic_write` lock:
1. `holdFund(amount)`: Tăng `EncumberedAmount`. Ghi sổ cái `HOLD`.
2. `commitFund(amount)`: Trừ `EncumberedAmount`, cộng `ExpendedAmount`. Chuyển sổ cái thành `COMMITTED`.
3. `cancelFund(amount)`: Trừ `EncumberedAmount`. Chuyển sổ cái thành `CANCELLED`.
4. `adjustFund(amount)`: Tăng/giảm `AdjustmentAmount`. Ghi sổ cái `COMMITTED`.

### [NEW] `over-budget-policy.service.ts`
Xử lý các chiến lược: `HARD_BLOCK`, `REQUIRE_MANAGER_APPROVAL`, `ALLOW_ALL` khi `amount` > `Available`.

### [NEW] `budget.controller.ts` & `budget.module.ts`
Mở các REST APIs cho Frontend gọi (CRUD Budget, Period, Lấy số dư khả dụng, Tích hợp Transfer).

---

## 3. Frontend UI (Tầng Giao diện)
Dựa trên Ant Design:
- **Budget Matrix UI:** Bảng tổng hợp các Quỹ × Kỳ, hiển thị 4 rổ tiền kèm Progress Bar màu sắc (Available / Encumbered / Expended).
- **Detail Dashboard:** Sổ phụ hiển thị lịch sử biến động (BudgetTransaction) của một `BudgetPeriod` cụ thể.
- **Budget Transfer UI:** Dual Panel (Trái: Bên giao / Phải: Bên nhận) để lập phiếu điều chuyển ngân sách.

## 4. Verification Plan
1. **Unit Test / Integration Test:** Giả lập 10 requests cùng `holdFund` đồng thời để kiểm tra Pessimistic Lock có ngăn chặn Race Condition gây âm quỹ hay không.
2. **Logic Check:** Viết Job `reconcile()` tự động sum Sổ cái so sánh với Rổ tiền trên `BudgetPeriod` xem có lệch 1 đồng nào không.
3. **Manual Testing:** Thao tác trên giao diện Frontend để Verify luồng Transfer và xem dữ liệu Render đúng số dư khả dụng.
