# Yêu cầu Đã Phê duyệt (Requirement Approved)

## [2026-06-23] Tính năng Export/Import/Download Template cho Module Budget

### Mục 1.1. Mục tiêu & Phạm vi
**Mục tiêu:** Cho phép người dùng thao tác hàng loạt bằng file Excel (Import/Export/Tải Template) cho 3 danh mục chính thuộc Module Budget.
**Phạm vi áp dụng:**
1. Quản lý Kỳ (Period)
2. Danh sách Quỹ (Budget)
3. Phân bổ Ngân sách theo kỳ (BudgetPeriod)

---

### Mục 1.2. Giải pháp xử lý dữ liệu Khóa ngoại (Foreign Keys) khi Import
Khi Import/Export bằng Excel, người dùng không thể nhớ và không nên thao tác trực tiếp với mã UUID (Khóa chính hệ thống). Do đó, đối với tất cả các trường Khóa ngoại, hệ thống sẽ sử dụng **Mã tự nhiên (Natural Code)** đại diện để người dùng nhập liệu, sau đó Backend sẽ tự động tra cứu (Lookup) và map sang UUID tương ứng.

Cụ thể cấu trúc Template Excel như sau:

#### 1. Bảng Period (Kỳ)
- Bảng này không chứa khóa ngoại.
- Cột trong Excel: `PeriodCode` (Kỳ - dùng để xác định update hay create), `PeriodName`, `BeginDate`, `EndDate`.

#### 2. Bảng Budget (Danh sách Quỹ)
- Khóa ngoại: `DefaultBudgetManagerID` (Người quản lý).
- Cột trong Excel:
  - `BudgetCode` (Mã Quỹ - Unique, dùng để tra cứu Update/Create).
  - `BudgetName` (Tên Quỹ).
  - `Description` (Mô tả).
  - `DefaultBudgetManagerCode` (Sử dụng **Mã nhân viên** thay vì ID để xác định Người quản lý).
  - `DefaultOverBudgetPolicy` (Chính sách vượt ngân sách: `HARD_BLOCK`, `REQUIRE_MANAGER_APPROVAL`, `ALLOW_ALL`).

#### 3. Bảng BudgetPeriod (Ngân sách theo kỳ)
- Khóa ngoại phức tạp: `PeriodID`, `BudgetID`, `BudgetManagerID`.
- Cột trong Excel:
  - `PeriodCode` (**Mã Kỳ** thay vì ID).
  - `BudgetCode` (**Mã Quỹ** thay vì ID).
  - `AllocatedAmount` (Số tiền cấp phát).
  - `BeginDate`, `EndDate` (Ngày hiệu lực, bỏ trống thì lấy theo Kỳ).
  - `BudgetManagerCode` (**Mã nhân viên** quản lý).
  - `OverBudgetPolicy` (Chính sách vượt ngân sách).
- *Lưu ý Import BudgetPeriod:* Vì đây là bảng giao (Junction table), Backend sẽ dùng cặp `[PeriodCode + BudgetCode]` để tra cứu xem đã tồn tại bản ghi chưa. Nếu có rồi thì thực hiện Update (cập nhật số tiền cấp phát/người quản lý), nếu chưa có thì Create.

### Mục 1.3. Yêu cầu đặc biệt: Tải Template Đa Sheet cho BudgetPeriod
Nhằm hỗ trợ người dùng tiện tra cứu các Mã tự nhiên (Natural Code) khi điền dữ liệu, file Excel Template tải về cho bảng **BudgetPeriod** sẽ được thiết kế gồm 4 sheet:
- **Sheet 1 (Template):** Mẫu chuẩn để điền dữ liệu Upload BudgetPeriod (chứa các cột đã nêu ở mục 3).
- **Sheet 2 (Danh mục Period):** Liệt kê danh sách các Kỳ hiện có trong hệ thống (PeriodCode, PeriodName, BeginDate, EndDate) để User copy mã.
- **Sheet 3 (Danh mục Budget):** Liệt kê danh sách các Quỹ hiện có (BudgetCode, BudgetName, DefaultBudgetManagerCode, DefaultOverBudgetPolicy) để User copy mã.
- **Sheet 4 (Danh mục Employee):** Liệt kê danh sách nhân sự (EmployeeCode, EmployeeName) để User copy mã quản lý.

