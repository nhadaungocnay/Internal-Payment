# Nhật ký Thảo luận Nghiệp vụ (TALK) - Ngày 2026-06-23

## Mục 1.1. Bổ sung tính năng Export/Import/Download Template cho Module Budget
**Mục tiêu:** Cho phép người dùng thao tác hàng loạt bằng file Excel (Import/Export/Tải Template) cho 3 danh mục chính thuộc Module Budget.

**Phạm vi áp dụng:**
1. Quản lý Kỳ (Period)
2. Danh sách Quỹ (Budget)
3. Phân bổ Ngân sách theo kỳ (BudgetPeriod)

---

## Mục 1.2. Giải pháp xử lý dữ liệu Khóa ngoại (Foreign Keys) khi Import
Khi Import/Export bằng Excel, người dùng không thể nhớ và không nên thao tác trực tiếp với mã UUID (Khóa chính hệ thống). Do đó, đối với tất cả các trường Khóa ngoại, hệ thống sẽ sử dụng **Mã tự nhiên (Natural Code)** đại diện để người dùng nhập liệu, sau đó Backend sẽ tự động tra cứu (Lookup) và map sang UUID tương ứng.

Cụ thể cấu trúc Template Excel như sau:

### 1. Bảng Period (Kỳ)
- Bảng này không chứa khóa ngoại.
- Cột trong Excel: `PeriodCode` (Kỳ - dùng để xác định update hay create), `PeriodName`, `BeginDate`, `EndDate`.

### 2. Bảng Budget (Danh sách Quỹ)
- Khóa ngoại: `DefaultBudgetManagerID` (Người quản lý).
- Cột trong Excel:
  - `BudgetCode` (Mã Quỹ - Unique, dùng để tra cứu Update/Create).
  - `BudgetName` (Tên Quỹ).
  - `Description` (Mô tả).
  - `DefaultBudgetManagerCode` (Sử dụng **Mã nhân viên** thay vì ID để xác định Người quản lý).
  - `DefaultOverBudgetPolicy` (Chính sách vượt ngân sách: `HARD_BLOCK`, `REQUIRE_MANAGER_APPROVAL`, `ALLOW_ALL`).

### 3. Bảng BudgetPeriod (Ngân sách theo kỳ)
- Khóa ngoại phức tạp: `PeriodID`, `BudgetID`, `BudgetManagerID`.
- Cột trong Excel:
  - `PeriodCode` (**Mã Kỳ** thay vì ID).
  - `BudgetCode` (**Mã Quỹ** thay vì ID).
  - `AllocatedAmount` (Số tiền cấp phát).
  - `BeginDate`, `EndDate` (Ngày hiệu lực, bỏ trống thì lấy theo Kỳ).
  - `BudgetManagerCode` (**Mã nhân viên** quản lý).
  - `OverBudgetPolicy` (Chính sách vượt ngân sách).
- *Lưu ý Import BudgetPeriod:* Vì đây là bảng giao (Junction table), Backend sẽ dùng cặp `[PeriodCode + BudgetCode]` để tra cứu xem đã tồn tại bản ghi chưa. Nếu có rồi thì thực hiện Update (cập nhật số tiền cấp phát/người quản lý), nếu chưa có thì Create.

### 4. Yêu cầu đặc biệt: Tải Template Đa Sheet cho BudgetPeriod
Nhằm hỗ trợ người dùng tiện tra cứu các Mã tự nhiên (Natural Code) khi điền dữ liệu, file Excel Template tải về cho bảng **BudgetPeriod** sẽ được thiết kế gồm 4 sheet:
- **Sheet 1 (Template):** Mẫu chuẩn để điền dữ liệu Upload BudgetPeriod (chứa các cột đã nêu ở mục 3).
- **Sheet 2 (Danh mục Period):** Liệt kê danh sách các Kỳ hiện có trong hệ thống (PeriodCode, PeriodName, BeginDate, EndDate) để User copy mã.
- **Sheet 3 (Danh mục Budget):** Liệt kê danh sách các Quỹ hiện có (BudgetCode, BudgetName, DefaultBudgetManagerCode, DefaultOverBudgetPolicy) để User copy mã.
- **Sheet 4 (Danh mục Employee):** Liệt kê danh sách nhân sự (EmployeeCode, EmployeeName) để User copy mã quản lý.

---

## Mục 2.1. Thêm Chức năng Filter cho tất cả các trang (Page)
**Mục tiêu:** Xây dựng một bộ lọc (Filter) linh hoạt và đồng nhất trên toàn bộ các trang danh sách của ứng dụng (Organization, Master Data, Budget...) để giúp người dùng dễ dàng tra cứu dữ liệu.

**Đề xuất Thiết kế Chi tiết (Detailed Design Proposal):**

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

---
*Vui lòng phản hồi `[APPROVE] mục 2.1` nếu bạn đồng ý với hướng thiết kế chuyên sâu này.*

---

