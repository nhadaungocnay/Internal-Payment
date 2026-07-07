# Chi tiết Công việc Triển khai (Task List v1)
*Chi tiết các công việc cần làm dựa trên kiến trúc TypeScript (NestJS + TypeORM + Next.js) của Planv1.md*

---

## [ ] Phase 1: Foundation & Master Data
- [ ] Khởi tạo Monorepo hoặc 2 Repository riêng cho Frontend (Next.js) và Backend (NestJS).
- [ ] Cài đặt `TypeORM` trong NestJS và cấu hình chuỗi kết nối tới Microsoft SQL Server (MSSQL).
- [ ] Ánh xạ cấu trúc bảng từ file `Budget_v2.ndm2` thành các class `Entity` của TypeORM (áp dụng Data Mapper pattern).
- [ ] **Backend (NestJS):** Tạo các Module, Controller, và Service (áp dụng SRP & DI) cho danh mục Phòng ban, Nhân sự, Chức vụ duyệt.
- [ ] **Backend (NestJS):** Viết API CRUD cho danh mục Hàng hóa (Product) và Chi phí (Expense).
- [ ] **Frontend (Next.js):** Dựng Layout chung bằng Tailwind CSS và Shadcn UI.
- [ ] **Frontend (Next.js):** Xây dựng màn hình Quản trị Danh mục (Data Grid, Form thêm/sửa) kết nối tới Backend.

## [ ] Phase 2: Core Workflow & Approval Engine
- [ ] **Database (TypeORM):** Khởi tạo các Entity `SysConditionDictionary`, `SysValidatorDictionary`.
- [ ] **Backend (NestJS):** Cài đặt thư viện `isolated-vm`. Viết một `SandboxService` chuẩn SOLID để thực thi an toàn kịch bản JavaScript động. Viết API `/evaluate-script` để test.
- [ ] **Backend (NestJS):** Xây dựng `ApprovalService` chứa logic đệ quy tìm người duyệt trong `ApprovalTree` dựa vào số tiền (`Limit`) và độ ưu tiên (`Priority`).
- [ ] **Backend (NestJS):** Xây dựng `WorkflowEngineService` để kiểm tra và thay đổi `Status` dựa trên các `Transition`.
- [ ] **Frontend (Next.js):** Màn hình Registry Manager: Giao diện cho Admin gõ mã JavaScript cho Condition/Validator.
- [ ] **Frontend (Next.js):** Màn hình Visual Workflow Builder: Vẽ sơ đồ cài đặt Transition bằng thư viện `React Flow`.

## [ ] Phase 3: Budget Management
- [ ] **Backend (NestJS):** Xây dựng `BudgetService` để xử lý **Cơ chế Giữ chỗ (Fund Reservation)**. Cập nhật `BudgetTransaction` thành trạng thái Pending và tính toán số dư.
- [ ] **Backend (NestJS):** Logic chuyển trạng thái ngân sách từ Pending -> Committed (Thực trừ) hoặc Pending -> Cancelled (Hoàn trả) thông qua Event/Subscriber.
- [ ] **Backend (NestJS):** API điều chuyển ngân sách (`BudgetTransfer`) và xin thêm ngân sách (`BudgetChange`).
- [ ] **Frontend (Next.js):** Dashboard tổng quan số dư ngân sách theo kỳ của từng phòng ban.
- [ ] **Frontend (Next.js):** Màn hình quản lý cấu hình Kỳ ngân sách (`Period`, `BudgetPeriod`).

## [ ] Phase 4: Operations & Clearance (Mua sắm & Thanh toán)
- [ ] **Backend + Frontend:** Luồng Tạo Yêu cầu Mua sắm (`Request`) từ Template. Tích hợp `WorkflowEngineService` (Phase 2) và `BudgetService` (Phase 3).
- [ ] **Backend + Frontend:** Chức năng Tạm ứng (`Advance`). Tích hợp upload file đính kèm.
- [ ] **Backend + Frontend:** Chức năng Thanh toán trực tiếp (`Payment`).
- [ ] **Backend (NestJS):** Viết logic Đối trừ hoàn ứng (Advance Clearance). Tự động so sánh số dư Payment vs Advance để gọi `BudgetService` sinh dòng hoàn/trừ trong `BudgetTransaction`.
- [ ] **Frontend (Next.js):** Cổng thông tin cá nhân (Self-Service Portal) cho nhân viên theo dõi trạng thái phiếu duyệt theo thời gian thực (hiển thị WorkflowHistory).

## [ ] Phase 5: Node-based Engine / Post-Function
- [ ] Quyết định kiến trúc Post-Function: tự viết DFS/BFS Graph Traversal Nodeflow Executor trong NestJS hay tích hợp với n8n qua Webhook.
- [ ] **Backend (NestJS):** Xây dựng hệ thống Webhook Dispatcher kích hoạt khi Jira-style Workflow hoàn tất một Transition.
- [ ] **Frontend (Next.js):** (Tùy chọn) Tích hợp Visual Node Builder bằng `React Flow` nếu tự build Nodeflow.
- [ ] Tối ưu hóa Database queries, tích hợp Caching (Redis), và viết Unit Tests (với Jest) cho các logic lõi để đảm bảo tiêu chuẩn Clean Architecture.
