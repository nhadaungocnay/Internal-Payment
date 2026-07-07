# Frontend Design

## Phase 0: Core
### V2.0.1 (Frontend Setup & Layout)
- Cấu hình Next.js (App Router), TailwindCSS. Cài đặt `antd`, `@ant-design/icons`, `@ant-design/cssinjs`, `axios`.
- Xóa file `.gitkeep` (nếu có)
- Khởi tạo thành công Layout gốc (`app/layout.tsx` + `app/globals.css`) tích hợp `antd` thông qua `AntdRegistry`. Đã xác nhận CSS tải ổn định, Layout có Navbar cơ bản.

### V2.0.6 (TDD Coverage Setup)
- Cài đặt đầy đủ bộ Jest & React Testing Library (`jest`, `@testing-library/react`, `jest-environment-jsdom`, v.v.).
- Khởi tạo `jest.config.js` với next/jest và `jest.setup.js` nhúng môi trường giả lập DOM.
- Viết file test cơ bản `CreateTransactionForm.test.tsx` (mock các thành phần phức tạp của antd và ResizeObserver). Xác nhận `npm run test` trên Frontend Pass 100%.

- Base Project NextJS với TailwindCSS, Zustand state management.
- Cấu hình Axios Interceptor (tự động đính kèm Token và xử lý mã lỗi 401).
- Màn hình Đăng nhập (Login Page).
- Global Layout có Sidebar động, render dựa theo `AppMenu`.
- Màn hình Quản trị System Config sử dụng DataGrid Ant Design.

## Phase 1: Master Data
- Các trang quản lý lưới (Grid) cho Department, Employee.
- Tree Grid / Cascade cho Expense Category (3 cấp) và Product Category (3 cấp).
- Giao diện kéo thả (Drag & Drop) để xây dựng Cây phê duyệt (Approval Tree Builder).
- Giao diện Gantt Chart View để xem luồng Uỷ quyền phê duyệt.

### Phase 1 — Nâng cấp v2.0.0: Approval Tree Builder
- **Trang `approval/tree/page.tsx` (Nâng cấp - Cây thực tế)**: Thay thế Textarea JSON thô. Chỉ hiển thị và quản lý các cây thực tế (`IsTemplate === false`). Giao diện Step-by-step Builder hợp nhất hiển thị song song cột **Chức vụ** (bắt buộc) và **Nhân sự** (không bắt buộc) trên cùng một hàng. Bổ sung Select dropdown "Áp dụng từ Cây mẫu" tự động nạp cấu trúc bước từ Template, điền Chức vụ và để trống Nhân viên để Admin điền thủ công. Bổ sung trường **"Kế toán thanh toán"** và **"Người mua hàng"** vào form Header của cây phê duyệt.
- **Trang `/approval/template/page.tsx` [NEW] (Mẫu phê duyệt)**: Chỉ hiển thị và quản lý các cây mẫu (`IsTemplate === true`). Step-by-step Builder chỉ hiển thị cột **Chức vụ** (ẩn cột Nhân sự).
- **Trang `/org/position/page.tsx` [NEW]**: Trang CRUD Chức vụ (Position: Thêm, sửa, xóa, xóa hàng loạt).
- **Menu:** Tích hợp menu "Chức vụ (Position)" và "Mẫu phê duyệt (Templates)" vào sidebar.


- **`ApprovalTreeBuilder` [NEW]**: Component danh sách bậc duyệt Step-by-Step. Mỗi bậc là 1 Card: Priority, Tên người duyệt/Chức vụ, Limit, MaxWaitHours. Hỗ trợ Up/Down/Kéo thả sắp xếp. Nút "Thêm bước duyệt" với form chọn Employee hoặc ApprovalPosition. Nút "Đánh lại số thứ tự" (Reindex). Auto-convert sang JSON Nodes khi Lưu.
- **Modal Lưu cây**: Option "Lưu cho giao dịch mới" (mặc định) hoặc "Áp dụng cho tất cả giao dịch đang chạy" (kèm badge cảnh báo số giao dịch ảnh hưởng).


