# ADVANCE & PAYMENT - THIẾT KẾ DATABASE SCHEMA CHI TIẾT
*Nguồn: databaseschema.md (Schema: Advance, Payment, PaymentConfig)*

---

## 1. SCHEMA: ADVANCE (TẠM ỨNG)

### 1.1. `Advance` (Header phiếu tạm ứng - Đã gọt sạch)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| **TransactionID** | uniqueidentifier | Yes | ⭐ FK → Transaction (Điểm nối DUY NHẤT) |
| TransactionSEQ | varchar(255) | Yes | Mã số (Denormalized) |
| Title | nvarchar(500) | Yes | Trích yếu |
| RequesterID | uniqueidentifier | Yes | FK → Employee |
| RequesterCode/Name | - | Yes | Denormalized |
| DepartmentID | uniqueidentifier | Yes | FK → Department |
| BudgetPeriodID | uniqueidentifier | Yes | FK → BudgetPeriod |
| ApprovalTreeID | uniqueidentifier | Yes | FK → ApprovalTree |
| AdvanceAmount | decimal(18,3) | Yes | Số tiền xin ứng |
| ClearingAmount | decimal(18,3) | Yes | Số tiền đã cấn trừ (Hoàn ứng) |
| RemainingClearingAmount | decimal(18,3) | Yes | Còn nợ = AdvanceAmount - ClearingAmount |

### 1.2. `AdvancePayment` (Bảng đối trừ từng phần)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| AdvanceID | uniqueidentifier | Yes | FK → Advance |
| PaymentID | uniqueidentifier | Yes | FK → Payment |
| CurrentRemainingAmount | decimal(18,3) | Yes | Số nợ trước cấn trừ |
| ClearingAmount | decimal(18,3) | Yes | Số tiền cấn trừ lần này |
| NewRemainingAmount | decimal(18,3) | Yes | Số nợ sau cấn trừ |

---

## 2. SCHEMA: PAYMENT (THANH TOÁN)

### 2.1. `Payment` (Header phiếu thanh toán - Đã gọt sạch)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| **TransactionID** | uniqueidentifier | Yes | ⭐ FK → Transaction |
| TransactionSEQ | varchar(255) | Yes | Mã số |
| Title | nvarchar(500) | Yes | Trích yếu |
| PayerID | uniqueidentifier | Yes | FK → Employee (Người thanh toán) |
| DepartmentID | uniqueidentifier | Yes | FK → Department |
| BudgetPeriodID | uniqueidentifier | Yes | FK → BudgetPeriod |
| ApprovalTreeID | uniqueidentifier | Yes | FK → ApprovalTree |
| RequestID | uniqueidentifier | Yes | FK → Request (Tờ trình gốc) |
| **AdvanceClearingTransaction** | bit | Yes | TRUE = Phiếu hoàn ứng |
| AdvanceID | uniqueidentifier | Yes | FK → Advance (Nếu hoàn ứng) |
| TotalAmount | decimal(18,3) | Yes | Tổng tiền NV đề nghị |
| AccountantTotalAmount | decimal(18,3) | Yes | Tổng tiền KT chốt |

### 2.2. `PaymentDetail` (Chi tiết từng dòng hóa đơn)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| PaymentID | uniqueidentifier | Yes | FK → Payment |
| SEQ | int | Yes | STT |
| ProductID | uniqueidentifier | Yes | FK → Product |
| ExpenseID | uniqueidentifier | Yes | FK → Expense |
| **EmployeeAmount** | decimal(18,3) | Yes | Số tiền NV đề nghị |
| **AccountantAmount** | decimal(18,3) | Yes | Số tiền KT chốt (Có thể ≠ EmployeeAmount) |
| Quantity | decimal(18,3) | Yes | Số lượng |

---

## 3. SCHEMA: PAYMENT CONFIG

### 3.1. `AccountingApprovalCategory` (Danh mục chi phí cho Dispatcher)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| CategoryCode | varchar(255) | No | Mã danh mục |
| CategoryName | nvarchar(500) | Yes | Tên danh mục |

### 3.2. `AccountingCategoryApprover` (KT mặc định theo danh mục)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| CategoryID | uniqueidentifier | Yes | FK → AccountingApprovalCategory |
| ApproverID | uniqueidentifier | Yes | FK → Employee (Kế toán viên) |

---

## 4. INDEX STRATEGY
```sql
CREATE INDEX IX_Advance_Requester ON Advance (RequesterID) INCLUDE (RemainingClearingAmount);
CREATE INDEX IX_Payment_Request ON Payment (RequestID);
CREATE INDEX IX_Payment_Advance ON Payment (AdvanceID) WHERE AdvanceClearingTransaction = 1;
CREATE INDEX IX_PaymentDetail_Payment ON PaymentDetail (PaymentID) INCLUDE (EmployeeAmount, AccountantAmount);
```

---

## 5. RỦI RO DATABASE
1. 🔴 **AdvancePayment mismatch:** SUM(AdvancePayment.ClearingAmount) ≠ Advance.ClearingAmount → Backend phải đồng bộ trong 1 Transaction.
2. 🔴 **Double Payment:** 2 Payment cho cùng 1 Request vượt TotalAmount → Check `Request.TotalAmountRemaining >= PaymentAmount`.
3. ⚠️ **EmployeeAmount vs AccountantAmount confusion:** Báo cáo phải dùng `AccountantAmount` (Số KT chốt) làm chuẩn, KHÔNG dùng EmployeeAmount.
