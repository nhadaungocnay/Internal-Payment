# MODULE MASTER DATA - THIẾT KẾ HỆ THỐNG CHI TIẾT
*Tác giả: BA & Systems Architect*
*Nguồn: Phase1_MasterData.md + databaseschema.md (Schema: Org, Expense, Product)*

---

## 1. TỔNG QUAN & VAI TRÒ

Module Master Data là **xương sống (Backbone)** của toàn bộ hệ thống. Mọi module nghiệp vụ khác (Budget, Request, Payment) đều tham chiếu (Foreign Keys) về đây. Nếu dữ liệu Master Data bẩn hoặc thiếu, toàn bộ hệ thống sẽ sụp đổ từ gốc.

**3 cụm Schema chính:**
- **Org:** Department, Employee, ApprovalPosition, ApprovalTree, ApprovalDetail, Approval, ApprovalDelegation.
- **Expense:** ExpenseCategory → ExpenseSubCategory → Expense (Cây 3 cấp).
- **Product:** ProductCategory → ProductSubCategory → Product → Unit → ProductUnit (Cây 3 cấp + Đơn vị tính).

---

## 2. THIẾT KẾ DATABASE

### 2.1. Cụm Org (Cơ cấu tổ chức)
| Bảng | Vai trò | Quan hệ chính |
|---|---|---|
| `Department` | Phòng ban (Flat Structure) | Self-referencing qua `ParentDepartmentId` (OrgChart) |
| `Employee` | Nhân viên | FK → Department, Map 1-1 với User |
| `ApprovalPosition` | Chức vụ phê duyệt | Chứa `DefaultPriority`, `DefaultLimit` |
| `ApprovalTree` | Cây phê duyệt | Là Header, chứa N dòng ApprovalDetail |
| `ApprovalDetail` | Chi tiết từng bậc duyệt | FK → ApprovalTree, Employee, Position |
| `ApprovalDelegation` | Ủy quyền khi sếp đi vắng | `FromDate`/`ToDate` + `DelegatorID`/`DelegateeID` |

### 2.2. Cụm Expense (Cây chi phí 3 cấp)
```
ExpenseCategory (Cấp 1: Chi phí Marketing)
  └── ExpenseSubCategory (Cấp 2: Chạy Ads FB)
        └── Expense (Cấp 3: Ads Facebook tháng 6)
```
- Khi tạo Tờ trình, user BẮT BUỘC chọn đến Cấp 3 (`Expense`).
- Thiết kế Foreign Key: `Expense.SubCategoryID` → `ExpenseSubCategory.CategoryID` → `ExpenseCategory`.

### 2.3. Cụm Product (Cây sản phẩm 3 cấp)
```
ProductCategory (Cấp 1: Thiết bị IT)
  └── ProductSubCategory (Cấp 2: Laptop)
        └── Product (Cấp 3: MacBook Pro M4)
              ├── DefaultExpenseID → Expense (Tự map chi phí)
              ├── DefaultUnitID → Unit (Đơn vị tính mặc định)
              └── ProductUnit (Bảng trung gian: Nhiều đơn vị quy đổi)
```
- `Product.DefaultExpenseID`: Khi user chọn sản phẩm, hệ thống tự fill mã chi phí hạch toán → Giảm 80% lỗi nhập liệu.
- `ProductUnit`: Bảng trung gian lưu quy đổi đơn vị theo thời gian (`BeginDate`/`EndDate`).

---

## 3. THIẾT KẾ BACKEND (NestJS)

### 3.1. Cấu trúc Module
```
src/modules/
  ├── org/
  │   ├── org.module.ts
  │   ├── org.controller.ts        ← Gộp Department, Employee, Position, Delegation
  │   ├── org.service.ts           ← Service duy nhất xử lý tất cả Org entities
  │   └── dto/
  │       ├── create-department.dto.ts
  │       ├── create-employee.dto.ts
  │       └── create-position.dto.ts
  ├── approval/
  │   ├── approval.module.ts
  │   ├── approval.controller.ts   ← CRUD ApprovalTree, ApprovalDelegation
  │   ├── approval.service.ts      ← Hybrid sync (Nodes JSON ↔ ApprovalDetail)
  │   └── dto/
  │       ├── create-approval-tree.dto.ts
  │       └── create-approval-delegation.dto.ts
  ├── expense/
  │   ├── expense.module.ts
  │   └── (CRUD cho 3 cấp Category → SubCategory → Expense)
  └── product/
      ├── product.module.ts
      └── (CRUD cho 3 cấp + Unit + ProductUnit)
```

