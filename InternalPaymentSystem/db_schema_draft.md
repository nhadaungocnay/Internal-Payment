# Database Schema Draft

## Phase 0: Core System Foundation
- Đã khởi tạo các Entity Core: `User`, `Role`, `UserRole`, `ModelAccess`, `AppMenu`, `SystemConfig`, `Attachment`, `Notification`, `AuditLog`, `JobSchedule`.
- Setup Better-SQLite3 cho môi trường dev.

## Phase 1: Master Data
- Đã khởi tạo các Entity Master Data: `Department`, `Employee` (có `PositionID` FK → ApprovalPosition).
- Đã khởi tạo các Entity Cấu trúc phê duyệt: `ApprovalPosition`, `ApprovalTree`, `ApprovalDetail`, `ApprovalDelegation`.

### Phase 1 — Nâng cấp v2.0.0: Module Approval Tree
- **`ApprovalTree` (Nâng cấp)**: Bổ sung cột `ApprovalType` (ANY/ALL/VOTE/ORG), `ApprovalTreeType` (DEPARTMENT/ACCOUNTING_COST), `Version` (int, auto-increment), `VoteThreshold` (int, nullable), `IsTemplate` (boolean), `Description` (nvarchar). Giữ nguyên cột `Nodes` JSON cho UI render.
- **`ApprovalDetail` [NEW]**: Bảng chi tiết bậc duyệt (Materialized từ Nodes JSON). Gồm: `ApprovalTreeID` (FK), `Priority` (int, bước nhảy +10), `Limit` (decimal, 0 = không giới hạn), `ApproverType` (EMPLOYEE/POSITION), `ApproverID` (FK → Employee), `PositionID` (FK → ApprovalPosition), `ApproverName` (snapshot), `MaxWaitHours` (int, nullable cho Escalation Rule).
- **Kiến trúc Hybrid**: JSON cho UI + Relational cho Workflow Engine. Sync 2 chiều tại thời điểm Lưu cây.
- **4 Loại Phê duyệt**: `ORG` (chạy theo Priority + Limit), `ANY` (1 người duyệt), `ALL` (tất cả duyệt), `VOTE` (ngưỡng X/N).
- Đã khởi tạo các Entity Chi phí & Sản phẩm: `ExpenseCategory`, `ExpenseSubCategory`, `Expense`, `ProductCategory`, `ProductSubCategory`, `Product`, `Unit`, `ProductUnit`.

### 2. Module Budget (Phase 2)
- Hệ thống quản lý ngân sách cốt lõi với cấu trúc 3 rổ tiền: `AllocatedAmount`, `EncumberedAmount` (Hold), `ExpendedAmount` (Commit).
- Các Entity đã khởi tạo: `Budget`, `Period`, `BudgetPeriod` (Ma trận quỹ x kỳ), `BudgetTransaction` (Sổ phụ), `BudgetTransfer`, `BudgetTransferDetail`, `BudgetChange`, `BudgetChangeDetail`, `ExpenseTransaction` (Sổ cái chi phí OLAP).
- ### Bảng Phân Quyền/Lịch Sử Cốt Lõi
- **BudgetOwner**: Ghi nhận thời gian hiệu lực sở hữu/quản lý Ngân sách (`BudgetID`, `DepartmentID`, `StartDate`, `EndDate`). *Lưu ý: KHÔNG có cột `ApprovalTreeID` — cây duyệt được quản lý qua bảng `BudgetApprovalTree` riêng.*
- **BudgetDepartment**: Ghi nhận quyền sử dụng Ngân sách của các bộ phận khác (`BudgetID`, `DepartmentID`, `Active`, `StartDate`, `EndDate`).
- **BudgetApprovalTree**: Ghi nhận các Cây phê duyệt được liên kết với Ngân sách (`BudgetID`, `ApprovalTreeID`). *Lưu ý: Đã loại bỏ cột `ExecutingDepartmentID` theo thiết kế mới để hỗ trợ triết lý "Người tạo được thả cửa chọn Cây duyệt - Người duyệt chịu trách nhiệm".*
- **ExpenseTransaction** [NEW]: Sổ cái chi phí OLAP (`ExpenseID`, `ExpenseSubCategoryID`, `ExpenseCategoryID`, `BudgetOwnerID`, `ExecutingDepartmentID`, `Amount`, `ReferenceID`, `Status`, `TransactionDate`).
- Tất cả khóa ngoại và trường tiền tệ (`decimal(18,3)`) đã được setup đầy đủ.
- Đã update `TypeOrmModule` tại `app.module.ts`.