## Mục 3.1. Bổ sung Quản lý BudgetOwner (Lịch sử chủ sở hữu)
**Bối cảnh:** Bảng `BudgetOwner` đã được định nghĩa trong `Budget_Databaseschema.md` (Hybrid SCD) nhằm lưu trữ lịch sử phòng ban và luồng duyệt sở hữu quỹ theo thời gian. Tuy nhiên, bảng này hiện chưa được thiết kế trên giao diện người dùng.
**Yêu cầu [TALK]:**
1. **Giao diện (UI/UX):** Bổ sung thêm màn hình "Quản lý Chủ sở hữu Quỹ" (Budget Owners) trong Module Budget. Cho phép xem, tạo mới, và cập nhật khoảng thời gian sở hữu của một Phòng ban đối với một Quỹ.
2. **Bộ lọc (Filter):** Áp dụng bộ lọc đa chiều (Lọc theo Quỹ, Lọc theo Phòng ban, Lọc khoảng thời gian hiệu lực `StartDate - EndDate`).
3. **Import/Export:** Cung cấp tính năng tải Template Excel, Import hàng loạt và Export dữ liệu cho `BudgetOwner` sử dụng Mã tự nhiên (Natural Code).

---

## Mục 4.1. Vấn đề tương thích CSDL khi tìm kiếm chuỗi (Like vs ILike)
**Người dùng:** *Trường hợp chạy cho các CSDL khác thì sao? (Về việc thay đổi từ `ILike` sang `Like` ở Hotfix 1.0.8).*

**Phân tích từ Architect:**
- **Vấn đề:** 
  - Trong TypeORM, `ILike` là toán tử đặc thù chỉ hỗ trợ cho PostgreSQL (để tìm kiếm không phân biệt hoa/thường).
  - Đối với SQLite, MySQL, SQL Server, lệnh `Like` mặc định đã không phân biệt chữ hoa/thường (case-insensitive) do cài đặt Collation của chúng, do đó dùng `Like` là đủ an toàn.
  - Tuy nhiên, nếu sau này dự án deploy thật trên hệ quản trị **PostgreSQL** hoặc có **Collation phân biệt hoa/thường (case-sensitive)** trên hệ quản trị khác, thì việc dùng `Like` có thể dẫn đến tìm chữ "Ngân sách" không ra "ngân sách" (phân biệt hoa thường), dẫn tới lỗi mặt logic nghiệp vụ (mất dữ liệu tìm kiếm).

**Đề xuất các phương án giải quyết (Để duyệt):**

* **Phương án A (Khuyên dùng): Viết một Utility Function dùng chung**
  - Tạo một hàm `caseInsensitiveLike(value: string)` nằm ở file utils của backend.
  - Hàm này sẽ kiểm tra cấu hình `DB_TYPE` trong biến môi trường `.env` hoặc ConfigService. 
  - Nếu `DB_TYPE === 'postgres'` thì return `ILike(value)`, ngược lại return `Like(value)`.
  - **Ưu điểm:** Linh hoạt khi chuyển đổi CSDL, code ngắn gọn, dùng được thẳng vào Object `FindOptionsWhere` (không phải viết lại Query Builder).

* **Phương án B: Sử dụng `Raw()` SQL Query chuẩn**
  - Áp dụng lệnh `LOWER()` của SQL thông qua `Raw()`.
  - VD: `where.Name = Raw(alias => \`LOWER(${alias}) LIKE LOWER(:value)\`, { value: \`%\${search}%\` })`
  - **Ưu điểm:** Chạy đúng trên 99% các loại RDBMS (Postgres, MySQL, SQL Server, Oracle, SQLite) mà không cần check xem là loại CSDL nào.
  - **Nhược điểm:** Hiệu năng chậm hơn vì SQL Engine sẽ không dùng được Index thông thường (trừ khi đánh Function-based Index `LOWER(Name)` trên Database), và code trông không gọn gàng bằng Phương án A.

* **Phương án C: Sử dụng QueryBuilder**
  - Chuyển toàn bộ các chỗ đang gọi `.find()` sang dùng `.createQueryBuilder()` và xài hàm `.andWhere('LOWER(entity.Name) LIKE LOWER(:search)', { search: \`%\${val}%\` })`.
  - **Đánh giá:** Tốn công refactor lại toàn bộ logic trong Service, không đáng thực hiện nếu chỉ xử lý bài toán search chữ.

**Action (Chờ Quyết định):** 
- Vui lòng phản hồi bằng lệnh `[APPROVE] mục 4.1 Phương án A` (hoặc B) để hệ thống tự động thiết lập kiến trúc tương thích chéo cho mọi CSDL.

## 5. [TALK] Yêu cầu cập nhật giao diện BudgetTransfer và BudgetChange (2026-06-23 21:15)

**Nội dung trao đổi:**
- Cập nhật lại giao diện \`BudgetTransfer\` sang DataGrid thể hiện danh sách.
- \`BudgetChange\` cũng thể hiện lên giao diện dạng DataGrid.
- Phần tạo yêu cầu chuyển ngân sách (\`BudgetTransfer\`) sẽ có bảng Detail để thể hiện chi phí nào trong ngân sách sẽ chuyển sang chi phí nào.
- Phần \`BudgetChange\` cũng tương tự, có bảng Detail để nhập chi phí.
- Yêu cầu kiểm tra thông tin UX/UI trong ~/InternalPaymentSystem và cập nhật lại toàn bộ sang DataGrid.

**Quyết định & Hành động (Action):**
- Đã tiến hành cập nhật lại tài liệu thiết kế \`InternalPaymentSystem/Budget/Budget_UXUI.md\` để loại bỏ thiết kế cũ (Dual Panel) và thay thế hoàn toàn bằng mô hình List (DataGrid) + Create/Edit Form có chứa Table Detail theo đúng yêu cầu.
