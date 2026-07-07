# THIẾT KẾ CƠ SỞ DỮ LIỆU: MODULE NGÂN SÁCH & CHI PHÍ (BUDGET & EXPENSE)
*Trạng thái: Approved*
*Kiến trúc thiết kế: ERP Core Finance (Ledger-based, SCD, Full Denormalization)*

---

## 1. NHÓM BẢNG MASTER DATA (DANH MỤC & CẤU HÌNH)

### 1.1. `Budget` (Danh mục Quỹ)
Định nghĩa các quỹ cố định của doanh nghiệp và thiết lập cấu hình thừa kế.
- `ID` (PK)
- `Code` (Varchar): Mã quỹ (VD: MKT_OP)
- `Name` (Varchar): Tên quỹ (VD: Quỹ Vận hành Marketing)
- `DefaultBudgetManagerID` (FK): Người quản lý quỹ mặc định (User).
- `DefaultOverBudgetPolicy` (Enum): Chính sách mặc định (`HARD_BLOCK`, `REQUIRE_MANAGER_APPROVAL`, `ALLOW_ALL`).
- `IsActive` (Boolean)

### 1.2. `BudgetOwner` (Lịch sử Sở hữu P&L - SCD Type 2)
Quản lý sự thay đổi chủ sở hữu của quỹ theo thời gian để không làm gãy báo cáo lịch sử.
- `ID` (PK)
- `BudgetID` (FK)
- `OwnerDepartmentID` (FK): Phòng ban sở hữu thực tế trong giai đoạn này.
- `StartDate` (Date): Ngày bắt đầu hiệu lực.
- `EndDate` (Date): Ngày kết thúc hiệu lực (Null nếu đang active).

### 1.3. `BudgetApprovalTree` (Phân quyền & Định tuyến - ACL)
Giải quyết bài toán Shared Service (Phân quyền xài chéo quỹ).
- `ID` (PK)
- `BudgetID` (FK): Quỹ nào được phép xài?
- `ExecutingDepartmentID` (FK): Phòng ban nào được quyền thao tác rút tiền?
- `ApprovalTreeID` (FK): Định tuyến tự động chạy theo cây phê duyệt nào?
- `StartDate` (Date), `EndDate` (Date)

---

## 2. NHÓM BẢNG VẬN HÀNH (OPERATIONS)

### 2.1. `BudgetPeriod` (Kỳ Ngân Sách - Vỏ bọc)
Phiên bản của Quỹ trong một kỳ thời gian nhất định (Quý/Năm).
- `ID` (PK)
- `BudgetID` (FK)
- `PeriodID` (FK): Trỏ về bảng quản lý Kỳ.
- `BeginDate`, `EndDate` (Date): Ngày hiệu lực sử dụng ngân sách thực tế. Mặc định lấy từ `BeginDate`/`EndDate` của Period nhưng có thể ghi đè (Override). Việc ngân sách còn thời hạn sử dụng hay không sẽ dựa vào 2 trường này để hiển thị cho các bộ phận sử dụng.
- `AllocatedAmount` (Decimal): Tổng ngân sách được cấp ban đầu cho cả kỳ.
- `EncumberedAmount` (Decimal): Tiền đang bị giữ chỗ (Tờ trình đang trình ký).
- `ExpendedAmount` (Decimal): Tiền đã thực chi.
- `BudgetManagerID` (FK): Override từ Budget.
- `OverBudgetPolicy` (Enum): Override từ Budget.
- `Status` (Enum): `DRAFT`, `OPEN`, `FROZEN`, `CLOSED`.

### 2.2. `BudgetPeriodDetail` (Phân bổ theo Hạng mục chi phí)
Bảng dùng để lập kế hoạch (Plan) chi tiết xem quỹ này được chia cho các mã chi phí nào (Phục vụ báo cáo phân tích, KHÔNG dùng để lưu vết +/- giao dịch nhằm tránh tình trạng nghẽn cổ chai - Deadlock DB khi có quá nhiều giao dịch).
- `ID` (PK)
- `BudgetPeriodID` (FK)
- `ExpenseID` (FK): Mã hạng mục chi phí (Leaf node).
- `AllocatedAmount` (Decimal): Ngân sách được phân bổ cho hạng mục này.

---

## 3. NHÓM BẢNG CHỨNG TỪ (SOURCE DOCUMENTS)

