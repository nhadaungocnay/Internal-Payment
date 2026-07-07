# INTERNAL PAYMENT SYSTEM - MASTER UI/UX DESIGN SPECIFICATION

Tài liệu này cung cấp đặc tả chi tiết về phong cách thiết kế tổng thể (Global UI Style) cũng như bố cục và các trường dữ liệu (Fields) bắt buộc phải có trên từng màn hình của 7 Module. Vui lòng sử dụng tài liệu này để làm đầu vào (Prompt) chi tiết cho công cụ thiết kế Stitch.

---

## I. TỔNG QUAN PHONG CÁCH THIẾT KẾ (GLOBAL UI/UX STYLE)

1. **Phong cách (Design Theme):** Modern Enterprise UI. Mang hơi hướng của các phần mềm tài chính hiện đại (FinTech), sạch sẽ, không gian rộng rãi (Whitespace), và chuyên nghiệp.
2. **Hiệu ứng & Chất liệu:**
   - **Glassmorphism:** Áp dụng hiệu ứng kính mờ (blur) nhẹ ở các thành phần nổi như Dropdown, Modal, Notification Panel, và Sidebar để tạo chiều sâu cho giao diện.
   - **Bo góc (Border-radius):** Sử dụng các góc bo tròn mềm mại (8px - 12px) cho các Card, Input, Button để mang lại cảm giác thân thiện.
3. **Màu sắc (Color Palette):**
   - **Primary Color:** Xanh dương đậm (Trust/Corporate) hoặc Xanh ngọc (Modern Tech).
   - **Trạng thái (Status Badges):** 
     - 🟢 Approved / Hoàn thành: Xanh lá.
     - 🟡 Pending / Hold / Chờ duyệt: Vàng/Cam.
     - 🔴 Rejected / Nợ / Cảnh báo: Đỏ.
4. **Bố cục Toàn cục (Global Layout):**
   - **Header (Thanh trên cùng):** Chứa thanh tìm kiếm toàn cục (Global Search Bar), Biểu tượng chuông thông báo (Notification Bell - click vào xổ ra dropdown 5 thông báo mới nhất), và User Avatar (Click vào xổ ra Profile/Logout). 
   - **Sidebar (Menu Trái):** Dynamic Sidebar load theo quyền user. Hỗ trợ thu gọn thành các Icon hoặc phóng to.
   - **Progress Bar:** Khi chuyển trang hoặc gọi API, có một vệt sáng mỏng (Loading Bar) chạy ngang trên cùng màn hình.

---

## II. CHI TIẾT CÁC MÀN HÌNH VÀ FIELD (SCREEN DETAILS)

### 1. CORE SYSTEM MODULE
**1.1. Màn hình Đăng nhập (Login Page)**
- **Bố cục:** Chia đôi màn hình (Split Screen).
- **Bên Trái:** Ảnh minh họa dự án (Cover Image) kèm Slogan "Internal Payment ERP".
- **Bên Phải (Form):**
  - Khối Logo hệ thống.
  - Tên đăng nhập / Email (Text Input).
  - Mật khẩu (Password Input).
  - Nút "Đăng nhập" (Solid Button, có hiệu ứng Loading xoay khi click).

**1.2. Màn hình Quản trị Cấu hình (System Config)**
- **Bố cục:** Bảng dữ liệu (DataGrid) hỗ trợ sửa trực tiếp (Inline Edit).
- **Các cột (Fields):**
  - **Config Key (Text):** Tên cấu hình (Ví dụ: MAX_DEBT_DAYS, BLOCK_LIMIT).
  - **Giá trị (Value - Input):** Ô nhập liệu cho phép sửa (Ví dụ: 90, 100000000).
  - **Kiểu (Type - Badge):** Number, String, Boolean.
  - **Hành động (Action):** Nút Lưu, Xóa.

**1.3. Màn hình Quản lý App Menu**
- **Bố cục:** Bảng dạng cây (Tree Table). Hỗ trợ Kéo-thả (Drag & Drop) một dòng để đổi vị trí.
- **Các cột (Fields):** Tên Menu (Folder hoặc Text), Path (Đường dẫn gốc), Icon, Quyền (Role Allowed), và Nút Tùy chỉnh (Sửa/Xóa).

---

### 2. MASTER DATA MODULE
**2.1. Quản lý Phòng ban (Department)**
- **Bố cục:** Chia 2 cột (Left: 30%, Right: 70%).
- **Cột trái:** Cây tổ chức (Org Chart Tree View).
- **Cột phải:** Bảng (DataGrid) danh sách nhân viên thuộc phòng ban đang chọn.
- **Modal Thêm/Sửa Phòng ban:** Mã phòng ban (Bắt buộc), Tên phòng ban, Phòng ban cha (Dropdown).

