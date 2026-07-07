# YÊU CẦU CHI TIẾT PHASE 1: MODULE MASTER DATA
*Author: Business Analyst Persona*
*Dự án: Internal Payment System (New Version)*
*Cập nhật: Dựa trên Database Schema v2.1 (Budget_v2.1.ndm2)*

## 1. TỔNG QUAN MODULE
Module Master Data đóng vai trò là xương sống của toàn bộ hệ thống, cung cấp các danh mục cốt lõi phục vụ cho các quy trình mua sắm, tạm ứng, thanh toán và phân bổ ngân sách sau này. 
Toàn bộ dữ liệu của các module khác đều được tham chiếu (Foreign Keys) về Module này. Thiết kế chuẩn hóa Master Data bám sát Schema gốc từ ban đầu sẽ giúp tránh được lỗi dữ liệu rác (data anomaly).

Tài liệu này được phân rã kiến trúc thành 3 Cụm Schema chính: **ORG, EXPENSE, PRODUCT**.

---

## 2. PHÂN TÍCH YÊU CẦU THEO SCHEMA

### 2.1. CỤM SCHEMA: ORG (CƠ CẤU TỔ CHỨC & NHÂN SỰ)

#### 1. Bảng `Department` (Phòng ban)
- **Mô tả:** Quản lý danh sách các phòng ban/bộ phận. Cấu trúc bảng phẳng (Flat Structure), không lưu dạng cây đa cấp.
- **Trường dữ liệu cốt lõi:**
  - `DepartmentCode`: Mã bộ phận.
  - `DepartmentName`: Tên bộ phận.

#### 2. Bảng `Employee` (Nhân sự)
- **Mô tả:** Quản lý danh mục thông tin nhân viên (email, sdt, trạng thái...) phục vụ công việc phê duyệt. Dữ liệu nhân viên không map trực tiếp vào Position tại bảng này.
- **Trường dữ liệu cốt lõi:**
  - `EmployeeCode`, `EmployeeName`: Mã và tên nhân viên.
  - `DepartmentID`: ID bộ phận trực thuộc.
  - `Email`, `PhoneNumber`: Thông tin liên hệ.
  - `Active`: Trạng thái hoạt động.

#### 3. Bảng `ApprovalPosition` (Chức vụ phê duyệt)
- **Mô tả:** Quản lý danh mục chức vụ trong cây phê duyệt (VD: Trưởng phòng, Kế toán trưởng). Cấu hình thứ tự và hạn mức mặc định khi chèn chức vụ vào luồng phê duyệt.
- **Trường dữ liệu cốt lõi:**
  - `PositionCode`, `PositionName`: Mã và Tên chức danh.
  - `DefaultPriority`: Thứ tự ưu tiên mặc định (Thường set theo block 100 đơn vị).
  - `DefaultLimit`: Hạn mức tối đa mặc định được phê duyệt.

---

### 2.2. CỤM SCHEMA: EXPENSE (DANH MỤC CHI PHÍ)
Kiến trúc chi phí được phân tách chặt chẽ thành 3 cấp độ (Level 1 -> Level 2 -> Level 3) để phục vụ hạch toán kế toán.

#### 1. Bảng `ExpenseCategory` (Danh mục chi phí Cấp 1)
- **Mô tả:** Danh mục cha cao nhất (VD: Chi phí Marketing, Chi phí Cố định).
- **Trường dữ liệu cốt lõi:**
  - `CategoryCode`, `CategoryName`: Mã và tên danh mục cha.

#### 2. Bảng `ExpenseSubCategory` (Danh mục chi phí Cấp 2)
- **Mô tả:** Danh mục con (VD: Chạy Ads FB, Tổ chức sự kiện).
- **Trường dữ liệu cốt lõi:**
  - `CategoryID`: Tham chiếu tới `ExpenseCategory`.
  - `SubCategoryCode`, `SubCategoryName`: Mã và tên danh mục con.

