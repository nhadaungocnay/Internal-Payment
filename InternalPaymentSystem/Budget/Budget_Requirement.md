# YÊU CẦU CHI TIẾT: MODULE BUDGET (NGÂN SÁCH)
*Author: Business Analyst*
*Dự án: Internal Payment System (New Version)*
*Ngày: 2026-06-22*

---

## 1. MỤC TIÊU MODULE
Quản lý toàn bộ vòng đời ngân sách: Cấp phát (Allocate) → Giữ chỗ (Encumber/Hold) → Thực chi (Expend/Commit) → Hoàn trả (Cancel/Refund). Đảm bảo mỗi đồng tiền đều được theo dõi qua Sổ cái (Ledger) và không bao giờ bị chi vượt mà không có kiểm soát.

---

## 2. YÊU CẦU CHỨC NĂNG

### FR-BDG-01: Quản lý Ngân sách (Budget)
- CRUD Budget: `BudgetCode`, `BudgetName`, `Description`.
- Mỗi Budget có 2 trường cấu hình mặc định:
  - `DefaultBudgetManagerID` → Người quản lý ngân sách (FK → Employee).
  - `DefaultOverBudgetPolicy` → Chính sách vượt ngân sách mặc định (`HARD_BLOCK` | `REQUIRE_MANAGER_APPROVAL` | `ALLOW_ALL`).

### FR-BDG-02: Quản lý Kỳ (Period)
- CRUD Period: `PeriodCode`, `PeriodName`, `BeginDate`, `EndDate`.
- Kỳ có thể là Tháng, Quý, hoặc Năm.

### FR-BDG-03: Kỳ Ngân sách (BudgetPeriod) — 4 Rổ tiền (Buckets)
- Bảng giao giữa Budget và Period. Mỗi dòng đại diện cho 1 quỹ tiền trong 1 kỳ.
- **4 Rổ tiền bắt buộc:**
  - `AllocatedAmount` (Ngân sách được cấp ban đầu — CFO nhập, không đổi).
  - `AdjustmentAmount` (Ngân sách điều chỉnh kế hoạch — Số tiền tăng/giảm sau khi có quyết định bổ sung).
  - `EncumberedAmount` (Ngân sách đang giữ chỗ — Tờ trình chờ duyệt).
  - `ExpendedAmount` (Ngân sách đã thực chi — KT đã duyệt thanh toán).
- **Công thức:** `Available = AllocatedAmount + AdjustmentAmount - EncumberedAmount - ExpendedAmount`.
- Kế thừa cấu hình: Khi tạo BudgetPeriod, tự copy `BudgetManagerID` và `OverBudgetPolicy` từ Budget gốc. Đồng thời lấy `BeginDate` và `EndDate` từ Period làm mặc định (có thể Override để giới hạn thời gian hẹp hơn). Thời hạn sử dụng ngân sách sẽ tính theo 2 trường Date này. Admin được phép Override cho từng kỳ.
- Frontend: Hiển thị danh sách Phân bổ dưới dạng DataGrid thông thường. Mỗi dòng đại diện cho 1 Quỹ trong 1 Kỳ. Có các cột hiển thị Số tiền Phân bổ, Khả dụng, Giữ chỗ, Thực chi và Ngày bắt đầu, Ngày kết thúc hiệu lực.

### FR-BDG-04: Sổ cái Ngân sách (BudgetTransaction)
- Mỗi thao tác Hold/Commit/Cancel đều sinh 1 dòng trong Sổ cái.
- Trường `Status`: `HOLD` → `COMMITTED` hoặc `CANCELLED`.
- Trường `Calculation`: `+` (Tăng ngân sách) hoặc `-` (Trừ ngân sách).
- Ghi nhận `BudgetOwnerID` (Snapshot chủ sở hữu tại thời điểm giao dịch) và `ExecutingDepartmentID` (Phòng ban người tạo tờ trình).
- **Append-Only:** TUYỆT ĐỐI không UPDATE/DELETE dòng đã ghi. Mọi điều chỉnh đều INSERT bản ghi mới.

### FR-BDG-05: 4 Hàm Budget Core (ACID)
Cả 4 hàm đều PHẢI chạy trong DB Transaction với Pessimistic Write Lock trên BudgetPeriod.

