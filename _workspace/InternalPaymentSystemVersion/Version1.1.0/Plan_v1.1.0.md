# Kế hoạch Tổng Chuẩn hoá Database Schema & Audit Fields

Dựa trên yêu cầu `[PLAN]`, đây là kế hoạch "đại phẫu thuật" toàn diện nhằm chuẩn hoá 100% cấu trúc Database theo đúng thiết kế Enterprise, triệt tiêu mọi sự chắp vá và lộn xộn ở các Phase trước.

## 1. Chuẩn hoá Tên Bảng (Table Naming)

**Tài liệu tham chiếu:** Toàn bộ bảng đều phải sử dụng định dạng **Singular PascalCase** (Số ít).
**Hành động:** 
- Đổi tên tất cả các `@Entity('TableName')` trong `src/entities/` đang sai chuẩn về dạng Singular PascalCase:
  - `User` ➡️ `User`
  - `Department` ➡️ `Department`
  - `Role` ➡️ `Role`
  - `Expense` ➡️ `Expense`
  - `Product` ➡️ `Product`
  - `WorkflowHistory` ➡️ `WorkflowHistory`
  - `transaction` ➡️ `Transaction`
  - `transaction_type` ➡️ `TransactionType`
  - Các bảng Master Data & Workflow đang dùng số nhiều / snake_case.

## 2. Chuẩn hoá Khóa Chính (Primary Key)

**Tài liệu tham chiếu:** Cột khóa chính của đa số các bảng lớn đều phải là `PrimaryKey`.
**Hành động:** 
- Đổi thuộc tính `id` thành `PrimaryKey` cho tất cả các file Entity trong thư mục `backend/src/entities/budget/` (Phase 2).
- Cập nhật lại các quan hệ `@JoinColumn({ referencedColumnName: 'PrimaryKey' })` ở tất cả các bảng.

## 3. Tổng Chuẩn hoá các trường Audit (Created/Updated)

**Vấn đề:** Hiện tại rất lộn xộn giữa `CreatedAt`, `CreatedAt`, `CreatedAt`. Chưa hề có `UpdatedBy` và `CreatedBy` rất thiếu thốn.
**Hành động:**
- Mở file `BaseEntity` (`backend/src/entities/core/Base.entity.ts`), bổ sung thêm 2 cột:
  - `@Column({ type: 'uuid', nullable: true }) CreatedBy: string;`
  - `@Column({ type: 'uuid', nullable: true }) UpdatedBy: string;`
  *(Lưu ý: Chúng ta sẽ lưu **UUID (PrimaryKey)** của User thay vì Username. Lý do là Username có thể bị thay đổi, còn UUID thì bất biến, đồng thời cho phép JOIN ngược lại bảng User để lấy họ tên, phòng ban một cách chính xác nhất).*
  (Bằng cách đưa vào `BaseEntity`, toàn bộ các bảng trong hệ thống kế thừa từ BaseEntity sẽ tự động có 4 trường: `CreatedAt`, `UpdatedAt`, `CreatedBy`, `UpdatedBy`).
- **Sửa lại các bảng ngoại lệ:**
  - `transaction` và `WorkflowHistory`: Đổi `CreatedAt` thành `CreatedAt` cho đồng bộ.
  - `BudgetTransfer` và `BudgetChange`: Đổi `CreatedAt` thành `CreatedAt`.
  - Giữ nguyên `TransactionDate` cho `BudgetTransaction` và `ExpenseTransaction` vì đó là sổ cái (Ngày ghi sổ).

## 4. Chuẩn hoá Khóa Ngoại (Foreign Key)
- Sửa cột `ParentDepartmentId` (chữ d viết thường) thành `ParentDepartmentID` trong `Department.entity.ts`.

## 5. Cập nhật Toàn bộ Tài liệu (Document Synchronization)
- Mở tất cả các file thiết kế trong `InternalPaymentSystem/` và Workspace (`_workspace/db_schema_draft.md`, v.v.).
- Tìm và thay thế toàn bộ tên bảng số nhiều/snake_case thành số ít.
- Cập nhật lại thông tin Khóa chính (`id` -> `PrimaryKey`) ở các Module bị lệch.
- Cập nhật định nghĩa các trường Audit cho đồng bộ (xóa bỏ `CreatedAt`, `CreatedAt`).

## 6. Các bước thực hiện Kỹ thuật
1. Cập nhật đồng loạt các file tài liệu trong `InternalPaymentSystem/` và Workspace.
2. Sửa file `Base.entity.ts` bổ sung `CreatedBy`, `UpdatedBy`.
3. Sửa hàng loạt `@Entity()` trong thư mục `src/entities/`.
4. Sửa `id` thành `PrimaryKey` và cập nhật các relation `JoinColumn`.
5. Đổi tên `CreatedAt` và `CreatedAt` thành `CreatedAt` trong Code.
6. Cập nhật các Controller/Service đang gọi `.id` hoặc truy vấn sai tên bảng.
7. Compile lại source code backend `npm run build` để rà soát và fix triệt để lỗi TypeScript.
8. Drop database cũ và khởi động lại Server để TypeORM tự động sinh Database chuẩn mới.
9. Đồng bộ lại sơ đồ qua GitNexus (`[UPGITNEXUS]`).

## User Review Required
> [!WARNING]
> Đợt tổng chuẩn hoá này quy mô cực lớn (impact toàn bộ hệ thống). Database SQLite hiện tại (dev.sqlite) sẽ bị reset hoàn toàn. Dữ liệu test cũ sẽ mất. Tuy nhiên, đổi lại chúng ta sẽ có một kiến trúc chuẩn mực 100%.
> Bạn hãy review bản Kế hoạch (Implementation Plan) và bấm **Proceed** nếu đồng ý thực thi ngay!
