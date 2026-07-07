# YÊU CẦU CHI TIẾT: MODULE MASTER DATA
*Author: Business Analyst*
*Dự án: Internal Payment System (New Version)*
*Ngày: 2026-06-22*

---

## 1. MỤC TIÊU MODULE
Quản lý toàn bộ dữ liệu danh mục nền tảng: Cơ cấu tổ chức (Phòng ban, Nhân viên), Cây chi phí 3 cấp, Cây sản phẩm 3 cấp, và Hệ thống phê duyệt phân cấp. Đây là xương sống cho mọi module nghiệp vụ.

---

## 2. YÊU CẦU CHỨC NĂNG

### Cụm 1: Cơ cấu Tổ chức (Org)

#### FR-MD-01: Quản lý Phòng ban (Department)
- CRUD Phòng ban với cấu trúc Tree (Parent-Child qua `ParentDepartmentID`).
- Hỗ trợ OrgChart đa cấp (Công ty → Khối → Phòng → Bộ phận).
- Soft Delete: Khi disable phòng ban, kiểm tra xem còn Employee nào Active không. Nếu có → Cảnh báo.
- Frontend: Hiển thị dạng TreeGrid có thể mở rộng/thu gọn.

#### FR-MD-02: Quản lý Nhân viên (Employee)
- CRUD Nhân viên: `EmployeeCode`, `FullName`, `Email`, `Phone`, `DepartmentID`, `PositionID`.
- Khi tạo Employee, hệ thống TỰ ĐỘNG tạo User tương ứng (1:1 mapping).
- Khi disable Employee (`Active = false`), User liên kết PHẢI bị disable theo.
- Cho phép NV thuộc 1 phòng ban duy nhất tại 1 thời điểm.
- Frontend: DataGrid có Filter/Sort + Form Modal thêm/sửa.

#### FR-MD-03: Quản lý Chức vụ Phê duyệt (ApprovalPosition)
- CRUD Chức vụ: `PositionCode`, `PositionName`, `DefaultPriority`, `DefaultLimit`.
- `DefaultPriority`: Mức ưu tiên duyệt mặc định (1 = Trưởng phòng, 2 = Giám đốc...).
- `DefaultLimit`: Hạn mức duyệt mặc định (50M, 100M...). Khi tạo ApprovalDetail, tự fill giá trị này.

#### FR-MD-04: Cây Phê duyệt (ApprovalTree + ApprovalDetail) — *Kiến trúc Hybrid v2.0.0*
- Header (`ApprovalTree`): Chứa cấu hình tổng thể (`ApprovalType`: `ANY`, `ALL`, `VOTE`, `ORG`), `VoteThreshold`, và cột `Nodes` (JSON lưu toàn bộ cấu trúc UI Node để render ReactFlow).
- Detail (`ApprovalDetail`): Chứa các bậc duyệt đã phẳng hóa (flatten). Mỗi dòng gồm: `Priority` (Bậc), `Limit` (Hạn mức tối đa), `ApproverType` (`EMPLOYEE` hoặc `POSITION`), và `ApproverID` / `PositionID`. Đồng bộ 2 chiều từ `Nodes` JSON khi Admin lưu.
- Luồng duyệt: Sắp xếp theo Priority ASC. Chỉ những bậc có `Limit >= TotalAmount` mới được kích hoạt.
- Frontend: UI Builder bằng ReactFlow (Kéo thả). Mỗi Node đại diện cho một bước duyệt (Cá nhân hoặc Chức vụ).

#### FR-MD-05: Ủy quyền phê duyệt (ApprovalDelegation)
- Cho phép Người ủy quyền (`FromEmployeeID`) ủy quyền cho Người nhận (`ToEmployeeID`) trong khoảng `StartDate` → `EndDate`, kèm `Reason`.
- **Validation:** KHÔNG cho phép tạo 2 lệnh ủy quyền trùng khoảng thời gian cho cùng 1 `FromEmployeeID`.
- Áp dụng trên toàn hệ thống (không giới hạn theo cây phê duyệt cụ thể).
- Khi Approval Router tìm người duyệt, PHẢI kiểm tra `ApprovalDelegation` trước: Nếu ngày hiện tại nằm trong khoảng ủy quyền → Thay thế Approver.
- Frontend: Hiển thị dạng Calendar/Gantt Chart để dễ phát hiện trùng lặp.

