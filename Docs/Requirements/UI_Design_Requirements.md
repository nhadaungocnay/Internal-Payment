# ĐẶC TẢ YÊU CẦU THIẾT KẾ GIAO DIỆN (UI/UX DESIGN REQUIREMENTS)

**Tác giả:** Business Analyst Agent
**Phase:** 5 (Frontend UI/UX)
**Dành cho:** UI/UX Designer (và Frontend Engineer)

Dựa trên cấu trúc Database (47 Entities) và kiến trúc Backend (Master Data, Workflow Engine, Budget Engine, Approval Engine, Portal Orchestrator), dưới đây là phân tích chi tiết các phân hệ màn hình (Screens) cần thiết kế cho dự án Hệ thống Thanh toán Nội bộ.

---

## I. TỔNG QUAN HỆ THỐNG (SYSTEM OVERVIEW)
Hệ thống được chia làm hai khu vực (Workspace) riêng biệt:
1. **Admin Workspace (Khu vực Quản trị):** Dành cho Quản trị viên hệ thống (IT, Kế toán trưởng) để thiết lập danh mục, vẽ quy trình, cấu hình ngân sách và phân quyền phê duyệt.
2. **Portal Workspace (Khu vực Người dùng):** Dành cho Nhân viên bình thường để tạo phiếu đề nghị, và Quản lý để phê duyệt.

**Phong cách thiết kế yêu cầu (Aesthetics):**
- **Theme:** Hiện đại, sạch sẽ (Clean UI), phong cách Enterprise ERP (tương tự Jira, SAP Fiori, hoặc Odoo). Hỗ trợ Dark Mode.
- **Bảng màu (Color Palette):**
  - Màu chủ đạo (Primary): Xanh dương đậm (Trust/Corporate).
  - Màu trạng thái (Status): Xanh lá (Approved/Active), Đỏ (Rejected/Error), Vàng/Cam (Pending/Warning), Xám (Draft).
- **Trải nghiệm (UX):** Giảm thiểu số lần click. Hỗ trợ phím tắt. Các form nhập liệu dài cần chia thành các Stepper hoặc Tabs.

---

## II. DANH SÁCH MÀN HÌNH QUẢN TRỊ (ADMIN WORKSPACE)

### 1. Phân hệ Master Data (Quản lý Danh mục)
Cần một layout chuẩn (Generic Master Data Layout) bao gồm: Sidebar menu, Bảng danh sách (DataGrid) có tính năng lọc/tìm kiếm, và Drawer/Modal để Thêm/Sửa.
*Các màn hình cụ thể:*
- Danh mục Phòng ban (`Department`) & Nhân viên (`Employee`).
- Danh mục Chức vụ phê duyệt (`ApprovalPosition`).
- Danh mục Loại chi phí (`Expense`) & Hàng hóa/Dịch vụ (`Product`).
- Danh mục Loại giao dịch (`TransactionType`).

### 2. Phân hệ Quản lý Ngân sách (Budget Management)
- **Kỳ ngân sách (`BudgetPeriod`):** Form khai báo kỳ ngân sách (Năm/Quý/Tháng) kèm số tiền tổng.
- **Budget Dashboard:** Biểu đồ (Pie/Bar chart) hiển thị:
  - Tổng ngân sách phân bổ.
  - Ngân sách đang tạm giữ (HOLD - Chờ duyệt).
  - Ngân sách đã chi tiêu (SPENT).
  - Ngân sách còn lại (Remaining).

### 3. Phân hệ Động cơ Quy trình (Workflow Builder) - **ĐỘ KHÓ CAO**
Đây là trái tim của hệ thống Admin, yêu cầu thiết kế giao diện kéo thả (Drag & Drop) hoặc dạng danh sách liên kết giống Jira.
- **Workflow List:** Danh sách các quy trình.
- **Workflow Designer (Canvas/Board):**
  - Hiển thị các Trạng thái (`WorkflowStatus`) dưới dạng các Node (Khối).
  - Hiển thị các Chuyển đổi (`WorkflowTransition`) dưới dạng các Mũi tên nối các Node.