### 3. Module Transaction Core (Phase 3)
- **`Transaction`**: Cấu trúc Node gốc đại diện cho 1 bộ hồ sơ. Lưu trữ `Code`, `StatusID` (chỉ trạng thái Workflow hiện tại), `WorkflowID`, `TransactionTypeID`, `ApprovalResult` (kết quả phê duyệt bước hiện tại), `CostApprovalTreeID` (cây duyệt kế toán).
- **`TransactionType` & `TransactionTypeCategory`**: Phân loại giao dịch (VD: Tờ trình, Tạm ứng, Thanh toán).
- **`TransactionLink`**: Mối quan hệ n-n giữa các TransactionNode (VD: Thanh toán reference tới Tờ trình).

### 4. Module Workflow (Phase 4)
- **`Workflow`**: Lưu định nghĩa quy trình.
- **`WorkflowStatus`**: Các trạng thái (Node) trong quy trình.
- **`WorkflowStatusTransition`**: Các bước chuyển trạng thái (Edge). Có trường `PropertiesJSON` để lưu cấu hình Post Function/Validator.
- **`WorkflowHistory`**: Ghi log lịch sử phê duyệt (Immutable). Đã loại bỏ ràng buộc khóa ngoại cứng ở database (`createForeignKeyConstraints: false`) để tránh lỗi khi sửa/xóa Status/Transition đang chạy. Bổ sung các trường Snapshot dạng text: `TransitionName` (nvarchar), `FromStatusName` (nvarchar), `ToStatusName` (nvarchar) để lưu trữ vĩnh viễn dữ liệu lịch sử.
- **`WorkflowScriptRegistry`**: Lưu script chạy Sandbox.
- **`WorkflowPropertyDictionary`**: Từ điển các properties cấu hình workflow.
- **`StatusCategory` [NEW]**: Bảng danh mục màu sắc và phân loại trạng thái (`id`, `CategoryCode`, `CategoryName`, `BackgroundColor`, `BorderColor`, `TextColor`, `Active`).
- Cập nhật bảng **`Status`**: Thêm trường `CategoryID` liên kết Nhiều-Một tới `StatusCategory` để định nghĩa màu sắc và phân nhóm động cho trạng thái hiển thị trên Canvas.

### 5. Module Request (Phase 5)
- **`Request`**: Quản lý thông tin Tờ trình mua sắm/thanh toán.
  - Các trường chính: `Title`, `RequesterID`, `DepartmentID`, `BudgetPeriodID`, `ApprovalTreeID`, `BuyerID`, `TemplateID`.
  - Liên kết: Nằm trong một `TransactionNode` (để Workflow quản lý), thuộc về `Department`, `BudgetPeriod`, `ApprovalTree`.
  - Quản lý số tiền: `TotalAmount` (Tổng tiền đề nghị), `TotalAmountPaid` (Đã thanh toán), `TotalAmountRemaining` (Còn lại).
- **`RequestDetail`**: Chi tiết tờ trình.
  - Liên kết: Thuộc về `Request`.
  - Liên kết danh mục: `ProductID`, `ExpenseID`, `UnitID`.
  - Số lượng & Đơn giá: `Price`, `Quantity`, `Amount` (Thành tiền = Price * Quantity), `QuantityRemaining`.
- **`RequestTemplate`**: Mẫu tờ trình tạo sẵn (dành cho các khoản chi cố định).
  - Các trường: `TemplateCode`, `TemplateName`, `BudgetPeriodID`, `ApprovalTreeID`.
- **`RequestTemplateDetail`**: Chi tiết mẫu tờ trình.
  - Các trường: `TemplateID`, `ProductID`, `ExpenseID`, `DefaultPrice`, `DefaultQuantity`.

### 6. Module Advance Payment & Payment (Phase 6)
- **`Advance`**: Lưu thông tin phiếu tạm ứng. Gồm `AdvanceAmount` (số tiền tạm ứng), `ClearingAmount` (số tiền đã hoàn ứng), `RemainingClearingAmount`.
- **`AdvanceDetail`**: Chi tiết hạng mục tạm ứng.
- **`Payment`**: Phiếu thanh toán/Hoàn ứng. Gồm `TotalAmount` (Tổng tiền đề nghị), `AccountantTotalAmount` (Tổng tiền kế toán duyệt), và `AdvanceClearingTransaction` (đánh dấu giao dịch có cấn trừ). Tham chiếu tới `Request` và chứa `ClearingAdvances` (mảng ID các phiếu tạm ứng cần cấn trừ).
- **`PaymentDetail`**: Chi tiết phiếu thanh toán. Lưu `EmployeeAmount` và `AccountantAmount`.
- **`AdvancePayment`** (Bảng trung gian): Map quan hệ cấn trừ giữa `Payment` và `Advance`.
- **`AccountingCategoryApprover`**: Setup người duyệt chuyên môn kế toán.