### 3.2. API Endpoints
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/api/v1/departments` | Danh sách phòng ban (Tree format) |
| GET | `/api/v1/employees?departmentId=X` | Nhân viên theo phòng |
| GET | `/api/v1/expenses?subCategoryId=X` | Cascade: Chọn cấp 2 → Lọc cấp 3 |
| GET | `/api/v1/products?subCategoryId=X` | Cascade: Chọn cấp 2 → Lọc sản phẩm |
| POST | `/api/v1/approval-trees` | Tạo cây phê duyệt + Detail |
| POST | `/api/v1/delegations` | Tạo ủy quyền (Validate trùng ngày) |

### 3.3. Business Logic quan trọng
- **Cascade Delete Protection:** KHÔNG được xóa `ExpenseCategory` nếu vẫn còn `ExpenseSubCategory` con. Backend phải check trước khi DELETE.
- **Employee-User Sync:** Khi tạo Employee, tự động tạo User tương ứng (hoặc liên kết). Nếu Employee bị `Active = false`, User cũng bị disable đăng nhập.
- **Delegation Overlap Validation:** Không cho phép tạo 2 lệnh ủy quyền trùng khoảng thời gian cho cùng 1 người.

---

## 4. THIẾT KẾ FRONTEND (Next.js)

### 4.1. Cấu trúc Routing
```
/org/departments     → DataGrid + Inline Edit
/org/employees       → DataGrid + Form Modal
/org/approval-trees  → Drag & Drop Builder
/org/delegations     → Calendar View

/expense/categories  → Tree View (3 cấp mở rộng)
/product/categories  → Tree View (3 cấp + Unit mapping)
```

### 4.2. Component đặc biệt
- **CascadeSelect:** Component chọn từ Cha → Con → Chi tiết. Khi chọn Category → Tự filter SubCategory → Tự filter Expense/Product.
- **ApprovalTreeBuilder:** UI kéo thả (Drag & Drop). Cấp duyệt Priority thấp nằm trên. Mỗi cấp có Input: Chọn Nhân viên/Chức vụ, Nhập Limit, Chọn ApprovalType (ANY/ALL).
- **DelegationCalendar:** Hiển thị lịch ủy quyền dạng Gantt Chart, dễ phát hiện trùng lặp.

---

## 5. ƯU ĐIỂM
1. **Cây chi phí 3 cấp** cho phép hạch toán cực kỳ chi tiết, phục vụ báo cáo P&L drill-down.
2. **`Product.DefaultExpenseID`** tự động map sản phẩm → chi phí, giảm 80% lỗi nhập liệu.
3. **`ApprovalDelegation`** hỗ trợ Out-of-Office pattern, hệ thống không bao giờ bị "nghẽn duyệt" khi sếp đi vắng.

## 6. KHUYẾT ĐIỂM & RỦI RO

### Rủi ro 1: Denormalization Drift (Trôi dữ liệu denormalize)
- **Mô tả:** Các bảng chứng từ (Request, Payment) đang denormalize `DepartmentName`, `EmployeeName`... Nếu Admin đổi tên phòng ban, các bản ghi cũ không tự cập nhật.
- **Mức độ:** ⚠️ TRUNG BÌNH
- **Khắc phục:** Áp dụng mô hình SCD (Slowly Changing Dimension). Chấp nhận dữ liệu cũ giữ nguyên tên cũ (SCD Type 1). Nếu muốn cập nhật, viết Background Job quét và sync các bảng chứng từ khi Master Data thay đổi.

### Rủi ro 2: Cascade Delete gây mất dữ liệu
- **Mô tả:** Nếu xóa 1 `ExpenseCategory`, và DB đặt `ON DELETE CASCADE`, toàn bộ SubCategory + Expense con sẽ bị xóa theo.
- **Mức độ:** 🔴 NGUY HIỂM
- **Khắc phục:** TUYỆT ĐỐI không dùng CASCADE DELETE. Dùng Soft Delete (Đánh dấu `Active = false`). Backend phải check "Có bản ghi con không?" trước khi disable.

### Rủi ro 3: Delegation bị lợi dụng
- **Mô tả:** Nhân viên cấp dưới được ủy quyền có thể duyệt phiếu có giá trị rất lớn vượt quá thẩm quyền thực tế.
- **Mức độ:** ⚠️ TRUNG BÌNH
- **Khắc phục:** Thêm cột `DelegationLimit` vào bảng `ApprovalDelegation`. Hạn mức ủy quyền không được vượt quá Limit gốc của người ủy quyền.