- **Transition Config Modal:** Khi click vào một mũi tên chuyển đổi, mở popup cấu hình:
  - Tab 1: **Conditions** (Cấu hình điều kiện hiển thị nút chuyển).
  - Tab 2: **Validators** (Cấu hình kiểm tra dữ liệu trước khi chuyển).
  - Tab 3: **Post-Functions** (Cấu hình các hành động ngầm sau khi chuyển, ví dụ: Gọi Approval, Trừ tiền Budget).
- **Script Registry IDE:** Màn hình giống VSCode thu nhỏ để IT nhập mã JavaScript cho các Validator/Post-Function động.

### 4. Phân hệ Cây Phê Duyệt (Approval Matrix)
- **Danh sách Nhóm duyệt (`ApprovalGroup`).**
- **Cấu hình Cây duyệt (`ApprovalDetail`):** Giao diện thêm người duyệt theo từng Cấp (Priority 1, 2, 3). Hỗ trợ điều kiện lọc (Ví dụ: Chỉ áp dụng cho số tiền > 10 triệu).

---

## III. DANH SÁCH MÀN HÌNH NGƯỜI DÙNG (PORTAL WORKSPACE)

### 1. Bảng điều khiển (User Dashboard)
- Hiển thị tóm tắt: Số phiếu đang chờ tôi duyệt, số phiếu tôi tạo đang chờ người khác duyệt, số phiếu bị từ chối.
- Nút "Tạo mới" (Nổi bật) với dropdown chọn loại phiếu (Request, Advance, Payment).

### 2. Quản lý Phiếu cá nhân (My Documents)
- Dạng bảng danh sách kết hợp Kanban board theo trạng thái (Draft, Pending Approval, Approved, Rejected).

### 3. Các Form Nhập liệu (Transaction Forms)
Mỗi phiếu cần 1 form thiết kế rộng rãi (chia thành Header Info và Line Items):
- **Request Form (Đề nghị mua sắm/xin chi):**
  - Thông tin chung: Người yêu cầu, Bộ phận, Kỳ ngân sách, Quy trình, Loại giao dịch.
  - Bảng chi tiết (Request Items): Thêm các dòng hàng hóa/dịch vụ, đơn giá, số lượng, thành tiền.
- **Advance Form (Tạm ứng):**
  - Thông tin chung.
  - Số tiền tạm ứng, lý do tạm ứng.
- **Payment Form (Thanh toán / Hoàn ứng):**
  - Cờ Checkbox: "Đây là phiếu hoàn ứng?". Nếu check, hiện danh sách Phiếu Tạm Ứng cũ để chọn cấn trừ.
  - Bảng chi tiết hóa đơn chứng từ. Khu vực Upload file (Kéo thả).

### 4. Hòm thư Phê duyệt (Approval Inbox)
- Dành cho Quản lý. Chia màn hình dạng Split-view (Bên trái: Danh sách phiếu cần duyệt; Bên phải: Chi tiết phiếu được chọn).
- Lịch sử duyệt (Audit Trail/Timeline) hiển thị rõ: Ai tạo, ai duyệt Cấp 1, mình đang ở Cấp mấy, trạng thái ngân sách có đủ không.
- 3 Nút Action nổi bật: **Approve (Xanh)**, **Reject (Đỏ - Yêu cầu nhập lý do)**, **Delegate (Chuyển quyền)**.

---

## IV. ĐỊNH HƯỚNG CHO DESIGNER (ACTION ITEMS)
1. Designer cần đọc kỹ các Form và Data Field để bố trí Wireframe hợp lý.
2. Thiết kế trước Component System (Nút bấm, Bảng, Form, Tabs, Badges hiển thị Status).
3. Vẽ Mockup cho **Workflow Designer** và **Approval Inbox** đầu tiên vì đây là 2 màn hình quan trọng và khó nhất.