**2.2. Quản lý Nhân viên (Employee)**
- **Bố cục:** Bảng dữ liệu (DataGrid) kèm thanh Lọc (Filter).
- **Thanh Filter:** Lọc theo Phòng ban (Dropdown), Lọc theo Trạng thái (Dropdown). Nút "Thêm mới".
- **Modal Thêm Nhân viên:**
  - Mã NV (Text Input).
  - Tên NV (Text Input).
  - Phòng ban (Dropdown).
  - Email (Text Input - Báo lỗi đỏ nếu sai định dạng).
  - Số điện thoại (Text Input).
  - Trạng thái (Toggle Switch: Active/Inactive).

**2.3. Cây Chi phí (Expense Tree) & Cây Sản phẩm (Product Tree)**
- **Bố cục:** Cây thư mục 3 cấp (Category -> SubCategory -> Item). Bên trái là khung Tree, bên phải là Panel thông tin chi tiết.
- **Panel chi tiết Product (Khi bấm vào node con):**
  - Mã Sản phẩm (Text).
  - Tên Sản phẩm (Text Input).
  - Chi phí mặc định (Dropdown tìm kiếm).
  - Đơn vị mặc định (Dropdown).
  - Bảng phụ "Đơn vị quy đổi": Cột ĐVT, Tỷ lệ quy đổi, Từ ngày, Đến ngày.

**2.4. Cây Phê duyệt (Approval Tree Builder)**
- **Bố cục:** Công cụ kéo thả (Drag & Drop Canvas). Cột trái là Danh sách chức vụ. Vùng phải là Canvas dọc xếp các cấp duyệt.
- **Thẻ cấp duyệt (Approval Card):** Hiển thị các trường: Người/Chức danh duyệt, Hạn mức số tiền (Input nhập số), Kiểu duyệt (Dropdown: ANY hoặc ALL), Thời gian hiệu lực.

**2.5. Ủy quyền Phê duyệt (Delegation)**
- **Bố cục:** Dạng Biểu đồ Gantt (Gantt Chart) / Lịch.
- **Chi tiết:** Trục ngang là dòng thời gian (Tháng/Ngày). Trục dọc là Tên nhân sự. Các lệnh ủy quyền hiển thị dưới dạng thanh ngang (Bar) màu xanh. Bấm vào thanh Bar sẽ hiện Popup tóm tắt: Ủy quyền cho ai, từ ngày nào đến ngày nào.

---

### 3. BUDGET MODULE
**3.1. Phân bổ Ngân sách (Budget Matrix)**
- **Bố cục:** Lưới dữ liệu lớn dạng Spreadsheet (như Excel).
- **Chi tiết:**
  - **Hàng (Rows):** Tên các Quỹ Ngân sách (VD: Quỹ IT, Quỹ Vận hành).
  - **Cột (Columns):** Các Kỳ ngân sách (Q1, Q2, Q3...).
  - **Ô (Cells):** Input nhập số tiền. Ô nào có giá trị thì nền xanh nhạt, ô vừa sửa xong thì nháy nền vàng.

**3.2. Chi tiết Kỳ Ngân sách (Budget Period Detail)**
- **Bố cục:** Chia trên/dưới.
- **Khối Trên (Summary Dashboard):** Một thanh Progress Bar lớn hiển thị 4 đoạn màu tương ứng: Được cấp (Total), Giữ chỗ (Hold - Vàng), Đã chi (Committed - Xanh), Còn lại (Available - Xám).
- **Khối Dưới (Sổ phụ):** DataGrid gồm các cột: Ngày, Mã chứng từ (REQ/PAY), Loại phiếu, Số tiền (+/-), Trạng thái (HOLD/COMMITTED/CANCELLED).

**3.3. Điều chuyển Ngân sách (Budget Transfer)**
- **Bố cục:** Giao diện 2 Panel (Nguồn - Đích) nằm ngang, có mũi tên ở giữa.
- **Panel Nguồn (Trái):** Dropdown Quỹ, Dropdown Kỳ, Label số dư "Còn lại", Input "Số tiền muốn chuyển" (Báo lỗi viền đỏ nếu nhập lố số dư).
- **Panel Đích (Phải):** Dropdown Quỹ, Dropdown Kỳ, Label số dư "Còn lại", Label "Số tiền sẽ nhận" (Auto-calc).

---

### 4. WORKFLOW MODULE
**4.1. Workflow Designer**
- **Bố cục:** Flowchart Canvas.
- **Chi tiết:** Trái là Menu các Trạng thái (Status) để kéo vào. Giữa là lưới Canvas để nối các Node tạo thành luồng. Phải là Panel Thuộc tính (Properties).
- **Panel Properties (Khi bấm vào đường nối Transition):**
  - Tên nút bấm (Input).
  - Màn hình hiển thị (Screen Code Dropdown).
  - Nút "Cấu hình Điều kiện" (Conditions).
  - Validation Scripts (Select Box).

**4.2. Query Builder (Cấu hình điều kiện)**
- **Bố cục:** Khối giao diện lồng nhau (Nested Rules) để tạo logic AND / OR.
- **Field trên 1 Rule:** Tên biến (Dropdown), Phép toán (Dropdown: =, >, <, IN), Giá trị (Input).

