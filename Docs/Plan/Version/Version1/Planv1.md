# Phân tích Thiết kế & Kế hoạch Triển khai (Plan v1)
*Dự án: Hệ thống Quản lý Ngân sách, Mua sắm & Thanh toán nội bộ (Budget & Procurement Web App)*

Dựa trên toàn bộ tài liệu từ thư mục `Docs`, dưới đây là bản tổng hợp phân tích sâu sắc về bài toán, giải pháp kiến trúc và định hướng triển khai.

---

## 1. Mục tiêu và Giải pháp Tối ưu

### Vấn đề hiện tại
- Thiếu kiểm soát ngân sách theo thời gian thực (chi lạm quỹ).
- Quy trình giấy tờ thủ công, tạm ứng kéo dài, khó đối trừ công nợ.
- Luồng phê duyệt bị "hardcode" cứng nhắc, khó bảo trì.

### Giải pháp cốt lõi
1. **Pre-budget Control (Cơ chế Giữ chỗ):** Ngay khi tạo phiếu, hệ thống tạo `BudgetTransaction` ở trạng thái Pending để khóa số tiền. Ngăn chặn triệt để "Zero Over-budgeting".
2. **Automated Advance Clearance:** Hệ thống tự động so sánh số tiền "Thực chi" và "Tạm ứng" để tự động ra quyết định thu hồi hay chi bù ngân sách.
3. **Dynamic Limit-based Approval:** Luồng phê duyệt thông minh uốn nắn theo hạn mức tài chính (`Limit`) và thứ tự (`Priority`), không cần cấu hình cứng theo từng người.

---

## 2. Phân tích Kiến trúc Hybrid Workflow (Sự Kết Hợp Hoàn Hảo)

Hệ thống ứng dụng kiến trúc **Macro-Micro Workflow**, kết hợp sức mạnh của 2 mô hình quy trình phổ biến nhất:

### Tầng Macro (Human-centric): Jira-style Workflow
- Quản lý trạng thái (`Status`), nút bấm (`Transition`), logic kiểm tra quyền hạn (`Condition`), và xác thực dữ liệu (`Validator`).
- Đảm bảo trải nghiệm Clean UI, tính pháp lý chặt chẽ (phải đính kèm file, ghi lý do) mà không bị "lag" hệ thống.
- **Sandbox Scripting Engine:** (Dùng `isolated-vm` trên Node.js) để thực thi động các kịch bản Condition/Validator mà quản trị viên cấu hình.

### Tầng Micro (System-centric): Node-based Workflow
- Quản lý các hành động phụ (Side-effects) như Gọi API Ngân hàng, Gửi Slack, Gửi Email.
- Chỉ được kích hoạt thông qua **Post-Function** sau khi Transition của Jira-style đã thành công.

---

## 3. Kiến Trúc Công Nghệ TypeScript & Tiêu chuẩn SOLID

Nếu chọn **TypeScript** làm ngôn ngữ chính (Fullstack), kiến trúc sẽ được xây dựng trên nền tảng sau để đảm bảo tiêu chuẩn thiết kế phần mềm sạch (Clean Architecture) và nguyên tắc **SOLID**:

### Nền tảng Backend: NestJS
**NestJS** là framework backend TypeScript mạnh mẽ nhất hiện nay, được thiết kế theo hướng module hóa và hỗ trợ sẵn **Dependency Injection (DI)** – yếu tố quyết định để áp dụng SOLID.
- **Single Responsibility Principle (SRP):** Tách biệt rõ ràng giữa `Controllers` (xử lý HTTP request), `Services / Use Cases` (chứa Business logic) và `Repositories` (Tương tác Database).
- **Open/Closed Principle (OCP):** NestJS hỗ trợ `Guards`, `Interceptors`, `Pipes` và `Custom Decorators`. Ta có thể mở rộng tính năng (ví dụ chặn quyền dựa vào Nodeflow) mà không cần sửa code cốt lõi.
- **Liskov Substitution & Interface Segregation (LSP & ISP):** Sử dụng các `interface` nhỏ gọn. Ví dụ: thay vì inject cả `EmailService`, ta định nghĩa `INotificationProvider` để dễ dàng đổi sang SMS/Slack mà không vỡ hệ thống.
- **Dependency Inversion Principle (DIP):** Các Service giao tiếp với Database qua interface của `Repository` (TypeORM) thay vì gọi thẳng SQL. Framework tự động tiêm (Inject) các phụ thuộc vào Constructor.

### ORM Layer: TypeORM (với Data Mapper Pattern)
Để làm việc với **MSSQL**, **TypeORM** là sự lựa chọn hoàn hảo. Bằng cách dùng Data Mapper pattern, ta tách biệt hoàn toàn Object (Entity) khỏi logic lưu DB, giúp mô hình hóa Domain Driven Design (DDD) dễ dàng.

### Frontend: Next.js (React) hoặc Nuxt (Vue)
- **State Management:** Dùng Zustand hoặc Redux Toolkit theo hướng Slice (SRP).
- **UI Components:** Tailwind CSS kết hợp Shadcn UI. Tách biệt Presentational Components (UI) và Container Components (Logic dữ liệu) để dễ tái sử dụng.
- **Visual Node Builder:** Sử dụng `React Flow` áp dụng các custom hooks để tách biệt logic biểu đồ và logic giao diện.

---

## 4. Cấu trúc Database Core

Hệ thống chia làm 6 cụm bảng lớn:
1. **Master Data:** Employee, Department, Product, Expense.
2. **Budgeting:** Period, Budget, BudgetTransaction.
3. **Purchasing:** Request, Purchase.
4. **Payment/Advance:** Payment, Advance, AdvancePayment (Bảng liên kết đối trừ).
5. **Approval:** ApprovalTree, ApprovalDetail, ApprovalTransactionHistory.
6. **Workflow & Registry:** WorkflowStatus, Transition, TransitionFunction, SysConditionDictionary, SysValidatorDictionary.

---

## 5. Lộ trình Triển khai Tổng Thể (Roadmap)

- **Phase 1: Foundation & Master Data** (Khởi tạo DB, các bảng danh mục).
- **Phase 2: Core Workflow & Approval Engine** (Xây dựng thông dịch viên Sandbox, logic kéo thả Jira-style).
- **Phase 3: Budget Management** (Quản lý ngân sách, cơ chế Giữ chỗ/Thực trừ).
- **Phase 4: Operations & Clearance** (Mua sắm, Tạm ứng, Thanh toán, Tự động đối trừ).
- **Phase 5: Node-based Engine / Post-Function** (Tích hợp hệ thống thông qua n8n hoặc tự build Nodeflow executor).
