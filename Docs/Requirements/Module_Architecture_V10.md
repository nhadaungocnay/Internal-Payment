# ĐẶC TẢ KIẾN TRÚC MODULE HÓA (MODULE-BASED ARCHITECTURE - V10)

**Tác giả:** Business Analyst & Software Architect
**Ngày cập nhật:** 16/06/2026
**Mục tiêu:** Chuyển đổi toàn bộ hệ thống (UI và Source Code) từ mô hình định tuyến theo Vùng người dùng (Admin / Finance / Portal) sang mô hình định tuyến theo Chức năng Cốt lõi (10 Modules) chuẩn ERP.

---

## I. VẤN ĐỀ CỦA KIẾN TRÚC CŨ (V9 trở xuống)
- **Tổ chức Source Code:** Frontend đang chia folder theo vai trò người dùng (Ví dụ: `pages/admin`, `pages/finance`, `pages/portal`). Điều này gây trùng lặp Layout (phải copy code Navbar/Sidebar nhiều lần) và khó khăn khi một màn hình cần dùng chung cho nhiều Role.
- **Tổ chức UI:** Menu bị xé lẻ. Người dùng có nhiều vai trò (Vừa làm quản lý duyệt phiếu, vừa làm Admin hệ thống) phải thoát ra vào lại hoặc đổi đường dẫn URL mới thấy chức năng.
- **Không khớp Database:** Cấu trúc UI/Source Code không đồng bộ với thiết kế dữ liệu chuẩn mực (ndm2).

## II. KIẾN TRÚC MỚI (GLOBAL MODULES)
Hệ thống sẽ được quy hoạch lại thành 10 Module độc lập theo đúng bản vẽ thiết kế CSDL. Toàn bộ Source Code (Cả Frontend lẫn Backend) sẽ được refactor theo cấu trúc này.

### Danh sách 10 Modules:
1. **Org** (Tổ chức - Quản lý nhân sự)
2. **Budget** (Ngân sách)
3. **Product** (Hàng hóa/Sản phẩm)
4. **Expense** (Chi phí)
5. **Workflow** (Quy trình)
6. **Transaction** (Giao dịch)
7. **Request** (Đề nghị)
8. **Approval** (Phê duyệt)
9. **Advance** (Tạm ứng)
10. **Payment** (Thanh toán)

---

## III. TỔ CHỨC SOURCE CODE (FRONTEND - NEXT.JS)

### 1. Thay đổi cấu trúc Thư mục (Routing)
Loại bỏ hoàn toàn các folder `admin/`, `finance/`, `portal/` trong `src/pages/`. Định tuyến (URL) sẽ đi trực tiếp theo tên Module:

```text
frontend/src/pages/
├── org/                   # Thay cho /admin/master-data/department...
│   ├── department.tsx
│   ├── position.tsx
│   └── employee.tsx
├── budget/                # Thay cho /finance/budgets/...
│   ├── period.tsx
│   ├── index.tsx (Hạn mức)
│   ├── transfer.tsx
│   └── change.tsx
├── product/               # Danh mục hàng hóa
├── expense/               # Danh mục chi phí
├── workflow/              # Thay cho /admin/workflows/...
│   ├── index.tsx
│   ├── status.tsx
│   ├── builder.tsx
│   └── registry.tsx
├── transaction/           # Lịch sử giao dịch, Audit
├── request/               # Đề nghị mua sắm / xin chi
├── approval/              # Quản lý luồng duyệt & Hòm thư duyệt
│   ├── tree.tsx
│   └── inbox.tsx
├── advance/               # Tạm ứng
└── payment/               # Thanh toán / Hoàn ứng
```

### 2. Hợp nhất Layout (Global Layout)
- Sẽ chỉ còn một Layout duy nhất: `GlobalLayout.tsx` (Bao gồm TopNav và Sidebar chung).
- Sidebar sẽ đọc từ một file cấu hình `menu.config.ts`.
- **Phân quyền hiển thị (RBAC):** File cấu hình Menu sẽ kiểm tra quyền (Roles / Permissions) của User đăng nhập để ẩn/hiện các Module (Org, Budget...) tương ứng.

---

## IV. TỔ CHỨC SOURCE CODE (BACKEND - NESTJS)

Kiến trúc Backend hiện tại đã được chia Module khá tốt, nhưng cần tinh chỉnh lại cho khớp 1:1 với Frontend và Database:

```text
backend/src/
├── modules/
│   ├── org/               # Import DepartmentEntity, EmployeeEntity
│   ├── budget/            # Chứa BudgetService, PeriodService
│   ├── product/
│   ├── expense/
│   ├── workflow/          # Chứa SandboxService, Registry
│   ├── transaction/       # Core transaction logic
│   ├── request/
│   ├── approval/          # ApprovalEngine
│   ├── advance/
│   └── payment/
```
*Lưu ý:* Việc refactor Backend có thể làm sau vì API hiện tại vẫn gọi được, nhưng Frontend bắt buộc phải tổ chức lại folder Pages và Component để đồng bộ UI.

---

## V. KẾ HOẠCH TRIỂN KHAI (EXECUTION PLAN)
1. **Frontend Routing:** Đổi tên / Di chuyển các file từ `admin/`, `finance/`, `portal/` sang các thư mục module tương ứng (như mô tả ở Mục III).
2. **Layout & Menu:** Tạo `GlobalLayout.tsx` và xây dựng cấu trúc Menu mới với 10 mục. Sửa `_app.tsx` để dùng Global Layout này.
3. **Clean up:** Xóa các Layout thừa (như `AdminLayout.tsx`, `PortalLayout.tsx`). Cập nhật lại các liên kết (Links) bên trong các trang cho đúng URL mới.
4. **Backend (Optional Phase):** Cấu trúc lại folder thư mục trên NestJS cho đồng nhất nếu cần.