| Hàm | Trigger | Tác động AdjustmentAmount | Tác động EncumberedAmount | Tác động ExpendedAmount |
|---|---|---|---|---|
| `holdFund(amount)` | Submit Request/Advance | (không đổi) | += amount | (không đổi) |
| `commitFund(amount)` | Payment Approved / Expense Adj | (không đổi) | -= amount | += amount |
| `cancelFund(amount)` | Request Rejected / Force Close | (không đổi) | -= amount | (không đổi) |
| `adjustFund(amount)` | Budget Change / Transfer Approved | += amount | (không đổi) | (không đổi) |

### FR-BDG-06: OverBudget Policy (Kiểm soát vượt ngân sách)
- Khi `holdFund()` phát hiện `amount > Available`:
  - **HARD_BLOCK:** Throw Exception, ngăn Submit. Frontend hiện lỗi "Ngân sách không đủ".
  - **REQUIRE_MANAGER_APPROVAL:** Cho phép Submit, nhưng tự động bẻ lái luồng duyệt sang `BudgetManagerID`.
  - **ALLOW_ALL:** Cho phép Submit bình thường, gửi Email/Notification cảnh báo đến `BudgetManagerID`.

### FR-BDG-07: Quyền sở hữu Ngân sách (BudgetOwner — Hybrid SCD)
- Bảng `BudgetOwner` lưu: `BudgetID`, `DepartmentID`, `StartDate`, `EndDate` (Đã tách `ApprovalTreeID` sang `BudgetApprovalTree`).
- Khi Submit tờ trình, hệ thống dò tìm BudgetOwner có hiệu lực tại thời điểm đó → Lưu `BudgetOwnerID` vào Sổ cái (Snapshot).
- Cho phép thay đổi chủ sở hữu theo thời gian mà không ảnh hưởng báo cáo quá khứ.

### FR-BDG-07.5: Cây phê duyệt Ngân sách (BudgetApprovalTree)
- Lưu trữ cấu hình: `BudgetID`, `ExecutingDepartmentID`, `ApprovalTreeID`.
- Áp dụng khi Submit tờ trình: Từ Quỹ (`BudgetID`) và Phòng ban tạo tờ trình (`ExecutingDepartmentID`), hệ thống xác định chính xác `ApprovalTreeID` sẽ chạy.
- Hỗ trợ kế thừa: Nếu không tìm thấy cấu hình riêng lẻ, sẽ fallback về cây duyệt mặc định của hệ thống hoặc cấp cha.

### FR-BDG-08: Phân quyền sử dụng Ngân sách (BudgetDepartment & Shared Service)
- Bảng `BudgetDepartment` thiết lập quyền Sử dụng: `BudgetID` ↔ `DepartmentID` (Phòng ban được phép dùng quỹ). Có `Active`, `StartDate` và `EndDate`.
- Khi NV làm tờ trình và chọn một "Bộ phận" trên form, hệ thống CHỈ hiển thị danh sách Quỹ mà **Bộ phận được chọn trên form** được phép sử dụng (dựa vào bảng `BudgetDepartment` thoả điều kiện hiệu lực).
- Bắt buộc đi qua bước check `BudgetDepartment` để xác định quyền tiêu quỹ, bất kể quỹ đó có thuộc sở hữu (BudgetOwner) của bộ phận đó hay không.

### FR-BDG-09: Điều chuyển Ngân sách (BudgetTransfer)
- Header: `Title`, `TransactionID`, ngày tạo.
- Detail: `FromBudgetPeriodID`, `FromExpenseID`, `Amount`, `ToBudgetPeriodID`, `ToExpenseID`.
- PHẢI đi qua Workflow (Trạng thái DRAFT → PENDING → APPROVED).
- Chỉ khi APPROVED, Post-Function mới gọi hàm `adjustFund(-amount)` cho Quỹ Cho và `adjustFund(+amount)` cho Quỹ Nhận. Hàm này sẽ tự động sinh **2 bút toán đối ứng** trong Sổ cái Ngân sách (Dòng âm bên giao + Dòng dương bên nhận) và tác động lên `AdjustmentAmount`.
- Số dư **ĐÓNG BĂNG** khi phiếu đang DRAFT/PENDING.

### FR-BDG-10: Điều chỉnh Ngân sách (BudgetChange)
- 2 loại: Điều chỉnh Ngân sách (tăng/giảm) và Điều chỉnh Kế hoạch (bổ sung quỹ cho chiến dịch).
- PHẢI đi qua Workflow.
- Post-Function khi APPROVED: Gọi hàm `adjustFund(amount)` (Cộng nếu cấp thêm, Trừ nếu cắt giảm). Hàm tự động cập nhật `AdjustmentAmount` trên BudgetPeriod + Ghi 1 dòng BudgetTransaction.

