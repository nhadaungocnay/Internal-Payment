# Kế hoạch Xây dựng Ứng dụng Quản lý Ngân sách và Mua sắm (Budget & Procurement Web App)

Dựa trên phân tích tệp cơ sở dữ liệu `Budget_v2.ndm2` (dữ liệu mô hình MSSQL), hệ thống này là một giải pháp quản trị nội bộ toàn diện (ERP-like) tập trung vào Quản lý Ngân sách (Budgeting), Mua sắm (Procurement) và Quy trình phê duyệt động (Dynamic Approval Workflows).

Dưới đây là bản phân tích và kế hoạch triển khai ứng dụng Web.

---

## 1. Phân tích Cấu trúc Dữ liệu hiện tại

Hệ thống được chia thành 6 nhóm dữ liệu cốt lõi:

### 1.1. Nhóm Quản lý Ngân sách (Budget Management)
- **Các bảng:** `Period`, `BudgetPeriod`, `Budget`, `BudgetTransaction`, `BudgetApprovalTree`, `BudgetTransfer`, `BudgetChange`.
- **Chức năng:** Quản lý ngân sách theo từng kỳ, phân bổ ngân sách, ghi nhận các giao dịch tăng giảm, điều chuyển ngân sách giữa các phòng ban/kỳ và kiểm soát hạn mức ngân sách cấp phép.

### 1.2. Nhóm Yêu cầu & Mua sắm (Purchasing)
- **Các bảng:** `RequestTemplate`, `RequestTemplateDetail`, `Request`, `RequestDetail`, `RequestDetailPurchase`, `Purchase`, `PurchaseDetail`.
- **Chức năng:** Quản lý các phiếu yêu cầu mua hàng từ các bộ phận (có sử dụng template), chi tiết hàng hóa cần mua, và liên kết chúng với các quyết định mua sắm thực tế.

### 1.3. Nhóm Thanh toán & Tạm ứng (Payments & Advances)
- **Các bảng:** `Payment`, `PaymentDetail`, `Advance`, `AdvancePayment`.
- **Chức năng:** Quản lý các khoản thanh toán cho nhà cung cấp hoặc các khoản tạm ứng cho nhân viên.

### 1.4. Nhóm Quy trình Phê duyệt (Approval Workflows)
- **Các bảng:** `Approval`, `ApprovalGroup`, `ApprovalTree`, `ApprovalMapping`, `ApprovalDetail`, `ApprovalTransactionHistory`, `Department`, `Employee`, `AprrovalPosition`.
- **Chức năng:** Xây dựng một luồng phê duyệt động cực kỳ phức tạp. Cho phép thiết lập cây phê duyệt nhiều cấp, dựa trên chức vụ, hạn mức tiền (Limit), độ ưu tiên (Priority), và có ghi nhận lịch sử phê duyệt chặt chẽ.

### 1.5. Nhóm Cấu hình Quy trình Động (Dynamic Workflow Engine)
- **Các bảng:** `Workflow`, `WorkflowStatus`, `Status`, `Transition`, `WorkflowStatusTransition`, `WorkflowHistory`, `Transaction`, `TransactionType`.
- **Chức năng:** Cấu hình các trạng thái luân chuyển của bất kỳ nghiệp vụ nào (VD: Nháp -> Chờ Duyệt -> Đã Duyệt -> Hoàn thành) thông qua các Transition.

### 1.6. Nhóm Danh mục & Dữ liệu tham chiếu (Master Data)
- **Các bảng:** `Product`, `ProdcutCategory`, `ProductSubCategory`, `Expense`, `ExpenseCategory`, `Unit`, `ProductUnit`.
- **Chức năng:** Quản lý danh mục hàng hóa, đơn vị tính và các khoản mục chi phí.

---

## 2. Đề xuất Kiến trúc Công nghệ (Tech Stack)

Do database model định dạng cho **MSSQL**, kiến trúc hệ thống nên được xây dựng để tận dụng sức mạnh của cơ sở dữ liệu quan hệ kết hợp với UI/UX hiện đại.

- **Frontend (Web App):** 
  - **Framework:** Next.js (React) hoặc Vue (Nuxt.js).
  - **Styling:** Tailwind CSS + Shadcn UI / MUI (tạo các dashboard quản trị hiện đại, chuyên nghiệp).
  - **State Management:** Zustand / Redux / React Query.
- **Backend (API):**
  - **Framework:** .NET Core Web API (Phù hợp nhất với MSSQL) hoặc Node.js (NestJS / Express).
  - **ORM:** Entity Framework Core (nếu dùng .NET) hoặc Prisma / TypeORM (nếu dùng Node.js).
- **Database:** Microsoft SQL Server (như cấu hình trong file `objectType: Server_MSSQL`).

---

## 3. Lộ trình Triển khai (Development Roadmap)

### Phase 1: Nền tảng & Quản lý Danh mục (Master Data)
- Khởi tạo Base Project (Frontend, Backend, Database migrations).
- Xây dựng module Quản lý Nhân sự, Phòng ban (`Employee`, `Department`, `AprrovalPosition`).
- Xây dựng module Quản lý Danh mục: Sản phẩm (`Product`), Chi phí (`Expense`), Đơn vị tính (`Unit`).

### Phase 2: Core Workflow Engine & Phê duyệt
- Xây dựng module quản lý **Quy trình (Workflow)**: Định nghĩa Status, Transition.
- Xây dựng module quản lý **Luồng Phê duyệt (Approval)**: Thiết lập Approval Tree, Approval Mapping theo hạn mức và thứ tự.
- *Đây là tính năng lõi phức tạp nhất, cần kiểm thử kỹ các logic tự động gán người duyệt.*

### Phase 3: Quản lý Ngân sách (Budgeting)
- Quản lý danh sách Ngân sách, cấu hình Kỳ ngân sách (`Period`, `BudgetPeriod`).
- Thực hiện các nghiệp vụ cấp phép, điều chuyển và thay đổi ngân sách (`BudgetTransfer`, `BudgetChange`).
- Dashboard theo dõi ngân sách còn lại theo thời gian thực.

### Phase 4: Mua sắm & Giao dịch (Procurement Operations)
- Xây dựng quy trình tạo Yêu cầu mua sắm (`Request`), sử dụng `RequestTemplate`.
- Tích hợp Quy trình Phê duyệt (Phase 2) vào Yêu cầu Mua sắm (chặn nếu vượt quá ngân sách ở Phase 3).
- Chức năng tạo đơn hàng mua (`Purchase`) và theo dõi Thanh toán / Tạm ứng (`Payment`, `Advance`).

### Phase 5: Báo cáo & Tối ưu (Reporting & Optimization)
- Xây dựng Dashboard tổng quan cho Giám đốc/Quản lý: Dòng tiền, Biến động ngân sách, Các phiếu chờ duyệt.
- Tối ưu hiệu năng, caching.
- Bổ sung Audit Logs đầy đủ.

---

> [!TIP]
> **Khuyến nghị:** Vì tính chất các luồng Approval và Workflow rất phức tạp và liên kết chéo với nhiều Transaction, chúng ta nên triển khai các tính năng theo định hướng **Domain-Driven Design (DDD)** trên Backend để tránh việc logic bị rối khi số lượng bảng tăng lên.
