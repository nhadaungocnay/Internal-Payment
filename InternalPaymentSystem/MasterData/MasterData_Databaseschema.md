# MASTER DATA - THIẾT KẾ DATABASE SCHEMA CHI TIẾT
*Nguồn: databaseschema.md (Schema: Org, Expense, Product)*

---

## 1. CỤM SCHEMA: ORG (CƠ CẤU TỔ CHỨC)

### 1.1. Bảng `Department` — *Cập nhật*
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| id | uuid | No | PK (BaseEntity) |
| DepartmentCode | varchar(255) | No | Mã bộ phận (Unique) |
| DepartmentName | nvarchar(500) | No | Tên bộ phận |
| Active | boolean | No | Default: true |
| ParentDepartmentID | uuid | Yes | FK → Department (Self-referencing, `createForeignKeyConstraints: false`) |
| CreatedAt, UpdatedAt, DeletedAt | datetime | — | BaseEntity audit fields |

**Phân tích:** Hỗ trợ cây phòng ban đa cấp qua Self-referencing. `ParentDepartmentID = NULL` nghĩa là phòng ban gốc (Root). FK dùng `createForeignKeyConstraints: false` để tránh lỗi circular reference.

### 1.2. Bảng `Employee`
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| id | uuid | No | PK (BaseEntity) |
| EmployeeCode | varchar(255) | No | Mã nhân viên (Unique) |
| EmployeeName | nvarchar(500) | No | Tên nhân viên |
| DepartmentID | uuid | No | FK → Department |
| PositionID | uuid | Yes | FK → ApprovalPosition *(v2.0.0)* |
| Email | varchar(255) | Yes | Email liên hệ |
| PhoneNumber | varchar(255) | Yes | Số điện thoại |
| Active | boolean | No | Default: true |
| CreatedAt, UpdatedAt, DeletedAt | datetime | — | BaseEntity audit fields |

**Phân tích:** Liên kết trực tiếp tới `ApprovalPosition` qua `PositionID` hỗ trợ `ApprovalRouterService` phân giải người duyệt theo chức vụ. Không denormalize Department Code/Name — dùng JOIN khi cần.

### 1.3. Bảng `ApprovalPosition` — *Cập nhật*
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| id | uuid | No | PK (BaseEntity) |
| PositionCode | varchar(255) | No | Mã chức vụ (Unique) |
| PositionName | nvarchar(500) | No | Tên chức vụ |
| DefaultPriority | int | No | Thứ tự ưu tiên mặc định (default: 100) |
| DefaultLimit | decimal(18,2) | No | Hạn mức mặc định (default: 0) |
| Active | boolean | No | Default: true |
| CreatedAt, UpdatedAt, DeletedAt | datetime | — | BaseEntity audit fields |

### 1.4. Bảng `ApprovalTree` (Header) — *Cập nhật v2.0.0*
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| id | uuid | No | PK (BaseEntity) |
| TreeName | nvarchar(500) | No | Tên cây duyệt |
| Nodes | json | No | JSON array các bước duyệt (phục vụ UI render) |
| ApprovalType | varchar(20) | No | `'ANY'`\|`'ALL'`\|`'VOTE'`\|`'ORG'` (default: `'ORG'`) |
| Version | int | No | Auto-increment khi lưu (default: 1) |
| VoteThreshold | int | Yes | Ngưỡng biểu quyết (chỉ dùng khi ApprovalType = VOTE) |
| IsTemplate | boolean | No | `true` = Cây mẫu, `false` = Cây thực tế (default: false) |
| Description | varchar(500) | Yes | Mô tả cây |
| Active | boolean | No | Default: true |
| CreatedAt, UpdatedAt, DeletedAt | datetime | — | BaseEntity audit fields |

**Kiến trúc Hybrid (v2.0.0):** Giữ nguyên cột `Nodes` JSON cho Frontend render + Bảng `ApprovalDetail` relational cho Workflow Engine query. Sync 2 chiều tại thời điểm Lưu cây.

### 1.5. Bảng `ApprovalDetail` (Chi tiết từng bậc) — *Cập nhật v2.0.0*
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| id | uuid | No | PK (BaseEntity) |
| ApprovalTreeID | uuid | No | FK → ApprovalTree (CASCADE DELETE) |
| Priority | int | No | Thứ tự duyệt (bước nhảy +10: 10, 20, 30...) |
| Limit | decimal(18,2) | No | Hạn mức tối đa (0 = không giới hạn, default: 0) |
| ApproverType | varchar(20) | No | `'EMPLOYEE'` (chỉ định trực tiếp) \| `'POSITION'` (phân giải động) |
| ApproverID | uuid | Yes | FK → Employee (khi ApproverType = EMPLOYEE) |
| PositionID | uuid | Yes | FK → ApprovalPosition (khi ApproverType = POSITION) |
| ApproverName | varchar(500) | Yes | Snapshot tên hiển thị |
| MaxWaitHours | int | Yes | Thời gian chờ tối đa trước khi Escalation (giờ) |
| Active | boolean | No | Default: true |
| CreatedAt, UpdatedAt, DeletedAt | datetime | — | BaseEntity audit fields |

