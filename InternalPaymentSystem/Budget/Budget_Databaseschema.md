# BUDGET - THIẾT KẾ DATABASE SCHEMA CHI TIẾT
*Nguồn: databaseschema.md (Schema: Budget) + Reuirement_Approved.md*

---

## 1. BẢNG CỐT LÕI

### 1.1. `Period` (Quản lý Kỳ)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID kỳ |
| PeriodCode | int | No | Mã kỳ |
| PeriodName | nvarchar(500) | Yes | Tên kỳ (VD: Quý 1/2026) |
| BeginDate | date | Yes | Ngày bắt đầu |
| EndDate | date | Yes | Ngày kết thúc |

### 1.2. `Budget` (Quỹ ngân sách)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| BudgetCode | int | Yes | Mã ngân sách |
| BudgetName | nvarchar(500) | Yes | Tên ngân sách |

### 1.3. `BudgetPeriod` (Ma trận Quỹ × Kỳ) ⭐ BẢNG CỐT LÕI
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| BudgetPeriodCode | int | No | Mã kỳ ngân sách |
| BudgetPeriodName | nvarchar(500) | Yes | Tên = Tên kỳ + Tên ngân sách |
| BudgetID | uniqueidentifier | Yes | FK → Budget |
| BudgetCode/Name | - | Yes | Denormalized |
| PeriodID | uniqueidentifier | Yes | FK → Period |
| PeriodCode/Name | - | Yes | Denormalized |
| **BudgetAmount** | decimal(18,3) | Yes | `AllocatedAmount` - Ngân sách được cấp |
| **BudgetAmountRemaining** | decimal(18,3) | Yes | Ngân sách còn lại (Tính theo công thức) |
| BeginDate | date | Yes | Ngày hiệu lực sử dụng ngân sách. Default = Copy từ Period nhưng có thể Override. |
| EndDate | date | Yes | Hết hạn sử dụng ngân sách. Default = Copy từ Period nhưng có thể Override. |

**Cột mới (theo Approved):**
| Column | Type | Mô tả |
|---|---|---|
| `EncumberedAmount` | decimal(18,3) | Tiền đang bị HOLD (Tờ trình chờ duyệt) |
| `ExpendedAmount` | decimal(18,3) | Tiền đã thực chi |
| `OverBudgetPolicy` | varchar(50) | `HARD_BLOCK` / `REQUIRE_MANAGER_APPROVAL` / `ALLOW_ALL` |
| `BudgetManagerID` | uniqueidentifier | FK → Employee (Người quản lý quỹ) |

**Công thức:** `Available = AllocatedAmount - EncumberedAmount - ExpendedAmount`

### 1.4. `BudgetTransaction` (Sổ phụ ngân sách - OLTP)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| SEQ | int | No | STT |
| Calcutlation | varchar(255) | Yes | +/- |
| Amount | decimal(18,3) | Yes | Số tiền (VD: 500 / -500) |
| BudgetPeriodID | uniqueidentifier | Yes | FK → BudgetPeriod |
| BudgetPeriodCode/Name | - | Yes | Denormalized |
| Active | bit | No | 1 Active / 0 Inactive |
| ReferenceID | uniqueidentifier | Yes | ID giao dịch tham chiếu |
| ReferenceTypeID | uniqueidentifier | Yes | FK → TransactionType |
| ReferenceDescription | nvarchar(2000) | Yes | Mô tả giao dịch |

**Cột mới (theo Approved):**
| Column | Type | Mô tả |
|---|---|---|
| `Status` | varchar(50) | `HOLD` / `COMMITTED` / `CANCELLED` |
| `BudgetOwnerID` | uniqueidentifier | FK → BudgetOwner (Snapshot SCD) |
| `ExecutingDepartmentID` | uniqueidentifier | FK → Department (Ai xài tiền) |

### 1.5. `BudgetTransfer` (Điều chuyển - Header)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| TransactionID | uniqueidentifier | Yes | FK → Transaction (Mã luồng duyệt) |
| TransactionSEQ | varchar(255) | Yes | Mã số giao dịch |
| Title | nvarchar(500) | Yes | Tiêu đề / Lý do điều chuyển |
| SourceBudgetPeriodID | uniqueidentifier | No | Quỹ nguồn |
| SourceAmount | decimal(18,3) | Yes | Tổng số tiền chuyển đi (Readonly, tính tổng từ bảng Detail) |
| DestinationBudgetPeriodID | uniqueidentifier | No | Quỹ đích |
| DestinationAmount | decimal(18,3) | Yes | Tổng số tiền nhận (Readonly, tính tổng từ bảng Detail) |
| Status | varchar(50) | Yes | DRAFT / PENDING / APPROVED / REJECTED |
| CreatedAt | datetime | No | Ngày tạo |

### 1.5.1. `BudgetTransferDetail` (Chi tiết Điều chuyển)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| BudgetTransferID | uniqueidentifier | No | FK → BudgetTransfer |
| SourceExpenseID | uniqueidentifier | No | Chi phí nguồn (Lấy từ bảng Expense) |
| DestinationExpenseID | uniqueidentifier | No | Chi phí đích (Lấy từ bảng Expense) |
| Amount | decimal(18,3) | No | Số tiền điều chuyển của dòng này |

