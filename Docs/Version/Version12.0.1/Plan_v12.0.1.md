# KẾ HOẠCH FIX TOÀN DIỆN DATABASE ENTITIES & UI VIEWS (VERSION 12.0.1)

**Author:** Antigravity (Acting as Database Architect & Backend Engineer)
**Status:** DRAFT (Chờ duyệt)

---

## 1. PHÂN TÍCH LỖI VÀ MỨC ĐỘ ẢNH HƯỞNG
Người dùng phản ánh tình trạng lỗi 500 khi lưu Form trên toàn bộ hệ thống.
Thông qua việc viết Script kiểm tra chéo (`validate_schema.js`) giữa cấu trúc XML trong UI Views (`sys_ui_views`) và định nghĩa của TypeORM Entity trong source code, tôi phát hiện ra **sự thiếu sót nghiêm trọng trong quá trình thiết kế Database của các Phase trước**:

1. Mọi Business Entity (`Department`, `Employee`, `Product`, `Advance`, `Request`, `Payment`, v.v.) hiện tại đều CHỈ CÓ các trường mặc định chung (`PrimaryKey`, `CreationTimestamp`, `CreatedBy`, `ModificationTimestamp`, `ModifiedBy`, `SEQ`).
2. **HOÀN TOÀN THIẾU TẤT CẢ CÁC TRƯỜNG NGHIỆP VỤ** (ví dụ `categoryCode`, `price`, `description`, `managerId`, v.v.).
3. Kết quả là khi Frontend submit dữ liệu, Backend không tìm thấy cột tương ứng trong Entity nên bỏ qua, dẫn đến lỗi Insert SQL (do thiếu các ràng buộc NOT NULL hoặc insert vào Object rỗng).

## 2. PHƯƠNG ÁN KỸ THUẬT (TECHNICAL PLAN)

### 2.1. Cập nhật Entity Types (Backend)
Tiến hành bổ sung các cột nghiệp vụ bị thiếu vào các Entity tương ứng dựa theo XML UI Views:
- **`Department`**: `managerId`, `isActive`, `description`
- **`Employee`**: `fullName`, `positionId`, `dateOfBirth`, `joinDate`
- **`Product`**: `categoryId`, `price`, `description`
- **`Period`**: `startDate`
- **`BudgetPeriod`**: `allocatedAmount`, `usedAmount`
- **`BudgetTransfer`**: `transferCode`, `fromBudgetPeriodId`, `toBudgetPeriodId`, `amount`
- **`Request`**: `requestCode`, `title`, `budgetId`, `reason`, `totalAmount`, `status`
- **`Advance`**: `advanceCode`, `title`, `employeeId`, `amount`, `expectedClearanceDate`, `reason`, `status`
- **`Payment`**: `paymentCode`, `title`, `amount`, `paymentMethod`, `bankAccount`, `bankName`, `status`

*Ghi chú: Kiểu dữ liệu sẽ được ánh xạ tương ứng (`varchar`, `number`, `boolean`, `date`, `uuid` cho ManyToOne).*

### 2.2. Xử lý các cột Timestamp
- Toàn bộ Entity đã được cập nhật sử dụng `@CreateDateColumn()` và `@UpdateDateColumn()` thay vì dùng `@Column` thông thường để TypeORM tự lo logic ngày tháng. (Đã làm ở bước hotfix đầu tiên).

### 2.3. Cập nhật db_schema_draft.md
- Ghi log lại cấu trúc mới vào `_workspace/db_schema_draft.md` đúng với yêu cầu của vai trò Database Architect.

## 3. THỨ TỰ THỰC HIỆN
1. **[Planning]** Phê duyệt kế hoạch Version 12.0.1 (Phase Fix Entities).
2. **[Execution]** Update `db_schema_draft.md`.
3. **[Execution]** Viết script Node.js hoặc cập nhật thủ công các file TypeORM Entity kể trên.
4. **[Execution]** Restart Backend để TypeORM auto-sync CSDL SQLite (`synchronize: true`).
5. **[QA]** Test thử 3 form: Request, Advance, Payment để đảm bảo không còn lỗi 500.
6. **[Logging]** Đánh dấu hoàn thành trong `task.md`.