## Phase 1.5: Excel Import/Export
- Xây dựng component dùng chung `<ExcelToolbar />` chứa 3 nút: Download Template, Export Data, Import Data.
- Tích hợp thanh Toolbar vào các màn hình Master Data (Department, Employee, Expense, Product).

## 5. Phase 5: Request (Tờ trình)
**Thư mục chính:** `frontend/src/app/(modules)/request/`

**5.1. Màn hình Danh sách Tờ trình (`page.tsx`)**
- Hiển thị danh sách tờ trình bằng `Table` của Ant Design (DataGrid).
- Các cột: Mã số, Tiêu đề, Phòng ban, Tổng tiền, Trạng thái (Draft, Pending, Approved...), Ngày tạo.
- Nút bấm xem chi tiết từng tờ trình. Nút "Tạo mới" ở góc.

**5.2. Màn hình Tạo mới (`create/page.tsx`)**
- Giao diện Master-Detail: 
  - *Header (Thông tin chung)*: Tên, Loại, Cây phê duyệt, Quỹ ngân sách, Người đề nghị, Người mua hàng. 
    - Lược bỏ hoàn toàn trường chọn Phòng ban (DepartmentID).
    - Thêm dropdown chọn Cây phê duyệt (ApprovalTreeID).
    - Ngân sách tự động lọc theo Cây phê duyệt (Triết lý thả cửa tuyệt đối, mặc kệ phòng ban).
  - *Details (Chi tiết)*: Thiết kế dạng bảng Excel-like để chọn Hàng hóa (Product). Khi chọn Product, tự động auto-fill Hạng mục chi phí (ExpenseID) và Đơn giá (Price). Hỗ trợ thêm/xóa dòng.
- Khi người dùng bấm `Lưu & Xem chi tiết`, dữ liệu gọi POST `/v1/requests` và chuyển hướng sang màn Chi tiết để trình duyệt.

**5.3. Màn hình Chi tiết (`[id]/page.tsx`)**
- Hiển thị view-only thông tin Header và Details. Bổ sung hiển thị rõ trường **Ngân sách (Budget)**, **Người mua hàng**, **Người đề nghị** trên giao diện.
- Hiển thị danh sách nút duyệt (Approve, Reject, Request Update...) động, lấy từ API `/v1/transactions/:id/available-transitions`.
- Cột bên phải hiển thị `Approval Timeline` (tracking dọc) dùng `<Timeline>` Antd, vẽ chi tiết luồng chuyển trạng thái (`Từ trạng thái A -> Trạng thái B`), ghi chú, và người thực hiện, lấy từ `WorkflowHistory`.

---

### 4. MODULE WORKFLOW (Phase 4)

Module hỗ trợ giao diện quản lý quy trình, thiết kế trạng thái động và viết script.

- **Workflow Designer (`/workflow/[id]/designer`)**: Sử dụng `@xyflow/react` (ReactFlow) để vẽ Node, Edge. Khung bên phải sử dụng `react-resizable-panels` cho phép Edit thuộc tính JSON và chọn đè Status Category. Tô màu Node động lấy từ cấu hình StatusCategory.
- **Status Category Management (`/workflow/categories`) [NEW]**: Trang quản trị CRUD cấu hình động mã màu (màu nền, màu viền, màu chữ) cho các phân loại trạng thái.
- **Status Dictionary (`/workflow/status`)**: Bổ sung trường chọn nhóm màu Status Category mặc định.
- **Script Editor (`/workflow/scripts`)**: Tích hợp `@monaco-editor/react` để viết mã Validator/Post-Function JS/TS. Có Button giả lập (Test) chạy Sandbox Backend.
- **Approval Inbox (`/approval/inbox`)**: Hiển thị thẻ Kanban (Chờ duyệt, Đã duyệt, Đã từ chối).
- **Query Builder (`components/workflow/QueryBuilder.tsx`)**: Đệ quy UI để tạo Rules `AND`/`OR`.

---

