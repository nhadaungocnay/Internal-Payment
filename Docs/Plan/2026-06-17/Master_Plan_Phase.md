# KẾ HOẠCH TỔNG QUÁT & LỘ TRÌNH THỰC HIỆN (ROADMAP 2026)
*Dựa trên báo cáo phân tích 17 Modules (BA & Database Architect)*
*Ngày lập: 17/06/2026*

---

## I. TỔNG QUAN TÌNH HÌNH HỆ THỐNG HIỆN TẠI
Sau khi rà soát 17 modules (`advance`, `approval`, `audit`, `auth`, `budget`, `expense`, `iam`, `notify`, `org`, `payment`, `product`, `request`, `scheduler`, `storage`, `system-ui`, `transaction`, `workflow`), BA và Database Architect đánh giá:
1. **Kiến trúc Dữ liệu (DB):** Chuẩn hóa tốt. Tách biệt rõ ràng các miền nghiệp vụ (Microservice-ready).
2. **Kiến trúc Backend:** Phân lớp Controller/Service/Module rất mạch lạc.
3. **Kiến trúc Frontend:** Đang chuyển mình mạnh mẽ sang dạng **Dynamic UI** (Render động bằng XML). Nhiều module đã xóa code tĩnh thừa.
4. **Kiểm thử (QA):** Khâu yếu nhất hiện tại (0% độ bao phủ test tự động).

---

## II. LỘ TRÌNH TỔNG QUÁT (PHASE BREAKDOWN)

### Phase 1: Foundation Stability & QA Automation (Ổn định nền tảng & Tự động hóa Kiểm thử)
**Mục tiêu:** Trám lỗ hổng QA, đảm bảo Backend vững chắc trước khi Frontend đắp giao diện động lên.
**Các module trọng tâm:** `auth`, `iam`, `system-ui`, `workflow`.

### Phase 2: Dynamic UI Mapping & Migration (Chuyển đổi Giao diện Động toàn diện)
**Mục tiêu:** Phủ sóng toàn bộ UI cho các module chưa có trang tĩnh bằng cấu trúc XML qua cơ chế `DynamicViewEngine`.
**Các module trọng tâm:** `org`, `product`, `storage`, `transaction`.

### Phase 3: Core Business Workflow (Mạch Nghiệp vụ Lõi)
**Mục tiêu:** Nối thông luồng nghiệp vụ xương sống của hệ thống: Tạo Yêu cầu -> Phê duyệt -> Cấn trừ Ngân sách -> Thanh toán/Tạm ứng.
**Các module trọng tâm:** `request`, `approval`, `budget`, `expense`, `advance`, `payment`.

### Phase 4: System Utilities & Optimization (Tiện ích & Tối ưu Hệ thống)
**Mục tiêu:** Hoàn thiện các công cụ bổ trợ, cảnh báo, log và lập lịch tự động.
**Các module trọng tâm:** `audit`, `notify`, `scheduler`.

---

## III. PLAN THỰC HIỆN CHI TIẾT TỪNG PHASE

### Phase 1: Foundation Stability & QA Automation
*Thời gian dự kiến: 1-2 Tuần*
- **Step 1.1:** Cài đặt Framework Kiểm thử (Jest + Supertest) vào Backend.
- **Step 1.2:** Viết Unit/E2E Tests cho luồng Đăng nhập, Phân quyền (`auth`, `iam`).
- **Step 1.3:** Viết E2E Tests cho bộ core `system-ui` (DynamicModelController) đảm bảo việc tự động mapping khóa ngoại (ManyToOne) không bị vỡ.
- **Step 1.4:** Thiết lập Github Actions CI/CD để tự động chạy Test mỗi khi push code.

### Phase 2: Dynamic UI Mapping & Migration
*Thời gian dự kiến: 2 Tuần*
- **Step 2.1:** Seed toàn bộ cấu hình `SystemModel` và `SystemField` cho các module hệ thống (Department, Employee, Product...).
- **Step 2.2:** Seed các bản ghi `UIView` (cấu trúc XML `<tree>` và `<form>`) cho các module chưa có frontend.
- **Step 2.3:** Bổ sung tính năng phân trang (Pagination), Lọc (Filter) nâng cao vào `TreeList.tsx`.
- **Step 2.4:** Bổ sung các loại Input phức tạp (như Upload File, DatePicker) vào `FormBuilder.tsx`.

### Phase 3: Core Business Workflow
*Thời gian dự kiến: 3-4 Tuần*
- **Step 3.1 (Request -> Approval):** Hoàn thiện Giao diện động cho `Request` và nối với `Workflow Engine` (Node-flow) để tự động hóa quá trình sinh luồng duyệt.
- **Step 3.2 (Budget Control):** Viết Validation/Interceptor chặn các giao dịch `Expense` hoặc `Payment` nếu vượt quá ngân sách `BudgetPeriod` hiện hữu.
- **Step 3.3 (Advance & Payment):** Xử lý luồng hoàn ứng (Cấn trừ `Advance` vào `Payment`). Sinh các chứng từ liên kết tự động trong `TransactionLink`.

### Phase 4: System Utilities & Optimization
*Thời gian dự kiến: 2 Tuần*
- **Step 4.1 (Audit):** Kích hoạt `@UseInterceptors(AuditInterceptor)` cho mọi Endpoint POST/PUT/DELETE để ghi lại toàn bộ thao tác người dùng vào bảng `AuditLog`.
- **Step 4.2 (Notify):** Tích hợp Socket.io hoặc SSE (Server-Sent Events) để bắn thông báo realtime khi có Request cần duyệt tới người dùng.
- **Step 4.3 (Scheduler):** Cấu hình `CronJob` tự động khóa các `BudgetPeriod` khi hết hạn, hoặc gửi email nhắc nhở duyệt hồ sơ tồn đọng.
- **Step 4.4:** Tối ưu hóa Database Indexes cho các bảng transaction lớn.

---

*Tài liệu này được soạn thảo bởi Đặc vụ BA & Database Architect dựa trên báo cáo thực tế ngày 17/06/2026.*