**Index đề xuất:**
```sql
CREATE INDEX IX_ApprovalDetail_Lookup
ON ApprovalDetail (ApprovalTreeID, Priority, Limit)
INCLUDE (ApproverID, PositionID, ApproverType);
```

**Lưu ý v2.0.0:** Đã bỏ cột Denormalized (ApprovalCode/Name, PositionCode/Name, ApproverCode) và Effective Dating (BeginDate/EndDate) so với thiết kế gốc. Dữ liệu được sync từ JSON `Nodes` khi Admin bấm Lưu cây.

### 1.6. Bảng `ApprovalDelegation` — *Cập nhật tên cột*
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| id | uuid | No | PK (BaseEntity) |
| FromEmployeeID | uuid | No | FK → Employee (Người ủy quyền) |
| ToEmployeeID | uuid | No | FK → Employee (Người được ủy quyền) |
| StartDate | date | No | Ngày bắt đầu ủy quyền |
| EndDate | date | No | Ngày kết thúc ủy quyền |
| Reason | varchar(255) | No | Lý do ủy quyền |
| Active | boolean | No | Default: true |
| CreatedAt, UpdatedAt, DeletedAt | datetime | — | BaseEntity audit fields |

**Lưu ý:** Đã bỏ cột `ApprovalID` — Delegation áp dụng cho tất cả các cây phê duyệt, không giới hạn theo 1 cây cụ thể.

---

## 2. CỤM SCHEMA: EXPENSE (CHI PHÍ 3 CẤP)

### 2.1. Bảng `ExpenseCategory` (Cấp 1)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| CategoryCode | varchar(255) | No | Mã danh mục cha |
| CategoryName | nvarchar(500) | Yes | Tên danh mục cha |

### 2.2. Bảng `ExpenseSubCategory` (Cấp 2)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| CategoryID | uniqueidentifier | Yes | FK → ExpenseCategory |
| SubCategoryCode | varchar(255) | No | Mã danh mục con |
| SubCategoryName | nvarchar(500) | Yes | Tên danh mục con |

### 2.3. Bảng `Expense` (Cấp 3)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| SubCategoryID | uniqueidentifier | Yes | FK → ExpenseSubCategory |
| ExpenseCode | varchar(255) | No | Mã chi phí |
| ExpenseName | nvarchar(500) | Yes | Tên chi phí |

---

## 3. CỤM SCHEMA: PRODUCT (SẢN PHẨM 3 CẤP)

### 3.1-3.2. `ProductCategory` → `ProductSubCategory` (Tương tự Expense)

### 3.3. Bảng `Product`
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| SubCategoryID | uniqueidentifier | Yes | FK → ProductSubCategory |
| ProductCode | varchar(255) | No | Mã sản phẩm |
| ProductName | nvarchar(500) | Yes | Tên sản phẩm |
| DefaultExpenseID | uniqueidentifier | Yes | FK → Expense (Tự map chi phí) |
| DefaultUnitID | uniqueidentifier | Yes | FK → Unit (Đơn vị tính mặc định) |

### 3.4. Bảng `Unit`
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| UnitCode | varchar(255) | No | Mã đơn vị (Cái, Lô, Hộp) |
| UnitName | nvarchar(500) | Yes | Tên đơn vị |

### 3.5. Bảng `ProductUnit` (Bảng trung gian quy đổi)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| ProductID | uniqueidentifier | Yes | FK → Product |
| UnitID | uniqueidentifier | Yes | FK → Unit |
| BeginDate | date | Yes | Ngày bắt đầu hiệu lực |
| EndDate | date | Yes | Ngày kết thúc hiệu lực |

---

## 4. RỦI RO DATABASE
1. 🔴 **Cascade Delete:** Xóa `ExpenseCategory` có thể xóa toàn bộ chuỗi con → Dùng Soft Delete (`Active` flag + `DeletedAt`).
2. ⚠️ **Delegation Overlap:** 2 lệnh ủy quyền trùng ngày cho cùng 1 người → Backend phải validate khoảng thời gian.
3. ⚠️ **Position Resolution Failure:** Khi không tìm được Employee có PositionID phù hợp → `ApprovalRouterService` recursive fallback lên ParentDepartment, nếu hết → return null.