### FR-BDG-10.5: Bút toán Điều chỉnh Chi phí (Expense Adjustment)
- Xử lý các khoản phát sinh ngoài tờ trình (VD: Khấu hao tài sản, Phạt, Hoàn tiền thừa).
- Tác động trực tiếp vào rổ Thực chi (`ExpendedAmount`) thay vì Kế hoạch (`AdjustmentAmount`).
- Post-Function khi APPROVED: Gọi hàm `commitFund(amount)` (Cộng nếu là chi phí, Trừ nếu là hoàn tiền). Ghi nhận vào Sổ cái Ngân sách và Sổ cái Chi phí (ExpenseTransaction).

### FR-BDG-10.8: Cơ chế Huỷ phiếu & Bút toán đảo (Reversal Mechanism)
- **Áp dụng:** Khi User có thẩm quyền "Huỷ/Revert" một phiếu Điều chuyển (BudgetTransfer) hoặc Điều chỉnh (BudgetChange) ĐÃ APPROVED.
- **Nguyên tắc Sổ cái:** TUYỆT ĐỐI KHÔNG xóa (DELETE) hoặc sửa (UPDATE) bản ghi cũ trên Sổ cái Ngân sách. Hệ thống sẽ đổi trạng thái phiếu thành `CANCELLED/REVERTED`.
- **Bút toán đảo (Reversal Entry):** Workflow chạy Post-Function gọi lại hàm `adjustFund()` với số tiền **ngược dấu** so với ban đầu. 
  - *Huỷ Điều chuyển:* Gọi `adjustFund(+amount)` cho Quỹ cho (trả lại tiền), và `adjustFund(-amount)` cho Quỹ nhận (rút lại tiền). Sinh 2 bút toán đảo.
- **Kiểm tra số dư khi huỷ (CRITICAL):** Trước khi thu hồi tiền từ Quỹ Nhận, Backend **BẮT BUỘC** phải kiểm tra `Available >= amount_to_revert`. Nếu Quỹ nhận đã lỡ tiêu số tiền đó, hệ thống phải **THROW EXCEPTION** (Báo lỗi: Quỹ nhận không đủ số dư để hoàn trả) và chặn đứng giao dịch huỷ để chống âm quỹ.

### FR-BDG-11: Sổ cái Chi phí (ExpenseTransaction — OLAP)
- Fact Table cho báo cáo P&L. Ghi nhận khi Payment được COMMITTED.
- Khóa chính `id` (BaseEntity). Lưu trữ `ReferenceID` (trỏ về Payment Transaction) và `Status`.
- Denormalize đầy đủ cả 3 cấp chi phí: `ExpenseID`, `ExpenseSubCategoryID`, `ExpenseCategoryID`.
- Ghi nhận `BudgetOwnerID`, `ExecutingDepartmentID`, `Amount`, `TransactionDate`.
- **Nguyên tắc:** Tạm ứng (Advance) TUYỆT ĐỐI không ghi vào Sổ cái chi phí (Vì chưa phát sinh chi phí thực tế).
- **Sửa sai:** Khi hủy thanh toán, sinh Bút toán đảo (Reversal Entry) số tiền Âm. KHÔNG DELETE.

### FR-BDG-12: Reconciliation (Đối soát tự động)
- Background Job chạy 2h sáng hàng ngày.
- So khớp: `SUM(BudgetTransaction WHERE Status = HOLD)` === `BudgetPeriod.EncumberedAmount`.
- So khớp: `SUM(BudgetTransaction WHERE Status = COMMITTED)` === `BudgetPeriod.ExpendedAmount`.
- Nếu lệch → Ghi log cảnh báo + Gửi Email cho Admin.

---

## 3. YÊU CẦU PHI CHỨC NĂNG
- **NFR-BDG-01:** `holdFund()` response < 500ms kể cả khi đang có 10 request đồng thời (Pessimistic Lock phải handle Race Condition).
- **NFR-BDG-02:** Bảng `BudgetTransaction` hỗ trợ Table Partitioning khi > 1 triệu dòng.
- **NFR-BDG-03:** Lock Order cố định (Sort BudgetPeriodID ASC) để tránh Deadlock.
