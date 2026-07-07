# MODULE BUDGET - THIẾT KẾ HỆ THỐNG CHI TIẾT
*Tác giả: BA & Systems Architect*
*Nguồn: Phase2_Budget.md + Reuirement_Approved.md + databaseschema.md (Schema: Budget)*
*Trạng thái Approved: Có (Reuirement_Approved.md - 7 mục đã duyệt)*

---

## 1. TỔNG QUAN & VAI TRÒ

Module Budget là **huyết mạch tài chính** của hệ thống. Mọi đồng tiền ra/vào đều phải qua sự kiểm soát của module này. Thiết kế theo mô hình **Encumbrance Accounting** (Kế toán cam kết) với 3 rổ tiền tách biệt.

**Quyết định kiến trúc đã Approved:**
1. Cấu trúc 3 Rổ tiền (Encumbrance Accounting)
2. Trạng thái Sổ cái (HOLD → COMMITTED → CANCELLED)
3. Quản lý quyền sở hữu đa chiều (Hybrid SCD)
4. Mô hình Shared Service & Phân quyền sử dụng ngân sách
5. Sổ cái Chi phí (ExpenseTransaction - OLAP Sub-Ledger)
6. Điều chỉnh & Điều chuyển (Transfer & Change)
7. Chính sách vượt Ngân sách (OverBudgetPolicy: 3 mức)

---

## 2. THIẾT KẾ DATABASE

### 2.1. Bảng cốt lõi
| Bảng | Vai trò | Trường quan trọng |
|---|---|---|
| `Period` | Quản lý kỳ (Tháng/Quý/Năm) | `BeginDate`, `EndDate` |
| `Budget` | Quỹ ngân sách | `BudgetCode`, `BudgetName` |
| `BudgetPeriod` | Ma trận: Quỹ × Kỳ | `AllocatedAmount`, `EncumberedAmount`, `ExpendedAmount` |
| `BudgetTransaction` | Sổ phụ ngân sách (OLTP) | `Amount`, `Calculation`, `Status` (HOLD/COMMITTED/CANCELLED) |
| `BudgetTransfer` | Điều chuyển giữa 2 quỹ | Source/Destination denormalized |
| `BudgetChange` | Điều chỉnh ngân sách | `Calculation` (+/-), `Amount` |

### 2.2. Bảng mới theo Approved Requirements
| Bảng mới | Vai trò | Cấu trúc nổi bật |
|---|---|---|
| `BudgetOwner` | Lịch sử chủ sở hữu quỹ (SCD) | `DepartmentID`, `StartDate`, `EndDate` |
| `BudgetApprovalTree` | Phân giải cây duyệt động | `BudgetID`, `ExecutingDepartmentID` → `ApprovalTreeID` |
| `Budget_Department` | Phân quyền Sử dụng quỹ | Gán danh sách các phòng ban được phép dùng quỹ (`BudgetID`, `DepartmentID`) |
| `BudgetPeriodDetail` | Chi tiết hạng mục ngân sách | Phân bổ theo Expense (chi tiết đến Cấp 3) |
| `ExpenseTransaction` | Sổ cái chi phí (OLAP) | `id`, `Amount`, `ReferenceID`, `Status`, `TransactionDate`, Full denormalize 3 cấp Expense + BudgetOwnerID |

### 2.3. Công thức cốt lõi
```
Khả dụng (Available) = AllocatedAmount - EncumberedAmount - ExpendedAmount
```

### 2.4. Vòng đời BudgetTransaction
```
Request Submit  →  HOLD      (+EncumberedAmount)
Payment Approved →  COMMITTED (-EncumberedAmount, +ExpendedAmount)
Request Rejected →  CANCELLED (-EncumberedAmount, hoàn trả)
```

---

## 3. THIẾT KẾ BACKEND (NestJS)

### 3.1. Cấu trúc Module
```
src/modules/budget/
  ├── budget.module.ts
  ├── controllers/
  │   ├── budget.controller.ts
  │   ├── budget-period.controller.ts
  │   ├── budget-transfer.controller.ts
  │   └── budget-change.controller.ts
  ├── services/
  │   ├── budget.service.ts
  │   ├── budget-period.service.ts
  │   ├── budget-transaction.service.ts    ← Core: Hold/Commit/Cancel
  │   ├── budget-transfer.service.ts
  │   ├── budget-change.service.ts
  │   ├── budget-owner.service.ts
  │   └── expense-transaction.service.ts   ← OLAP Writer
  └── entities/
```

### 3.2. Core Services (3 hàm sống còn)

**1. `holdFund(budgetPeriodId, amount, referenceId, manager)`**
```typescript
// Pseudocode
async holdFund(budgetPeriodId, amount, referenceId, manager) {
  // Bước 1: Lock dòng BudgetPeriod (Pessimistic Write)
  const bp = await manager.findOne(BudgetPeriod, {
    where: { id: budgetPeriodId },
    lock: { mode: "pessimistic_write" }
  });
  
  // Bước 2: Kiểm tra OverBudgetPolicy
  const available = bp.AllocatedAmount - bp.EncumberedAmount - bp.ExpendedAmount;
  if (amount > available) {
    switch (bp.OverBudgetPolicy) {
      case 'HARD_BLOCK': throw new BudgetExceededException();
      case 'REQUIRE_MANAGER_APPROVAL': // Bẻ lái sang BudgetManager
      case 'ALLOW_ALL': // Cho qua, gửi Notification
    }
  }
  
  // Bước 3: Cập nhật rổ tiền
  bp.EncumberedAmount += amount;
  await manager.save(bp);
  
  // Bước 4: Ghi sổ phụ
  await manager.save(BudgetTransaction, { amount, status: 'HOLD', referenceId });
}
```

