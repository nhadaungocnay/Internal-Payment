# KẾ HOẠCH TRIỂN KHAI CHI TIẾT - INTERNAL PAYMENT SYSTEM (NEW VERSION)

Dựa vào các tài liệu thiết kế kiến trúc toàn diện từ 7 module (Core, MasterData, Budget, Transaction, Workflow, Request, Advance_Payment), dưới đây là kế hoạch triển khai chi tiết cho dự án.

## CHIẾN LƯỢC TRIỂN KHAI (Đã thống nhất với CFO/Sếp)
1. **Tiến độ:** Chạy cuốn chiếu từng Phase. Mỗi Phase sẽ được phát triển song song cả Backend và Frontend để test tích hợp và nghiệm thu sớm.
2. **Database:** Sử dụng **TypeORM Migrations** ngay từ đầu để quản lý lược đồ DB một cách chặt chẽ và chuyên nghiệp.
3. **Clean Up:** Dọn dẹp **TẤT CẢ** các tàn dư cũ (những bảng như `UIView`, `UIAction`, code cũ không còn sử dụng) để đảm bảo source code hoàn toàn sạch sẽ trước khi đắp logic mới.

---

## PHÂN BỔ CÁC GIAI ĐOẠN (PHASES) & PHÂN CÔNG AGENT

Mỗi Task sẽ được gán cho một Role Agent cụ thể trong Pipeline:
- `[DBA]` Database Architect
- `[BE]` Backend Engineer
- `[FE]` Frontend Engineer
- `[QA]` QA Tester

### Phase 0: Foundation & Core System (Nền móng hạ tầng)
*Mục tiêu: Dựng Base code, dọn dẹp tất cả tàn dư cũ, thiết lập xác thực, TypeORM Migrations và các module tiện ích hệ thống.*
- **[DBA]** Setup TypeORM Migrations. Dọn dẹp (Drop) các bảng rác từ kiến trúc động cũ (`UIView`, `UIAction`, `SystemModel`, `SystemField`). 
- **[DBA]** Khởi tạo toàn bộ Database Schema (~48 bảng) từ tài liệu `databaseschema.md`.
- **[BE]** Thiết lập NestJS Base (AuthGuard, RolesGuard, TypeORM, Interceptors).
- **[BE]** Hoàn thiện Core Module: Upload File (Attachment), SystemConfig, Background Jobs (@nestjs/schedule), AuditLog Subscriber.
- **[FE]** Dựng Next.js Base (Zustand, Axios Interceptor, Global Layout, Dynamic Sidebar lấy từ AppMenu).
- **[FE]** Xây dựng trang Login và Admin Config.

### Phase 1: Master Data (Dữ liệu danh mục)
*Mục tiêu: CRUD toàn bộ các cây danh mục làm cơ sở cho ngân sách và tờ trình.*
- **[BE/FE]** Module Tổ chức (Department, Employee).
- **[BE/FE]** Module Chi phí (ExpenseCategory -> ExpenseSubCategory -> Expense).
- **[BE/FE]** Module Sản phẩm (ProductCategory -> ProductSubCategory -> Product -> Unit).
- **[BE/FE]** Module Cây Phê duyệt (ApprovalTree, ApprovalDetail, Delegation).

### Phase 2: Budget (Trái tim tài chính)
*Mục tiêu: Vận hành cơ chế 3 rổ tiền (Allocated, Encumbered, Expended) và sổ cái.*
- **[BE]** Core Budget Service: Xây dựng hàm `holdFund`, `commitFund`, `cancelFund` với Pessimistic Lock. Xử lý OverBudgetPolicy.
- **[BE]** API Quản lý Ngân sách, Kỳ ngân sách, Điều chuyển (Transfer), Điều chỉnh (Change).
- **[FE]** Giao diện quản lý ngân sách, Component Progress Bar 3 rổ tiền, Form điều chuyển.

### Phase 3: Transaction & Data Routing (Đồ thị dòng tiền)
*Mục tiêu: Quản lý Node trừu tượng, liên kết chứng từ và Unified Search.*
- **[DBA]** Tối ưu 3 Composite Index cho bảng `TransactionLink` và Full-text Index cho bảng `Transaction`.
- **[BE]** API sinh `SEQ` (Pessimistic Lock trên TransactionType) và API Global Search toàn cục.
- **[FE]** Component Thanh tìm kiếm Global Searchbar trên Header (Debounce) và TypeSelector Modal.

### Phase 4: Workflow Engine (Bộ máy điều khiển luồng)
*Mục tiêu: Cấu hình động quy trình duyệt theo kiểu Jira.*
- **[BE]** Tích hợp Sandbox `isolated-vm` để chạy Script Validators / Post-Functions an toàn.
- **[BE]** Approval Router: Hàm tìm người duyệt tiếp theo dựa vào Priority, Limit và kiểm tra Delegation.
- **[BE]** API Transition & Workflow Engine.
- **[FE]** Giao diện ReactFlow Designer để vẽ luồng và Kanban Board Inbox duyệt Tờ trình.

### Phase 5: Request (Đề nghị mua sắm/chi tiêu)
*Mục tiêu: Số hóa Tờ trình, kết nối với Budget và Workflow.*
- **[BE]** API Create/Submit Request (Tạo Transaction Node -> Hold Budget -> Init Workflow -> Tìm Approver).
- **[FE]** Form Tờ trình (Master-Detail với Product/Expense auto-mapping) + Tích hợp Component Timeline duyệt.

### Phase 6: Advance & Payment (Tạm ứng & Thanh toán)
*Mục tiêu: Xử lý tiền ra khỏi công ty và thuật toán đối trừ công nợ.*
- **[BE]** API Advance (Hold Budget) & API Payment (Duyệt chi -> Commit Budget -> Ghi sổ ExpenseTransaction).
- **[BE]** Clearance Algorithm: Thuật toán đối trừ Tạm ứng và Thanh toán.
- **[FE]** Form Thanh toán thẳng & Form Hoàn ứng (Clearance Split view).

### Phase 7: Validation & Testing (Nghiệm thu toàn hệ thống)
*Mục tiêu: Đảm bảo ACID, Performance và Security.*
- **[QA]** Test kịch bản Race Condition (Tạo Tờ trình đồng loạt).
- **[QA]** Test kịch bản Rollback (Hold Budget thất bại, tạo Node thất bại).
- **[QA]** Test thu hồi ủy quyền và logic vòng lặp trong Workflow.

---
*Tài liệu này được cập nhật vào ngày 2026-06-22.*