### 1.6. `BudgetChange` (Điều chỉnh - Header)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| TransactionID | uniqueidentifier | Yes | FK → Transaction (Mã luồng duyệt) |
| TransactionSEQ | varchar(255) | Yes | Mã số giao dịch |
| Title | nvarchar(500) | Yes | Tiêu đề / Lý do điều chỉnh |
| BudgetPeriodID | uniqueidentifier | No | Quỹ bị điều chỉnh |
| Amount | decimal(18,3) | Yes | Tổng số tiền điều chỉnh (Readonly, tính tổng từ bảng Detail) |
| Status | varchar(50) | Yes | DRAFT / PENDING / APPROVED / REJECTED |
| CreatedAt | datetime | No | Ngày tạo |

### 1.6.1. `BudgetChangeDetail` (Chi tiết Điều chỉnh)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| BudgetChangeID | uniqueidentifier | No | FK → BudgetChange |
| ExpenseID | uniqueidentifier | No | Chi phí điều chỉnh (Lấy từ bảng Expense) |
| Calculation | varchar(10) | No | `+` (Tăng) hoặc `-` (Giảm) |
| Amount | decimal(18,3) | No | Số tiền điều chỉnh của dòng này |

---

## 2. BẢNG MỚI (APPROVED)

### 2.1. `BudgetOwner` (Lịch sử chủ sở hữu - SCD) — *Cập nhật*
| Column | Type | Mô tả |
|---|---|---|
| id | uuid | PK |
| BudgetID | uuid | FK → Budget |
| DepartmentID | uuid | FK → Department (Phòng ban sở hữu/quản lý) |
| StartDate | date | Ngày bắt đầu sở hữu |
| EndDate | date | Ngày kết thúc sở hữu |
| Active | boolean | Default: true |

> **Lưu ý:** `BudgetOwner` KHÔNG chứa cột `ApprovalTreeID`. Cây phê duyệt được quản lý qua bảng `BudgetApprovalTree` riêng (mối quan hệ Budget + Department → ApprovalTree).

### 2.2. `BudgetDepartment` (Cấu hình quyền sử dụng ngân sách) — *Cập nhật*
| Column | Type | Mô tả |
|---|---|---|
| id | uuid | PK (BaseEntity) |
| BudgetID | uuid | FK → Budget |
| DepartmentID | uuid | FK → Department (Phòng ban ĐƯỢC PHÉP Sử DỤNG) |
| Active | boolean | Default: true |
| StartDate | date | Ngày bắt đầu hiệu lực |
| EndDate | date | Ngày kết thúc hiệu lực (default: 2099-12-31) |

### 2.3. `BudgetApprovalTree` (ACL & Routing) — *Cập nhật*
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| id | uuid | No | PK |
| BudgetID | uuid | No | FK → Budget |
| ExecutingDepartmentID | uuid | No | FK → Department (Phòng ban tạo tờ trình) |
| ApprovalTreeID | uuid | No | FK → ApprovalTree |
| Active | boolean | No | Default: true |

> **Thiết kế:** Bảng trung gian này cho phép gán cây phê duyệt khác nhau theo từng cặp `Budget + Department`. Khi tạo tờ trình, hệ thống sẽ tìm cây duyệt phù hợp dựa vào BudgetPeriod và Department của người tạo.

### 2.4. `ExpenseTransaction` (Sổ cái chi phí - OLAP) — *Cập nhật*
| Column | Type | Mô tả |
|---|---|---|
| id | uuid | PK |
| ExpenseID | uuid | FK → Expense (Cấp 3) |
| ExpenseSubCategoryID | uuid | Denormalized (Cấp 2) |
| ExpenseCategoryID | uuid | Denormalized (Cấp 1) |
| BudgetOwnerID | uuid | FK → BudgetOwner |
| ExecutingDepartmentID | uuid | Ai xài tiền |
| Amount | decimal(18,3) | Số tiền chi phí |
| ReferenceID | uuid | ID chứng từ tham chiếu (Request/Payment) |
| Status | varchar(50) | Trạng thái (RECORDED/REVERSED) |
| TransactionDate | datetime | Ngày ghi nhận (auto-fill)

---

## 3. INDEX STRATEGY
```sql
-- Sổ phụ: Truy vấn theo quỹ + trạng thái
CREATE INDEX IX_BudgetTransaction_Period
ON BudgetTransaction (BudgetPeriodID, Status)
INCLUDE (Amount, ReferenceID);

-- Sổ cái chi phí: Báo cáo P&L theo Category
CREATE INDEX IX_ExpenseTransaction_Report
ON ExpenseTransaction (ExpenseCategoryID, BudgetPeriodID)
INCLUDE (Amount, ExecutingDepartmentID);

-- BudgetOwner: Tìm chủ sở hữu theo thời điểm
CREATE INDEX IX_BudgetOwner_Lookup
ON BudgetOwner (BudgetID, StartDate, EndDate);
```

---

## 4. RỦI RO DATABASE
1. 🔴 **Decimal Precision:** `decimal(18,3)` chỉ chính xác 3 chữ số thập phân. Nếu cần tính tỷ giá ngoại tệ → Cân nhắc tăng lên `decimal(18,6)`.
2. 🔴 **Negative Balance:** Khi `OverBudgetPolicy = ALLOW_ALL`, `Available` có thể âm. Frontend/Backend phải xử lý đúng.
3. ⚠️ **BudgetPeriod phình to:** Nếu có 50 quỹ × 12 tháng = 600 dòng/năm. Sau 10 năm = 6000 dòng. Chấp nhận được.