---

### Cụm 2: Cây Chi phí (Expense)

#### FR-MD-06: Cây Chi phí 3 cấp
- **Cấp 1 - ExpenseCategory:** Nhóm chi phí lớn (VD: Chi phí Marketing, Chi phí Hành chính).
- **Cấp 2 - ExpenseSubCategory:** Nhóm con (VD: Chi phí quảng cáo, Chi phí sự kiện).
- **Cấp 3 - Expense:** Mã chi phí cụ thể (VD: Ads Facebook T6, Sự kiện Year-end party).
- Khi tạo Tờ trình, user BẮT BUỘC chọn đến Cấp 3.
- Frontend: TreeView mở rộng 3 cấp. Mỗi node có Action Menu (Thêm con, Sửa, Disable).

#### FR-MD-07: Cascade Select Component
- Khi chọn Cấp 1, dropdown Cấp 2 tự động lọc theo CategoryID.
- Khi chọn Cấp 2, dropdown Cấp 3 tự động lọc theo SubCategoryID.
- Hỗ trợ Search/Filter trong mỗi cấp dropdown.

---

### Cụm 3: Cây Sản phẩm (Product)

#### FR-MD-08: Cây Sản phẩm 3 cấp
- **Cấp 1 - ProductCategory:** Nhóm sản phẩm (VD: Thiết bị IT, Văn phòng phẩm).
- **Cấp 2 - ProductSubCategory:** Nhóm con (VD: Laptop, Máy in).
- **Cấp 3 - Product:** Sản phẩm cụ thể (VD: MacBook Pro M4, HP LaserJet).
- Mỗi Product có:
  - `DefaultExpenseID` → Tự động map sang mã chi phí khi chọn sản phẩm (Giảm 80% lỗi nhập liệu).
  - `DefaultUnitID` → Đơn vị tính mặc định.

#### FR-MD-09: Đơn vị tính & Quy đổi (Unit + ProductUnit)
- `Unit`: Danh mục đơn vị (Cái, Thùng, Hộp, Tháng...).
- `ProductUnit`: Bảng trung gian lưu quy đổi N:N giữa Product và Unit.
  - Có `BeginDate`/`EndDate` cho phép thay đổi tỷ giá quy đổi theo thời gian.
  - `ConversionRate`: Tỷ lệ quy đổi (1 Thùng = 24 Lon).

---

### Cụm 4: Utilities (Tiện ích)

#### FR-MD-10: Import/Export Excel cho Master Data
- Hỗ trợ xuất Form mẫu (Template) và Dữ liệu hiện có (Export) ra file Excel để chỉnh sửa hàng loạt.
- Hỗ trợ nhập liệu hàng loạt từ file Excel (Import).
- Áp dụng logic Upsert (Thêm mới hoặc Cập nhật):
  - Nếu `Code` chưa có trong Database → Thêm mới (Insert).
  - Nếu `Code` đã có trong Database → Cập nhật thông tin (Update).
- Giao diện thao tác nằm trực tiếp tại từng màn hình danh sách (Department, Employee, Product...).

---

## 3. YÊU CẦU RÀNG BUỘC (BUSINESS RULES)
- **BR-MD-01:** TUYỆT ĐỐI Soft Delete. KHÔNG bao giờ DELETE cứng bản ghi có FK tham chiếu từ module khác.
- **BR-MD-02:** Trước khi disable Category bất kỳ, Backend PHẢI kiểm tra SubCategory/Detail con có Active không.
- **BR-MD-03:** `Product.DefaultExpenseID` PHẢI trỏ về `Expense` có `Active = true`. Nếu Expense bị disable → Cảnh báo Admin.
- **BR-MD-04:** Denormalization: Khi đổi tên Department, KHÔNG cập nhật lại tên trên chứng từ cũ (Chấp nhận SCD Type 1). Chứng từ cũ giữ nguyên tên tại thời điểm tạo.

---

## 4. YÊU CẦU PHI CHỨC NĂNG
- **NFR-MD-01:** API Cascade Select response < 200ms (Lọc danh sách con theo parent).
- **NFR-MD-02:** TreeView hỗ trợ Virtual Scroll khi > 500 node.
- **NFR-MD-03:** ApprovalTree Builder hỗ trợ tối đa 10 bậc duyệt.