**2. `commitFund(...)` - Chuyển HOLD → COMMITTED**
**3. `cancelFund(...)` - Chuyển HOLD → CANCELLED (Hoàn trả)**

### 3.3. API Endpoints
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/api/v1/budgets` | Danh sách quỹ |
| POST | `/api/v1/budgets/allocate` | Phân bổ ma trận ngân sách |
| GET | `/api/v1/budget-periods/:id/availability` | Kiểm tra số dư khả dụng |
| POST | `/api/v1/budget-transfers` | Tạo phiếu điều chuyển |
| POST | `/api/v1/budget-changes` | Tạo phiếu điều chỉnh |

---

## 4. THIẾT KẾ FRONTEND (Next.js)

### 4.1. Cấu trúc Routing
```
/budget/periods          → Ma trận Quỹ × Kỳ (DataGrid)
/budget/periods/:id      → Chi tiết kỳ ngân sách + Sổ phụ
/budget/transfers        → Danh sách phiếu điều chuyển
/budget/transfers/create → Form điều chuyển (Source → Destination)
/budget/changes          → Danh sách phiếu điều chỉnh
/budget/reports          → Dashboard báo cáo ngân sách
```

### 4.2. Component đặc biệt
- **BudgetMatrixGrid:** Ma trận Quỹ × Kỳ có thể nhập số trực tiếp trên ô (giống Excel). Dùng cho CFO phân bổ ngân sách đầu năm.
- **BudgetProgressBar:** Thanh tiến trình hiển thị 3 rổ tiền (Xanh = Available, Vàng = Encumbered, Đỏ = Expended).
- **BudgetWarningBanner:** Alert realtime khi ngân sách sắp cạn (< 10%).

---

## 5. ƯU ĐIỂM
1. **Encumbrance Accounting (3 rổ tiền):** Phân biệt rõ "Tiền bị giữ chỗ" vs "Tiền đã chi thật", cực kỳ minh bạch cho CFO.
2. **Append-Only Ledger:** Không bao giờ xóa/sửa dòng sổ cái. Chỉ ghi bút toán đảo (Reversal). Kiểm toán viên rất thích.
3. **OverBudgetPolicy 3 mức:** Linh hoạt theo từng quỹ (Quỹ lương cắt cứng, Quỹ sự kiện cho qua nhưng cần duyệt).
4. **Hybrid SCD (BudgetOwner) & Budget_Department:** Tách biệt rõ ràng giữa Quyền Sở hữu (Ai chịu P&L) và Quyền Sử dụng (Ai được xài), giúp báo cáo quá khứ chính xác 100% dù cơ cấu tổ chức thay đổi.

## 6. KHUYẾT ĐIỂM & RỦI RO

### Rủi ro 1: Deadlock khi 2 phiếu cùng Hold ngân sách
- **Mô tả:** Phiếu A hold quỹ X rồi hold quỹ Y. Phiếu B hold quỹ Y rồi hold quỹ X. Nếu chạy đồng thời → Deadlock.
- **Mức độ:** 🔴 NGUY HIỂM
- **Khắc phục:** Quy ước **Lock Order** cố định. Luôn lock BudgetPeriod theo thứ tự ID tăng dần. Nếu cần lock nhiều quỹ, sort ID trước rồi lock lần lượt.

### Rủi ro 2: Inconsistency giữa BudgetPeriod và BudgetTransaction
- **Mô tả:** Nếu server crash sau khi UPDATE `BudgetPeriod.EncumberedAmount` nhưng TRƯỚC khi INSERT `BudgetTransaction` → Sổ cái bị lệch so với số dư.
- **Mức độ:** 🔴 NGUY HIỂM
- **Khắc phục:** BẮT BUỘC cả 2 thao tác phải nằm trong cùng 1 DB Transaction (Atomic). Đây đã là quy tắc bất di bất dịch trong thiết kế.

### Rủi ro 3: Số dư âm (Negative Balance)
- **Mô tả:** Nếu OverBudgetPolicy = `ALLOW_ALL`, hệ thống cho phép chi vượt ngân sách. Cột `Available` có thể xuống dưới 0. Frontend và Backend phải xử lý đúng trường hợp số âm.
- **Mức độ:** ⚠️ TRUNG BÌNH
- **Khắc phục:** Frontend hiển thị số âm bằng màu đỏ + cảnh báo. Backend gửi Email notification cho BudgetManager khi Available < 0.

### Rủi ro 4: ExpenseTransaction (OLAP) bị out-of-sync
- **Mô tả:** Nếu ghi ExpenseTransaction bất đồng bộ (Message Queue), có thể bị delay vài giây so với BudgetTransaction. Báo cáo P&L sẽ chậm hơn thực tế.
- **Mức độ:** ⚠️ TRUNG BÌNH
- **Khắc phục:** Ghi đồng bộ trong cùng 1 DB Transaction nếu quy mô < 10.000 giao dịch/ngày. Chỉ chuyển sang async khi performance thực sự là vấn đề.