**4.3. Inbox (Việc cần duyệt) & Timeline**
- **Inbox:** Bảng Kanban Board gồm 3 cột (Chờ duyệt | Đã duyệt | Đã từ chối). Thẻ Card hiển thị: Mã số, Trích yếu, Số tiền. Có Checkbox để chọn duyệt hàng loạt (Bulk Approve).
- **Timeline (Lịch sử duyệt):** Trình bày dạng dọc (dây nhợ) giống app giao hàng. Hiển thị: Icon tick xanh, Thời gian, Người xử lý, và Ô Comment lý do.

---

### 5. REQUEST MODULE
**5.1. Danh sách Tờ trình (Request List)**
- **Bố cục:** Bảng dữ liệu lớn (DataGrid).
- **Các cột:** Mã số, Tiêu đề tờ trình, Loại (CAPEX/OPEX), Phòng ban, Tổng tiền, Trạng thái (Badge màu: 🟢 Approved, 🟡 Pending, 🔴 Rejected), Ngày tạo. Nút "Tạo mới".

**5.2. Form Tờ trình (Request Form - Rất Quan Trọng)**
- **Bố cục:** Form phức tạp, có thanh Header dính (Sticky) chứa các Nút Action (Duyệt, Từ chối, Lưu nháp).
- **Khối Master (Thông tin chung):** 
  - Trạng thái góc phải.
  - Tiêu đề (Input), Phòng ban (Dropdown), Ngân sách (Dropdown).
  - Label Tổng tiền (Tự động cộng từ bảng dưới).
- **Khối Chi tiết (Detail Grid):** Bảng dạng Excel. Cột: Sản phẩm (Autocomplete Dropdown), Chi phí (Label), Đơn vị tính (Dropdown), Đơn giá (Input Number), Số lượng (Input Number), Thành tiền (Tự động nhân = Đơn giá x Số lượng).
- **Budget Progress Bar:** Một widget thanh ngang ghim ở dưới cùng trang. Khi user gõ số tiền ở bảng Detail, thanh Progress Bar này sẽ tự động trượt để báo hiệu ngân sách còn đủ hay không.
- **File Upload:** Khu vực kéo thả file đính kèm (Dropzone nét đứt).

---

### 6. ADVANCE & PAYMENT MODULE
**6.1. Form Tạm ứng (Advance Form)**
- **Các trường cơ bản:** Tiêu đề, Người ứng, Ngân sách, Số tiền ứng, Lý do.
- **Debt Warning Banner:** Một dải màu vàng hoặc đỏ cảnh báo: "Bạn đang còn nợ X phiếu tạm ứng trị giá Y đồng chưa hoàn". Nếu quá hạn sẽ khóa nút Submit.

**6.2. Hoàn ứng (Advance Clearance - Phức tạp nhất)**
- **Bố cục:** Chia đôi màn hình (Split View). Có thể chuyển thành Tab trên màn hình nhỏ.
- **Bên Trái (Chi tiết Tạm ứng):** Khối Readonly hiển thị thông tin Phiếu ứng ban đầu (Mã số, Lý do, Số tiền đã ứng).
- **Bên Phải (Hóa đơn thực tế):** Bảng nhập liệu. Cột: Loại chi, Nhân viên đề nghị (Nhập số), Kế toán chốt (Nhập số), Lý do.
- **Widget Tóm tắt Cấn trừ (Nằm dưới cùng):** 
  - Khối hiển thị các dòng: "Tổng đã ứng", "Kế toán chốt". 
  - Dòng kết luận đổi màu: Nền xanh lá nếu "Nhân viên nộp lại tiền dư", Nền đỏ nếu "Công ty phải chi thêm tiền".

**6.3. Kế toán làm việc (Accountant Workspace)**
- **Bố cục:** Bảng Kanban (Chờ nhận việc | Đang xử lý | Hoàn tất).
- **Chi tiết:** Mỗi phiếu thanh toán là một thẻ Card hiển thị số tiền. Kế toán trưởng có thể kéo thả để chia việc cho nhân viên kế toán.

---

### 7. TRANSACTION MODULE
**7.1. Chọn loại tờ trình (Transaction Type Selector Modal)**
- **Bố cục:** Một Modal dạng Grid chứa các Card lớn. Mỗi Card có Icon to và text (Ví dụ: "Mua sắm Tài sản (CAPEX)", "Đi công tác (Travel)"). Người dùng bấm vào Card để chuyển sang màn hình Tạo Tờ trình tương ứng.

**7.2. Global Search**
- Khi click vào thanh Search trên Header và gõ chữ, hiện Dropdown kết quả ngay lập tức. Mỗi dòng có Icon thể hiện Loại chứng từ, Mã số (REQ-001), Tiêu đề, và Badge Trạng thái.

**7.3. Đồ thị dòng tiền (Transaction Graph)**
- Trong tab "Liên kết" của màn hình chi tiết, hiển thị Sơ đồ Node. 
- Mũi tên chỉ từ chứng từ này sang chứng từ khác (Ví dụ: [Tờ trình REQ-01] -> [Tạm ứng ADV-01] -> [Thanh toán PAY-02]). Bấm vào Node hiện Popup tóm tắt chứng từ đó.
