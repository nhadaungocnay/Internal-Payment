# REQUEST - THIẾT KẾ DATABASE SCHEMA CHI TIẾT
*Nguồn: databaseschema.md (Schema: Request)*

---

## 1. BẢNG CỐT LÕI

### 1.1. `Request` (Header tờ trình - Đã gọt sạch)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| CreatedAt | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |
| ModificationTimestamp | datetime | Yes | Ngày sửa |
| ModifiedBy | varchar(255) | Yes | Người sửa |
| **TransactionID** | uniqueidentifier | Yes | ⭐ FK → Transaction (Điểm nối DUY NHẤT) |
| TransactionSEQ | varchar(255) | Yes | Mã số (Denormalized từ Transaction) |
| Title | nvarchar(500) | Yes | Tiêu đề tờ trình |
| RequesterID | uniqueidentifier | Yes | FK → Employee |
| RequesterCode/Name | - | Yes | Denormalized |
| DepartmentID | uniqueidentifier | Yes | FK → Department |
| DepartmentCode/Name | - | Yes | Denormalized |
| BudgetPeriodID | uniqueidentifier | Yes | FK → BudgetPeriod |
| BudgetPeriodCode/Name | - | Yes | Denormalized |
| ApprovalTreeID | uniqueidentifier | Yes | FK → ApprovalTree |
| ApprovalTreeCode/Name | - | Yes | Denormalized |
| BuyerID | uniqueidentifier | Yes | FK → Employee (Người mua) |
| BuyerCode/Name | - | Yes | Denormalized |
| TemplateID | uniqueidentifier | Yes | FK → RequestTemplate |
| TotalAmount | decimal(18,3) | Yes | Tổng tiền (Backend tính = SUM Detail) |
| TotalAmountPaid | decimal(18,3) | Yes | Đã thanh toán |
| TotalAmountRemaining | decimal(18,3) | Yes | Còn lại = Total - Paid |

**Cột đã CẮT BỎ (Chuyển về Transaction):**
- ~~StatusID/Code/Name~~
- ~~WorkflowID/Code/Name~~
- ~~TransactionTypeID/Code/Name~~

### 1.2. `RequestDetail` (Chi tiết mặt hàng)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| RequestID | uniqueidentifier | Yes | FK → Request |
| SEQ | int | Yes | STT |
| ProductID | uniqueidentifier | Yes | FK → Product |
| ProductCode/Name | - | Yes | Denormalized |
| ExpenseID | uniqueidentifier | Yes | FK → Expense (Tự fill từ Product.DefaultExpenseID) |
| ExpenseCode/Name | - | Yes | Denormalized |
| UnitID | uniqueidentifier | Yes | FK → Unit |
| UnitCode/Name | - | Yes | Denormalized |
| Price | decimal(18,3) | Yes | Đơn giá |
| Quantity | decimal(18,3) | Yes | Số lượng |
| Amount | decimal(18,3) | Yes | Thành tiền = Price × Quantity |
| QuantityRemaining | decimal(18,3) | Yes | Số lượng chưa thanh toán |

### 1.3. `RequestTemplate` (Mẫu tờ trình)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| TemplateCode | varchar(255) | No | Mã mẫu |
| TemplateName | nvarchar(500) | Yes | Tên mẫu (VD: Tiền điện hàng tháng) |
| BudgetPeriodID | uniqueidentifier | Yes | Quỹ mặc định |
| ApprovalTreeID | uniqueidentifier | Yes | Cây duyệt mặc định |

### 1.4. `RequestTemplateDetail` (Chi tiết mẫu)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| TemplateID | uniqueidentifier | Yes | FK → RequestTemplate |
| ProductID | uniqueidentifier | Yes | FK → Product |
| ExpenseID | uniqueidentifier | Yes | FK → Expense |
| DefaultPrice | decimal(18,3) | Yes | Giá mặc định |
| DefaultQuantity | decimal(18,3) | Yes | Số lượng mặc định |

---

## 2. INDEX STRATEGY
```sql
CREATE INDEX IX_Request_Transaction ON Request (TransactionID);
CREATE INDEX IX_Request_Requester ON Request (RequesterID, DepartmentID);
CREATE INDEX IX_RequestDetail_Request ON RequestDetail (RequestID) INCLUDE (Amount, ProductID, ExpenseID);
```

---

## 3. RỦI RO DATABASE
1. 🔴 **TotalAmount out-of-sync:** Backend phải tự tính = SUM(RequestDetail.Amount). KHÔNG cho Frontend gửi lên.
2. ⚠️ **QuantityRemaining < 0:** Thanh toán nhiều hơn đặt hàng → Check constraint: `QuantityRemaining >= 0`.
3. ⚠️ **Template Product bị xóa:** ProductID trong Template không còn Active → Backend validate khi tạo từ mẫu.
