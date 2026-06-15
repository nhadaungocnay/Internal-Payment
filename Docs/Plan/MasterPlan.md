# MASTER PLAN: HỆ THỐNG THANH TOÁN NỘI BỘ (INTERNAL ERP)

## 1. Tầm Nhìn & Kiến Trúc Lõi (Vision & Core Architecture)
Dự án không chỉ là phần mềm điền phiếu thanh toán thông thường, mà là một **Nền tảng ERP nội bộ (Internal Platform)** được thiết kế theo tiêu chuẩn của các hệ thống Enterprise (Jira, SAP, Odoo). Hệ thống sở hữu 4 động cơ lõi cực mạnh:

1. **Dynamic Workflow Engine:** Luồng quy trình động với cấu trúc Graph (Status & Transition).
2. **Sandbox Execution Engine:** Khả năng chạy script động (SIL-like) ngay trên Node.js để tuỳ biến PostFunction, Validator, Condition mà không cần deploy lại code.
3. **Decoupled Approval Engine:** Tách rời Decision Matrix ra khỏi Workflow. Xử lý logic duyệt đa cấp ưu tiên (Priority), giới hạn (Limit) một cách tự động.
4. **Encumbrance Budgeting Engine:** Quản lý ngân sách kép (Sổ cái), giữ tiền (Hold), giải ngân (Commit), hoàn ứng tự động chính xác tuyệt đối.

---

## 2. Công Nghệ Đề Xuất (Tech Stack)
- **Database:** Hỗ trợ đa nền tảng (Multi-database support) thông qua TypeORM. 
  - Môi trường Dev/Local: Sử dụng **SQLite** để test nhanh và gọn nhẹ.
  - Môi trường Production: Sử dụng **MSSQL** (như thiết kế ban đầu) hoặc PostgreSQL/MySQL tùy hệ thống thực tế triển khai.
- **Backend:** Node.js (Framework: NestJS hoặc Express) kết hợp với thư viện `isolated-vm` hoặc `vm2` để thiết lập môi trường chạy Script động an toàn.
- **Frontend:** React (Next.js / Vite) với TailwindCSS. UI thiết kế chuẩn Enterprise, Dynamic Form.

---

## 3. Lộ Trình Triển Khai (Roadmap)

Dự án được chia làm 5 Phase chính (Chi tiết các module nằm trong thư mục `Module/`):

### Phase 1: Nền tảng Master Data & Database Migration
- Xây dựng lại TypeORM Entities từ chuẩn V6.
- Làm CRUD cho các danh mục (Phòng ban, Chức vụ, Quỹ, Sản phẩm, Chi phí...).
- *Chi tiết xem tại:* `Module/MasterData.md`

### Phase 2: Động cơ Workflow & Dynamic Scripting (Trái tim của nền tảng)
- Xây dựng Cỗ máy Workflow điều hướng trạng thái.
- Tích hợp Sandbox (`vm`) để đọc code từ `WorkflowScriptRegistry` và thực thi động.
- *Chi tiết xem tại:* `Module/WorkflowEngine.md`

### Phase 3: Động cơ Phê duyệt & Quản lý Ngân sách (Bộ não Kế toán)
- Xây dựng vòng lặp phê duyệt ngầm theo Cây Phê duyệt.
- Xây dựng hệ thống sổ cái `BudgetTransaction` (Giữ chỗ / Giải ngân tiền).
- *Chi tiết xem tại:* `Module/ApprovalEngine.md` và `Module/BudgetEngine.md`

### Phase 4: Các Giao dịch Cốt lõi (Business Transactions)
- Lắp ráp 3 động cơ trên vào 3 loại Phiếu chính: Request (Mua sắm), Advance (Tạm ứng), Payment (Thanh toán & Cấn trừ).
- *Chi tiết xem tại:* `Module/CoreTransactions.md`

### Phase 5: Giao diện Người dùng (Frontend UI/UX)
- Giao diện Admin cấu hình quy trình thả kéo.
- Giao diện User lập Tờ trình và duyệt (Dashboard).

---

## 4. Nguyên tắc Vận hành Đội Dev
- **Single-Agent Role Switching:** Tuân thủ đúng Workflow đã thống nhất: `Database Architect` -> `Backend Engineer` -> `Frontend Engineer` -> `QA Tester`.
- Mọi thay đổi logic lớn phải cập nhật vào các file Plan trước khi code.
