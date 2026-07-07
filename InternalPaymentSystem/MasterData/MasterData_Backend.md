# MASTER DATA - THIẾT KẾ BACKEND CHI TIẾT (NestJS)
*Nguồn: Phase1_MasterData.md + MasterData_System.md*

---

## 1. CẤU TRÚC MODULE

```
src/modules/
  ├── org/
  │   ├── org.module.ts
  │   ├── controllers/
  │   │   ├── department.controller.ts    ← CRUD phòng ban
  │   │   ├── employee.controller.ts      ← CRUD nhân viên
  │   │   ├── approval-tree.controller.ts ← CRUD cây phê duyệt
  │   │   └── delegation.controller.ts    ← CRUD ủy quyền
  │   ├── services/
  │   │   ├── department.service.ts
  │   │   ├── employee.service.ts
  │   │   ├── approval-tree.service.ts
  │   │   └── delegation.service.ts
  │   ├── dto/
  │   │   ├── create-department.dto.ts
  │   │   ├── create-employee.dto.ts
  │   │   ├── create-approval-tree.dto.ts
  │   │   └── create-delegation.dto.ts
  │   └── entities/
  │       ├── Department.entity.ts
  │       ├── Employee.entity.ts
  │       ├── ApprovalPosition.entity.ts
  │       ├── ApprovalTree.entity.ts
  │       ├── ApprovalDetail.entity.ts
  │       └── ApprovalDelegation.entity.ts
  ├── expense/
  │   ├── expense.module.ts
  │   ├── controllers/expense.controller.ts
  │   ├── services/expense.service.ts       ← CRUD 3 cấp (Category/Sub/Expense)
  │   ├── dto/
  │   └── entities/
  └── product/
      ├── product.module.ts
      ├── controllers/product.controller.ts
      ├── services/
      │   ├── product.service.ts
      │   └── product-unit.service.ts       ← Quản lý quy đổi đơn vị
      ├── dto/
      └── entities/
```

---

## 2. API ENDPOINTS CHI TIẾT

### 2.1. Org Module
| Method | Endpoint | Mô tả | Request Body | Response |
|---|---|---|---|---|
| GET | `/api/v1/departments` | Danh sách (Tree format) | - | `[{ id, code, name, children: [...] }]` |
| POST | `/api/v1/departments` | Tạo mới | `{ code, name, parentId? }` | `{ id }` |
| PUT | `/api/v1/departments/:id` | Cập nhật | `{ name }` | `{ id }` |
| DELETE | `/api/v1/departments/:id` | Xóa (Soft Delete) | - | `204 No Content` |
| GET | `/api/v1/employees` | Danh sách (Filter) | Query: `?departmentId=X&active=true` | `{ items[], total }` |
| POST | `/api/v1/employees` | Tạo mới | `{ code, name, departmentId, email }` | `{ id }` |
| GET | `/api/v1/approval-trees` | Danh sách cây phê duyệt | - | `[{ id, code, name, details: [...] }]` |
| POST | `/api/v1/approval-trees` | Tạo cây + Detail | `{ name, details: [{ positionId, approverId, priority, limit, type }] }` | `{ id }` |
| POST | `/api/v1/delegations` | Tạo ủy quyền | `{ delegatorId, delegateeId, approvalId, beginDate, endDate }` | `{ id }` |
| POST | `/api/v1/departments/bulk-delete` | Xóa hàng loạt phòng ban | `{ ids: string[] }` | `{ deletedCount }` |
| POST | `/api/v1/employees/bulk-delete` | Xóa hàng loạt nhân viên | `{ ids: string[] }` | `{ deletedCount }` |