## V. KIẾN TRÚC ROUTING (APP ROUTER)
- **Sidebar Menu Centralization (`src/lib/menu-config.tsx`) [NEW]**: Định nghĩa tập trung danh mục menu thông qua hàm `getMenuItems(router)` dùng chung cho cả Modules Layout (`src/app/(modules)/layout.tsx`) và Admin Layout (`src/app/admin/layout.tsx`), đảm bảo tính nhất quán và đồng bộ khi thêm mới module. Đã tích hợp **"Budget Approval Tree"** vào Sidebar.
- **Test Data Manager (`/admin/test-data`) [NEW]**: Trang cấu hình dữ liệu mẫu cho phép Admin click nạp dữ liệu mẫu nhanh (seed) và dọn sạch dữ liệu test (clear).

## Phase 2: Budget
- Đã triển khai 3 màn hình UI:
  1. `/budget/matrix`: Hiển thị ma trận Ngân sách × Kỳ bằng `Table` của Ant Design, với 4 rổ tiền thể hiện qua `Progress` bar đa sắc (Thực chi, Giữ chỗ, Khả dụng).
  2. `/budget/matrix/[id]`: Dashboard Sổ phụ, hiển thị bảng `Ledger Transactions`.
  3. `/budget/transfer`: Giao diện Dual Panel để chọn Quỹ xuất và Quỹ nhận, tích hợp Validator Form.

## 6. Phase 6: Advance & Payment (Tạm ứng & Thanh toán)
**Thư mục chính:** `frontend/src/app/(modules)/advance-payment/`

**6.1. Module Tạm ứng (Advance)**
- `advance/page.tsx`: Lưới danh sách Tạm ứng, có cột Cảnh báo dư nợ (Màu đỏ nếu > 0).
- `advance/create/page.tsx`: Màn hình tạo đề nghị Tạm ứng. Có cơ chế hiển thị Banner cảnh báo nợ (Debt Warning) khi người dùng chọn Tờ trình tham chiếu.
- `advance/[id]/page.tsx`: Màn hình chi tiết Tạm ứng, tích hợp `WorkflowProcessModal` và `Timeline` tương tự như Phase 5.

**6.2. Module Thanh toán (Payment)**
- `payment/page.tsx`: Lưới danh sách Thanh toán & Hoàn ứng.
- `payment/create/page.tsx`: Form Động hỗ trợ 2 chế độ (Direct Payment và Advance Clearance).
  - Chế độ Clearance: Sử dụng cấu trúc 2 Panel (Bên trái: Hóa đơn thực tế, Bên phải: Các phiếu Tạm ứng chờ cấn trừ). Có bảng tổng hợp bù trừ (Chênh lệch phải thu/chi) theo thời gian thực.
- `payment/[id]/page.tsx`: Màn hình chi tiết phiếu thanh toán. Thể hiện Tổng đề nghị, Tổng kế toán duyệt, và Cờ cấn trừ. Tích hợp `WorkflowProcessModal`.

---

## [PLAN 1.8.0]
- [PLAN 1.8.0]: Ẩn số dư khả dụng khi tạo Tờ trình: Thay đổi tại `request/create/page.tsx` để ẩn chi tiết số dư và thanh đo tiến trình của Quỹ ngân sách đối với người đề nghị, chỉ hiển thị tổng tiền cộng dồn của Tờ trình. Sửa lỗi load Loại Giao dịch (TransactionType). Đồng bộ Tìm kiếm & Lọc (Search & Filter).
- [PLAN 2.0.3]: Refactor giao diện Tạo Tạm ứng (`advance/create`) và Tạo Thanh toán (`payment/create`). Bổ sung trường chọn **Cây phê duyệt (ApprovalTreeID)**. Hỗ trợ logic tự động kế thừa (auto-fill) Cây phê duyệt từ Tờ trình tham chiếu (nếu có), nhưng không khóa cứng (cho phép thay đổi linh hoạt).
- [FIX 2.0.4]: Bổ sung cột "Diễn giải" (Description) vào lưới nhập liệu DataGrid trong màn Lập Tờ trình (`request/create`) và màn hình Chi tiết (`request/[id]`). Đánh lại cột STT dòng.
