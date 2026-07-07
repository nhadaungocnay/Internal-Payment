# Mục tiêu (Goal)

Phát triển module `BudgetDepartment` để tách biệt hoàn toàn **Quyền sở hữu Ngân sách (BudgetOwner)** và **Quyền sử dụng Ngân sách (BudgetDepartment)**.

Đây là bản nâng cấp quan trọng của tính năng kiểm soát phân bổ ngân sách theo mô hình Shared Services và ma trận. Tất cả các hành vi sử dụng quỹ (như lập tờ trình Request, Advance) đều phải đi qua chốt chặn validation của bảng `BudgetDepartment` dựa theo bộ phận (Department) được chọn trên form thay vì bộ phận của User đăng nhập.

## User Review Required
> [!IMPORTANT]
> Đây là thay đổi cốt lõi ảnh hưởng trực tiếp đến DB Schema và API Validation. 
> Việc cấp quyền tiêu tiền từ giờ sẽ được Admin thiết lập thông qua `BudgetDepartment`. Nếu một bộ phận không được thêm vào bảng này thì sẽ không thấy/không chọn được quỹ để tiêu, bất kể họ có là BudgetOwner hay không.

## Đề xuất Kế hoạch (Proposed Changes)

---

### 1. Database Schema
#### [NEW] [BudgetDepartment.entity.ts](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/backend/src/entities/budget/BudgetDepartment.entity.ts)
Tạo mới Entity `BudgetDepartment` kế thừa `BaseEntity`. 
**Các trường (Fields):**
- `PrimaryKey` (uuid)
- `BudgetID` (uuid): Liên kết tới bảng Budget.
- `DepartmentID` (uuid): Liên kết tới bảng Department.
- `Active` (boolean): Trạng thái hoạt động, mặc định `true`.
- `StartDate` (date): Ngày bắt đầu có hiệu lực, mặc định là ngày tạo.
- `EndDate` (date): Ngày kết thúc, mặc định là `2099-12-31`.

#### [MODIFY] [Budget.entity.ts](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/backend/src/entities/budget/Budget.entity.ts)
Thêm quan hệ One-to-Many tới `BudgetDepartment`.

---

### 2. Backend Logic & API
#### [NEW] [budget-department.dto.ts](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/backend/src/modules/budget/dto/budget-department.dto.ts)
- `CreateBudgetDepartmentDto`: Chứa BudgetID, DepartmentID.
- `UpdateBudgetDepartmentDto`: Cho phép điều chỉnh Active, StartDate, EndDate.

#### [NEW] [budget-department.service.ts](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/backend/src/modules/budget/services/budget-department.service.ts)
- Hàm CRUD cơ bản cho BudgetDepartment.
- Logic Trigger: Trong hàm Update, nếu nhận được yêu cầu đổi `Active = false`, hệ thống tự động gán `EndDate = Ngày hiện tại`.
- Hàm `findAllowedBudgets(departmentId)`: Lấy danh sách quỹ mà bộ phận này được phép dùng (kiểm tra `Active = true` và `Ngày hiện tại nằm giữa StartDate & EndDate`).

#### [NEW] [budget-department.controller.ts](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/backend/src/modules/budget/controllers/budget-department.controller.ts)
- Cung cấp Endpoints cho Frontend gọi tới Service để Admin cấp quyền.
- Endpoint riêng `GET /budget-department/allowed/:departmentId` để UI form (Request) gọi lấy danh sách quỹ lọc theo bộ phận được chọn.

#### [MODIFY] [budget.module.ts](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/backend/src/modules/budget/budget.module.ts)
Thêm `BudgetDepartment` vào imports TypeOrmModule và khai báo Controller, Service mới.

---

### 3. Cập nhật Tài liệu & Thiết kế (_workspace)
#### [MODIFY] [db_schema_draft.md](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/_workspace/db_schema_draft.md)
Thêm bảng thiết kế `BudgetDepartment` vào tài liệu.

#### [MODIFY] [Plan_v1.2.0.md](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/_workspace/InternalPaymentSystemVersion/Version1.2.0/Plan_v1.2.0.md)
Lưu trữ Kế hoạch triển khai (bản copy của file này) vào thư mục version 1.2.0 theo quy tắc.

## Verification Plan
### Automated Tests
1. Unit test logic khi `Active = false` thì `EndDate` đổi thành hôm nay.
2. Unit test hàm get allowed budgets đảm bảo date filter hoạt động đúng (`2099-12-31`).

### Manual Verification
1. Gọi API tạo `BudgetDepartment` thành công.
2. Gọi API Disable (`Active = false`) và kiểm tra DB xem `EndDate` có tự động lùi về hôm nay không.
3. Chạy lệnh `npm run start:dev` kiểm tra lỗi khởi động NestJS.