### 2.2. Expense Module
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/api/v1/expense-categories` | Danh sách cấp 1 |
| GET | `/api/v1/expense-sub-categories?categoryId=X` | Cascade: Lọc cấp 2 theo cấp 1 |
| GET | `/api/v1/expenses?subCategoryId=X` | Cascade: Lọc cấp 3 theo cấp 2 |
| POST | `/api/v1/expense-categories` | Tạo cấp 1 |
| POST | `/api/v1/expense-sub-categories` | Tạo cấp 2 (Kèm `categoryId`) |
| POST | `/api/v1/expenses` | Tạo cấp 3 (Kèm `subCategoryId`) |
| POST | `/api/v1/expense-categories/bulk-delete` | Xóa hàng loạt cấp 1 |
| POST | `/api/v1/expense-sub-categories/bulk-delete` | Xóa hàng loạt cấp 2 |
| POST | `/api/v1/expenses/bulk-delete` | Xóa hàng loạt cấp 3 |

### 2.3. Product Module
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/api/v1/product-categories` | Danh sách cấp 1 |
| GET | `/api/v1/products?subCategoryId=X` | Lọc sản phẩm theo cấp 2 |
| POST | `/api/v1/products` | Tạo sản phẩm (Kèm `defaultExpenseId`, `defaultUnitId`) |
| GET | `/api/v1/units` | Danh sách đơn vị tính |
| POST | `/api/v1/product-units` | Gán đơn vị cho sản phẩm (Kèm `beginDate/endDate`) |
| POST | `/api/v1/product-categories/bulk-delete` | Xóa hàng loạt cấp 1 |
| POST | `/api/v1/product-sub-categories/bulk-delete` | Xóa hàng loạt cấp 2 |
| POST | `/api/v1/products/bulk-delete` | Xóa hàng loạt sản phẩm |
| POST | `/api/v1/units/bulk-delete` | Xóa hàng loạt đơn vị tính |
| POST | `/api/v1/product-units/bulk-delete` | Xóa hàng loạt quy đổi ĐVT |

---

## 3. BUSINESS LOGIC QUAN TRỌNG

### 3.1. Cascade Delete Protection
```typescript
// department.service.ts
async softDelete(departmentId: string) {
  // Check có nhân viên thuộc phòng ban này không
  const employeeCount = await this.employeeRepo.count({ where: { DepartmentID: departmentId, Active: true } });
  if (employeeCount > 0) {
    throw new BadRequestException(`Không thể xóa: Còn ${employeeCount} nhân viên thuộc phòng ban này`);
  }
  // Check có phòng ban con không
  const childCount = await this.departmentRepo.count({ where: { ParentDepartmentId: departmentId } });
  if (childCount > 0) {
    throw new BadRequestException('Không thể xóa: Còn phòng ban con');
  }
  await this.departmentRepo.update(departmentId, { Active: false });
}
```

### 3.2. Delegation Overlap Validation
```typescript
// delegation.service.ts
async create(dto: CreateDelegationDto) {
  // Kiểm tra trùng khoảng thời gian
  const overlap = await this.delegationRepo.findOne({
    where: {
      DelegatorID: dto.delegatorId,
      ApprovalID: dto.approvalId,
      BeginDate: LessThanOrEqual(dto.endDate),
      EndDate: MoreThanOrEqual(dto.beginDate),
    }
  });
  if (overlap) {
    throw new ConflictException('Đã tồn tại ủy quyền trong khoảng thời gian này');
  }
  return this.delegationRepo.save(dto);
}
```

### 3.3. Employee-User Sync
```typescript
// employee.service.ts
async create(dto: CreateEmployeeDto) {
  const employee = await this.employeeRepo.save(dto);
  // Tự động tạo User account
  await this.userService.createFromEmployee(employee);
  return employee;
}

async deactivate(employeeId: string) {
  await this.employeeRepo.update(employeeId, { Active: false });
  // Disable login cho User tương ứng
  const employee = await this.employeeRepo.findOne({ where: { id: employeeId } });
  await this.userService.disableByEmployeeId(employee.id);
}
```

---

## 4. VALIDATION (DTO - Class Validator)

```typescript
// create-employee.dto.ts
export class CreateEmployeeDto {
  @IsNotEmpty()
  @MaxLength(255)
  employeeCode: string;

  @IsNotEmpty()
  @MaxLength(500)
  employeeName: string;

  @IsUUID()
  departmentId: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsOptional()
  @Matches(/^[0-9]{10,11}$/)
  phoneNumber?: string;
}
```

---

## 5. RỦI RO BACKEND
1. 🔴 **Xóa nhầm Master Data đang dùng:** Employee/Expense đang được tham chiếu trong Request → PHẢI check FK trước khi Soft Delete.
2. ⚠️ **N+1 Query:** Khi load danh sách Employee kèm Department → Dùng `relations: ['department']` hoặc `QueryBuilder.leftJoinAndSelect()`.
3. ⚠️ **Denormalize Sync bị quên:** Khi update `DepartmentName`, phải cập nhật cả cột `DepartmentName` trong bảng `Employee` → Viết Trigger hoặc Sync Service.