#### 3. Bảng `Expense` (Chi tiết Mã chi phí Cấp 3)
- **Mô tả:** Đây là thực thể sâu nhất và chi tiết nhất của chi phí. Khi tạo tờ trình, user bắt buộc phải chọn mã `Expense` (không chọn ở cấp Category hay SubCategory).
- **Trường dữ liệu cốt lõi:**
  - `SubCategoryID`: Tham chiếu tới `ExpenseSubCategory`.
  - `ExpenseCode`, `ExpenseName`: Mã và tên chi phí cuối cùng.

---

### 2.3. CỤM SCHEMA: PRODUCT (HÀNG HÓA & DỊCH VỤ)
Quản lý vật tư, dịch vụ được cấp phát và hạch toán vào chi phí.

#### 1. Bảng `ProductCategory` (Danh mục sản phẩm Cấp 1)
- **Mô tả:** Phân loại nhóm hàng hóa cha (VD: Thiết bị IT, Văn phòng phẩm).
- **Trường dữ liệu cốt lõi:**
  - `CategoryCode`, `CategoryName`.

#### 2. Bảng `ProductSubCategory` (Danh mục sản phẩm Cấp 2)
- **Mô tả:** Nhóm hàng hóa con (VD: Laptop, Chuột/Phím).
- **Trường dữ liệu cốt lõi:**
  - `CategoryID`: Tham chiếu tới `ProductCategory`.
  - `SubCategoryCode`, `SubCategoryName`.

#### 3. Bảng `Product` (Sản phẩm)
- **Mô tả:** Thông tin chi tiết của từng vật tư, hàng hóa. Không chứa thuộc tính Giá (Price).
- **Trường dữ liệu cốt lõi:**
  - `SubCategoryID`: Tham chiếu tới `ProductSubCategory`.
  - `ProductCode`, `ProductName`.
  - `DefaultExpenseID`: Mã chi phí mặc định. Khi user chọn sản phẩm này, tự động fill loại chi phí hạch toán để tránh sai sót.
  - `DefaultUnitID`: Đơn vị tính cơ bản mặc định.

#### 4. Bảng `Unit` (Đơn vị tính)
- **Mô tả:** Danh mục các đơn vị tính cơ bản (Cái, Lô, Chiếc).
- **Trường dữ liệu cốt lõi:**
  - `UnitCode`, `UnitName`.

#### 5. Bảng `ProductUnit` (Sản phẩm - Đơn vị tính)
- **Mô tả:** Bảng quản lý thông tin các đơn vị tính và quy đổi khác nhau cho cùng 1 sản phẩm theo dòng thời gian (Bảng trung gian).
- **Trường dữ liệu cốt lõi:**
  - `ProductID`, `UnitID`.
  - `BeginDate`, `EndDate`: Thời hạn hiệu lực của đơn vị tính này với sản phẩm.

---

## 3. THIẾT KẾ UX/UI (NON-DYNAMIC VIEWS)
**Mô hình thiết kế mới:** Sử dụng Static React Components (Next.js) thay thế hoàn toàn cho XML Dynamic Views để đảm bảo Performance và bám sát chính xác từng trường dữ liệu trong Schema v2.1.

**1. Màn hình Danh sách (List View):**
- Sử dụng DataGrid có tính năng Server-side Pagination, Sorting, và Filtering.
- Hỗ trợ tính năng Inline Editing (Sửa trực tiếp trên ô) đối với bảng dữ liệu đơn giản như `Unit`.

**2. Màn hình Chi tiết / Tạo mới (Form View):**
- Thiết kế Form tĩnh với validation sử dụng thư viện `Zod` và `React Hook Form`.
- Các trường có quan hệ (Foreign Keys) như `DepartmentID`, `CategoryID` sẽ render thành Component `AsyncSelect`.
- Cấu trúc Form nhập liệu của Expense và Product sẽ tuân thủ quy tắc chọn từ Cha -> Con -> Chi tiết (Ví dụ: Trổ xuống chọn Category, sau đó mới filter ra SubCategory).
