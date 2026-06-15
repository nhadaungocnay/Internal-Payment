# Master UI/UX Design Plan: Internal Payment & Budgeting Web App

*Tài liệu này được biên soạn dưới góc độ của một UI/UX Designer, phân tích từ hệ thống mẫu (`sample/sale`) và tài liệu kiến trúc (Docs) để làm đầu vào (Prompt) chuẩn mực cho nền tảng thiết kế [Stitch (withgoogle.com)](https://stitch.withgoogle.com/).*

---

## 1. Project Context & Goals
Thiết kế một Web Application chuẩn ERP nội bộ chuyên quản lý Ngân sách (Budgeting), Mua sắm (Procurement) và Thanh toán (Payment). Hệ thống sử dụng quy trình phê duyệt động (Dynamic Approval) và cơ chế "Giữ chỗ ngân sách" (Fund Reservation).
**Mục tiêu UI/UX:** Biến một hệ thống tài chính khô khan thành một trải nghiệm mượt mà, hiện đại (Premium feel), phi giấy tờ (Paperless), và phân luồng rõ ràng cho 3 nhóm người dùng: Nhân viên, Quản lý, và Kế toán.

---

## 2. Design System & Aesthetics (Học từ `sample/sale`)

Dựa trên cấu hình `tailwind.config.ts` và `package.json` của project mẫu, hệ thống thiết kế sẽ kế thừa các đặc điểm sau:

- **Framework & Theming:**
  - Sử dụng hệ thống thiết kế của **Shadcn UI** (hoặc kiến trúc tương đương dựa trên Tailwind CSS).
  - Tận dụng biến CSS CSS variables (`hsl(var(--primary))`, `--background`, `--card`, `--muted`) để dễ dàng chuyển đổi Dark Mode / Light Mode.
- **Aesthetics (Thẩm mỹ):**
  - **Premium Dark Mode:** Màu nền sâu (`#0f172a` hoặc `#09090b`), text tương phản cao nhưng không chói (`slate-200`, `zinc-300`).
  - **Glassmorphism:** Sử dụng `backdrop-blur-md` kết hợp với background bán trong suốt cho các thẻ (Cards), Header, và Modal/Dialog.
  - **Bo góc (Border Radius):** Mềm mại (`rounded-xl` hoặc `rounded-2xl`) tạo cảm giác thân thiện thay vì góc cạnh thô cứng.
- **Micro-animations:**
  - Tích hợp `tailwindcss-animate` và `framer-motion` cho các hiệu ứng:
    - **Fade-in / Zoom-in** khi mở Modal tạo phiếu.
    - **Accordion-down / up** khi mở rộng chi tiết của một giao dịch.
    - Hover states mềm mại (dùng `transition-all duration-300 ease-out`).

---

## 3. Core Personas & Layout Architecture

### 3.1. Global Layout (Bố cục chung)
- **Sidebar (Trái):** Navigation Menu có thể thu gọn (Collapsible). Phân chia rõ ràng: `Portal` (Cá nhân), `Approvals` (Duyệt), `Budget` (Ngân sách), `Settings` (Hệ thống).
- **Top Header:** Search bar (Command K menu), Notifications (Chuông báo có pulse animation khi có phiếu trình duyệt mới), User Profile Dropdown.
- **Main Workspace:** Nền xám/đen nhạt, các component hiển thị dưới dạng Card nổi có shadow (ví dụ: `shadow-xl`, `border border-white/10`).

### 3.2. Persona 1: Nhân viên (Self-Service Portal)
- **Vấn đề:** Nhân viên ghét thủ tục rườm rà. Họ cần tạo phiếu nhanh nhất có thể.
- **Thiết kế UI/UX:**
  - **Dashboard:** Một bảng danh sách (Data Table) hiển thị toàn bộ Phiếu đã tạo (Yêu cầu, Tạm ứng, Thanh toán) với Badges trạng thái màu sắc rực rỡ (Pending = Amber, Approved = Emerald, Rejected = Rose).
  - **Nút Hành động (CTA):** 3 nút to, rõ ràng: `+ Tạo Đề nghị`, `+ Tạo Tạm ứng`, `+ Tạo Thanh toán`. Nút có hiệu ứng Gradient hover.
  - **Dynamic Form Modal:** Khi bấm tạo, một Modal lớn (`max-w-3xl`) hiện ra ở giữa màn hình. Chứa lưới nhập liệu (Grid) hỗ trợ nút "+ Thêm dòng" để nhập nhiều loại hàng hóa/chi phí một cách linh hoạt. Tổng tiền tự động nhảy số (React-style) ở góc dưới cùng.

### 3.3. Persona 2: Quản lý / Giám đốc (Approval Center)
- **Vấn đề:** Quản lý bận rộn, cần xem thông tin tổng quan nhanh để ra quyết định (Approve/Reject).
- **Thiết kế UI/UX:**
  - **Approval Dashboard:** Một luồng danh sách công việc (Inbox-style). Bên trái là danh sách Phiếu cần duyệt, bấm vào phiếu nào thì chi tiết phiếu hiện ra ở panel bên phải (Master-Detail Layout).
  - **Chi tiết Phiếu:** Hiển thị nổi bật **Tổng số tiền** và **Ngân sách còn lại** của phòng ban để Quản lý ra quyết định.
  - **Approval History:** Một Timeline (Stepper) theo chiều dọc minh họa phiếu đã đi qua những ai duyệt.
  - **Sticky Action Bar:** 2 nút to "Từ chối" (Đỏ) và "Phê duyệt" (Xanh lá) luôn dính ở đáy màn hình kèm theo một input nhập Ghi chú/Lý do.

### 3.4. Persona 3: Kế toán trưởng (Budget Dashboard)
- **Vấn đề:** Cần bức tranh tổng thể về sức khỏe tài chính và kiểm soát việc "Giữ chỗ ngân sách" (Fund Reservation).
- **Thiết kế UI/UX:**
  - **Visual Data (Echarts integration):** Sử dụng Stacked Bar Charts (Biểu đồ cột chồng) hiển thị Ngân sách Phân bổ vs. Giữ chỗ (Pending) vs. Đã chi (Committed).
  - **Màu sắc Chart:** Xanh dương (Tổng), Vàng (Giữ chỗ), Xanh lá (Đã chi).
  - **Data Grid:** Bảng dữ liệu lớn với nhiều filter, sort, pagination liệt kê toàn bộ mọi `BudgetTransaction` diễn ra trong tháng.

---

## 4. Prompting Instructions for Stitch (withgoogle.com)

*Copy đoạn văn bản dưới đây và dán vào công cụ Stitch để AI tạo ra giao diện chính xác nhất:*

> **Role:** You are a Senior UI/UX Designer and Frontend Engineer expert in React, Tailwind CSS, and Shadcn UI.
> 
> **Task:** Design the UI for an "Internal Payment & Budgeting ERP Application". The design must follow a Premium Dark Mode aesthetic (Glassmorphism, deep backgrounds `#0f172a`, vibrant gradients for primary buttons, and `tailwindcss-animate` for smooth transitions).
> **Pages & Components to generate in detail:**
> 
> 1. **Sidebar & Header Shell:** 
>    - Sidebar: Collapsible menu with icons (My Portal, Approvals, Budget Dashboard, Settings). 
>    - Header: Search bar, Notification Bell (with ping animation), User Profile dropdown.
> 
> 2. **Employee Portal - Dashboard:**
>    - Header: 3 Gradient CTA buttons ("+ New Request", "+ New Advance", "+ New Payment").
>    - Main Content: Data Table showing columns: `ID` (e.g., REQ-1024), `Type`, `Title` (Text), `Department` (Text), `Total Amount` (Currency), `Created Date` (Date format), `Status` (Badges: Draft (Gray), Pending (Amber), Approved (Emerald), Rejected (Rose)).
> 
> 3. **Request Form (Create & Edit Mode) - Full Screen Modal or Page:**
>    - Design a glass-effect form layout (`max-w-4xl`).
>    - **Section 1 - General Info:** 
>      - `Title` (Text Input - e.g., "Purchase MacBooks for Dev Team").
>      - `Department` (Select Dropdown - e.g., "IT Department").
>      - `Expected Date` (Date Picker).
>    - **Section 2 - Request Items (Dynamic Table/Grid):** 
>      - A dynamic list where users can click "+ Add Item" to append rows.
>      - Columns per row: `Item Name` (Text Input), `Quantity` (Number Input), `Estimated Unit Price` (Number Input), `Line Total` (Read-only text), `Action` (Trash icon to remove row).
>    - **Section 3 - Summary & Actions:**
>      - `Total Estimated Amount` (Auto-calculated large text).
>      - Sticky footer with buttons: "Cancel" (Ghost), "Save as Draft" (Secondary), "Submit for Approval" (Glowing Primary).
> 
> 4. **Request Detail View (Read-only View):**
>    - **Header Panel:** Request Title, prominent Status Badge (e.g., PENDING), Request ID, Requester Name, and Created Date.
>    - **Items Summary Card:** A clean, read-only table displaying the requested items (`Name`, `Qty`, `Unit Price`, `Total`) with a Grand Total highlighted at the bottom.
>    - **Approval Workflow Timeline:** A vertical Stepper component showing the journey: 
>      - Step 1: Created by [User]
>      - Step 2: Pending Approval by [Department Head] (Current Active Step)
>      - Step 3: Pending Approval by [Finance Director]
>    - **Action Bar (For Approvers):** Sticky bottom bar with "Reject" (Red outline + Comment input) and "Approve" (Solid Emerald).
> 
> 5. **Budget Dashboard:** 
>    - Summary metric cards: `Total Budget`, `Reserved Funds` (Pending transactions), `Spent Funds`.
>    - Stacked Bar Chart component visualizing the funds.
> 
> **Styling requirements:** 
> - Heavily use CSS variables for colors (hsl) to support themes.
> - Utilize `rounded-xl`, `backdrop-blur-md`, `border-white/10` for cards and modals.
> - Ensure hover effects (`transition-all`) on all interactive elements.

---
*Tài liệu này hoàn chỉnh và sẵn sàng để sử dụng làm blueprint thiết kế trên các AI UI Generators. Copy từ thẻ `> Role...` tới hết và dán vào Stitch!*