---

## [2026-06-23] Thêm Chức năng Filter cho tất cả các trang (Page)
**Mục tiêu:** Xây dựng một bộ lọc (Filter) linh hoạt và đồng nhất trên toàn bộ các trang danh sách của ứng dụng (Organization, Master Data, Budget...) để giúp người dùng dễ dàng tra cứu dữ liệu.

### 1. Góc nhìn Nghiệp vụ (BA - Business Analyst)
Bộ lọc không chỉ là ô tìm kiếm đơn thuần mà cần phân loại các luồng lọc dữ liệu theo ngữ cảnh:
- **Thanh tìm kiếm chung (Global Search):** Cho phép nhập từ khóa tự do. Hệ thống sẽ tự động tìm kiếm đồng thời trên các trường **Mã (Code)** và **Tên (Name)**.
- **Bộ lọc Trạng thái (Status Filter):** Lọc theo cờ `Active` (Hoạt động) hoặc `Inactive` (Ngừng hoạt động). Mặc định load danh sách sẽ ưu tiên hiển thị `Active`.
- **Bộ lọc Nâng cao (Advanced Filters) đặc thù theo Module:**
  - **Khoảng thời gian (Date Range):** Người dùng chọn "Từ ngày" (From Date) - "Đến ngày" (To Date). Áp dụng cho `BeginDate`, `EndDate` của Kỳ, hoặc Ngày tạo (`CreatedAt`).
  - **Lọc theo Đối tượng tham chiếu (Lookups/Foreign Keys):** Thay vì gõ text, người dùng chọn từ danh sách Dropdown. VD: Lọc theo **Người quản lý** (chọn danh sách Nhân viên), Lọc theo **Kỳ** (chọn danh sách Kỳ).
  - **Lọc theo Dải số (Number Range):** (Nếu có) Lọc theo Số tiền cấp phát `AllocatedAmount` từ giá trị Min đến Max.
  - **Lọc theo Enum/Loại:** VD: Lọc theo chính sách `OverBudgetPolicy` (Chặn cứng / Cần duyệt / Cho phép).
- **UX/UI:** Chức năng Lọc Nâng cao sẽ được đưa vào một **Drawer** (trượt từ phải sang) hoặc **Popover**, giúp màn hình không bị quá tải bởi quá nhiều ô input. Có nút "Xóa bộ lọc" (Clear All) để reset về trạng thái ban đầu.

### 2. Góc nhìn Kiến trúc Cơ sở dữ liệu (DBA - Database Architect)
Việc bổ sung bộ lọc đa chiều yêu cầu Backend phải tối ưu hóa truy vấn để tránh sập DB khi dữ liệu lớn:
- **Xử lý API Query Parameters:** Các tham số lọc được truyền qua URL (ví dụ: `?search=ABC&status=active&managerId=123&startDate=2026-01-01`).
- **Chiến lược truy vấn (Query Strategy trong TypeORM):**
  - **Tìm kiếm chuỗi (String Match):** Sử dụng toán tử `ILike('%keyword%')` để tìm kiếm không phân biệt hoa thường. 
  - **Lọc Khoảng thời gian (Date/Time):** Sử dụng `MoreThanOrEqual` (>=) cho Từ ngày và `LessThanOrEqual` (<=) cho Đến ngày. Đảm bảo Normalize Timezone thống nhất (chỉ lấy phần ngày `YYYY-MM-DD` nếu không cần giờ phút).
  - **Lọc Chính xác (Exact Match):** Đối với các Khóa ngoại (`ID`) hoặc Enum (Trạng thái), dùng toán tử `Equal` (`=`).
- **Tối ưu hóa Database (Indexing):**
  - Đảm bảo các cột thường xuyên được dùng để lọc chính xác (Foreign Keys như `BudgetManagerID`, `PeriodID`) đã được đánh Index.
  - Cột `Active` nên có Index ghép (Composite Index) nếu thường xuyên kết hợp truy vấn.