### 3.1. `BudgetTransfer` & `BudgetTransferDetail` (Phiếu Điều chuyển)
**BudgetTransfer:**
- `ID` (PK)
- `Code`, `Title` (Varchar)
- `WorkflowStatus` (Varchar): Trạng thái duyệt.
- `CreatedBy`, `CreatedAt`

**BudgetTransferDetail:**
- `ID` (PK)
- `BudgetTransferID` (FK)
- `FromBudgetPeriodDetailID` (FK): Rút từ Quỹ A, Mã chi phí X.
- `ToBudgetPeriodDetailID` (FK): Bơm vào Quỹ B, Mã chi phí Y.
- `Amount` (Decimal): Số tiền điều chuyển (Chỉ 1 cột để đảm bảo tính bảo toàn).

### 3.2. `BudgetChange` & `BudgetChangeDetail` (Phiếu Điều chỉnh)
**BudgetChange:**
- `ID` (PK)
- `Code`, `Title` (Varchar)
- `ChangeType` (Enum): `BUDGET_ADJUSTMENT` (Cắt/Giảm), `PLAN_ADJUSTMENT` (Bơm thêm).
- `WorkflowStatus` (Varchar)

**BudgetChangeDetail:**
- `ID` (PK)
- `BudgetChangeID` (FK)
- `BudgetPeriodDetailID` (FK)
- `Amount` (Decimal): Số tiền điều chỉnh (+ hoặc -).
- `ReferenceTransaction` (Varchar): Mã giao dịch liên quan (User tự điền).

---

## 4. NHÓM BẢNG SỔ CÁI (LEDGERS) - LÕI CỦA BÁO CÁO BI

### 4.1. `BudgetTransaction` (Sổ Phụ Ngân Sách - Sub-Ledger)
Chuyên dùng để audit nghiệp vụ nội bộ của Budget (VD: Giữ chỗ - HOLD tiền khi nộp tờ trình, Hoàn tiền khi bị Reject). Bảng này giúp cách ly các giao dịch "nháp" để giảm tải cho Sổ cái tổng.
- `ID` (PK)
- `BudgetPeriodID` (FK): Trỏ về Kỳ ngân sách tổng để cộng trừ tiền.
- `Amount` (Decimal): Số tiền giao dịch (+/-).
- `Status` (Enum): `HOLD` (Giữ chỗ), `COMMITTED` (Đã chi/Chính thức), `CANCELLED` (Hủy/Đảo).
- `BudgetOwnerID` (FK): "Ảnh chụp" chủ sở hữu P&L lúc giao dịch (SCD).
- `ExecutingDepartmentID` (FK): Phòng ban tạo giao dịch.
- `TransactionTypeID` (FK): Trỏ về danh mục `TransactionType`.
- `ReferenceID` (Varchar): ID của chứng từ gốc.
- `TransactionDate` (DateTime)

### 4.2. `ExpenseTransaction` (Sổ Cái Chi Phí - P&L Actuals)
"Phễu hứng" mọi khoản thực chi từ toàn bộ hệ thống (Payment, Claim). Phục vụ báo cáo "Tiêu tiền vào việc gì".
- `ID` (PK)
- `TransactionDate` (DateTime)
- `Amount` (Decimal): Số tiền thực chi.
- `BudgetOwnerID` (FK): Chủ sở hữu chịu chi phí (Dùng để JOIN mượt mà với Sổ ngân sách làm báo cáo Budget vs Actuals).
- `ExecutingDepartmentID` (FK): Người trực tiếp xài tiền.
- `ExpenseID` (FK): Mã chi phí gốc (Leaf node).
- `ExpenseSubCategoryID` (FK): Chuẩn hóa ngược (Gom nhóm cấp 2).
- `ExpenseCategoryID` (FK): Chuẩn hóa ngược (Gom nhóm cấp 1).
- `TransactionTypeID` (FK): Trỏ về bảng `TransactionType` (VD: Thanh toán, Điều chỉnh ngân sách...). *(Lưu ý: Loại "Tạm ứng" KHÔNG được ghi vào đây).*
- `ReferenceID` (Varchar): Trỏ về ID Tờ trình gốc.
- `ReferenceDetailID` (Varchar): Trỏ về ID dòng Detail của tờ trình.
- `Status` (Enum): `POSTED` (Ghi sổ), `REVERSED` (Bút toán đảo).
