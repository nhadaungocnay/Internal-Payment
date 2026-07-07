# KIẾN TRÚC HỆ THỐNG MỚI (NEW SYSTEM ARCHITECTURE)
*Tác giả: Database Architect Persona*
*Dự án: Internal Payment System*

## 1. QUAN ĐIỂM THIẾT KẾ KỸ THUẬT (TECHNICAL PHILOSOPHY)
Dựa trên yêu cầu từ Business Analyst về việc loại bỏ giao diện động (Dynamic Views), kiến trúc hệ thống mới sẽ được xây dựng theo định hướng **Stability First (Ưu tiên tính ổn định)**:
1. **Frontend (Next.js):** Code tĩnh (Static Components) cho toàn bộ Form và Table. Hưởng lợi từ Type Safety của TypeScript. Menu (Sidebar) vẫn đọc từ API (bảng `AppMenu`).
2. **Backend (NestJS):** Loại bỏ hoàn toàn `DynamicModelController`. Mỗi module (Budget, Request, Payment) sẽ có Controller, Service và DTO riêng biệt, sử dụng Class-validator để chặn dữ liệu rác ngay từ tầng Router.
3. **Database (TypeORM):** Giữ nguyên mô hình Relational Schema hiện tại nhưng dọn dẹp (drop) các bảng cấu hình rác (`UIView`, `UIAction`). Đảm bảo Foreign Keys và Constraints (NOT NULL) được set chặt chẽ.

---

## 2. KIẾN TRÚC DATABASE (SCHEMA DESIGN)
Dựa vào `databaseschema.md`, lược đồ CSDL được gom thành 5 nhóm Domain chính:

### 2.1. Cụm Core & Identity (Menu Động)
- `User`, `Role`, `RolePermission`.
- `AppMenu`: Chứa cấu trúc Tree Menu (Parent/Child). Có trường `Roles` để BE quyết định user đăng nhập được trả về cây menu nào.

### 2.2. Cụm Master Data (Danh mục)
- `Department`: Có quan hệ Self-referencing (`ParentDepartmentId`) để tạo Org Chart.
- `Employee`: Map 1-1 với `User`. Có `DepartmentId` và `PositionId`.
- `Product`, `Unit`, `ExpenseCategory`, `ExpenseSubCategory`.

### 2.3. Cụm Budget (Ngân sách - Cực kỳ nhạy cảm)
Cụm này thiết kế để Audit 100% dòng tiền.
- `Period`, `Budget`.
- `BudgetPeriod`: Bảng cốt lõi chứa `allocatedAmount` và `usedAmount`.
- `BudgetTransaction`: Bảng Log Audit. Bắt buộc tạo ra mỗi khi tiền bị HOLD, SPENT hoặc REFUND.
- `BudgetTransfer`: Bảng ghi nhận luân chuyển tiền.

### 2.4. Cụm Transactions (Nghiệp vụ cốt lõi)
- `Request` (1) - (N) `RequestDetail`.
- `Advance` (1) - (N) `AdvanceDetail`.
- `Payment` (1) - (N) `PaymentDetail`. Bảng này đặc biệt quan trọng vì chứa `advanceId` để làm nghiệp vụ Hoàn Ứng (Clearance).

### 2.5. Cụm Workflow & Approval Engine
- `ApprovalTree` (1) - (N) `ApprovalDetail`: Lưu cấu trúc duyệt (Ai duyệt, Limit bao nhiêu, Priority mấy).
- `WorkflowStatus` và `WorkflowTransition`.
  - **Lưu ý:** Bảng `WorkflowStatus` được bổ sung thêm cột `Properties` (Kiểu JSON). Đây là thiết kế chuẩn Jira để nhúng các cờ logic vào trạng thái (VD: `{"editable": false}` dùng để khóa không cho Enduser sửa phiếu khi đã thoát khỏi trạng thái Open).
- `SystemPropertyDictionary`: Bảng từ điển cấu hình. Chứa danh sách các Properties khả dụng (VD: `editable`, `require_attachment`) để load lên UI cho Admin tick chọn lúc cấu hình Status, thay vì phải gõ JSON tay.
- `WorkflowScriptRegistry`: Nơi lưu các đoạn mã Code JS (Dưới dạng chuỗi Text) để chạy Post-Functions, Validators, và Conditions.

---

## 3. KIẾN TRÚC BACKEND (NESTJS)
Hệ thống chuyển từ mô hình "God Controller" sang Feature-based Module.

### 3.1. Cấu trúc thư mục (10 Core Modules)
Theo chuẩn kiến trúc V10, Backend sẽ được chia thành đúng 10 Module độc lập khớp với thiết kế CSDL (Không chia theo Role người dùng):
```
src/
  ├── core/                # Cốt lõi (Filters, Interceptors, Decorators, Guards)
  ├── database/            # Config DB, TypeORM Migrations
  ├── modules/
  │   ├── auth/            # JWT, Login
  │   ├── org/             # 1. Organization
  │   ├── budget/          # 2. Budget
  │   ├── product/         # 3. Product
  │   ├── expense/         # 4. Expense
  │   ├── workflow/        # 5. Workflow (Kèm Sandbox isolated-vm)
  │   ├── transaction/     # 6. Transaction (Lịch sử giao dịch chung)
  │   ├── request/         # 7. Request
  │   ├── approval/        # 8. Approval (Hybrid Engine)
  │   ├── advance/         # 9. Advance
  │   └── payment/         # 10. Payment
  └── shared/              # Utils, EmailService
```

### 3.2. Động cơ Script An Toàn (Isolated VM)
Để chạy các Post-functions lưu trong `WorkflowScriptRegistry`, Backend sẽ sử dụng thư viện `isolated-vm` của NodeJS.
Điều này tạo ra một Sandbox (môi trường cách ly). Giả sử User cố tình viết mã `process.exit()` vào Post-function, Sandbox sẽ chặn lại, không làm sập server chính.

### 3.3. Đảm bảo tính ACID bằng TypeORM QueryRunner
Mọi giao dịch liên module (Ví dụ Submit Request -> Hold Budget) BẮT BUỘC phải dùng chung 1 QueryRunner để nếu Budget báo hết tiền, Tờ trình lập tức Rollback.
```typescript
const queryRunner = dataSource.createQueryRunner();
await queryRunner.startTransaction();
try {
   await RequestService.create(req, queryRunner);
   await BudgetService.holdFund(amount, queryRunner);
   await queryRunner.commitTransaction();
} catch(e) {
   await queryRunner.rollbackTransaction();
}
```

---

## 4. TÀI LIỆU REST API (API PREVIEW)
Một số endpoint mẫu minh họa kiến trúc mới (Thay thế cho `/api/data/:modelName`).

**Menu API:**
- `GET /api/v1/system/menus`
  - *Response:* Trả về mảng JSON dạng Tree (Children). Frontend dựa vào đây đẻ ra Sidebar.

**Budget API (Cốt lõi):**
- `POST /api/v1/budgets/allocate`
  - *Payload:* Bảng Ma trận ngân sách (Mảng các BudgetId, PeriodId, Amount).
- `GET /api/v1/budgets/availability?budgetId=123`
  - *Response:* Trả về `{ availableAmount, status }`.

**Transaction API:**
- `POST /api/v1/transactions/requests`
  - *Payload:* Form tạo Request tĩnh.
- `POST /api/v1/transactions/requests/:id/submit`
  - *Hành động:* Backend mở DB Transaction, gọi Budget Service, gọi Approval Service.

**Approval API:**
- `POST /api/v1/approval/inbox` -> List tờ trình đang chờ tôi duyệt.
- `POST /api/v1/approval/:id/decision`
  - *Payload:* `{ action: "APPROVE" | "REJECT", comment: "..." }`

---

## 5. KIẾN TRÚC FRONTEND (NEXT.JS)
Từ bỏ XML Views, chúng ta quay lại kiến trúc Component-based mạnh mẽ.

**Công nghệ lõi:**
- **Framework:** Next.js (App Router).
- **Styling:** Tailwind CSS (Nhanh, dễ custom UI Premium/Dark Mode).
- **Data Fetching:** TanStack Query (React Query) - Xử lý caching và loading states.
- **Form Management:** React Hook Form + Zod (Validation siêu mạnh ở Client).

**Cấu trúc Component & Routing (Module-based Architecture V10):**
Tuân thủ tuyệt đối định dạng V10, loại bỏ hoàn toàn các thư mục chia theo Role (`/admin`, `/finance`, `/portal`). Mọi thứ được quy hoạch theo 10 tính năng cốt lõi nằm trong một `GlobalLayout` duy nhất:
```
src/
  ├── app/ (hoặc pages/)
  │   ├── (auth)/login/page.tsx
  │   ├── (dashboard)/               # Sử dụng chung 1 GlobalLayout.tsx
  │   │   ├── org/
  │   │   ├── budget/
  │   │   ├── product/
  │   │   ├── expense/
  │   │   ├── workflow/
  │   │   ├── transaction/
  │   │   ├── request/
  │   │   ├── approval/
  │   │   ├── advance/
  │   │   └── payment/
  ├── components/
  │   ├── layout/GlobalLayout.tsx    # Layout duy nhất cho toàn hệ thống
  │   ├── layout/DynamicSidebar.tsx  # Call API bảng AppMenu để render theo quyền
  │   ├── ui/                        # Button, DataTable, Modals
  │   └── features/                  # Các khối logic riêng (BudgetCard...)
```
