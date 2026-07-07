# BUDGET - THIẾT KẾ BACKEND CHI TIẾT (NestJS)
*Nguồn: Phase2_Budget.md + Reuirement_Approved.md + Budget_System.md*

---

## 1. CẤU TRÚC MODULE
```
src/modules/budget/
  ├── budget.module.ts
  ├── controllers/
  │   ├── budget.controller.ts
  │   ├── budget-period.controller.ts
  │   ├── budget-transfer.controller.ts
  │   └── budget-change.controller.ts
  ├── services/
  │   ├── budget.service.ts                ← CRUD Budget + Period
  │   ├── budget-period.service.ts         ← Quản lý ma trận Quỹ × Kỳ
  │   ├── budget-transaction.service.ts    ← ⭐ Core: holdFund/commitFund/cancelFund
  │   ├── budget-transfer.service.ts       ← Nghiệp vụ điều chuyển
  │   ├── budget-change.service.ts         ← Nghiệp vụ điều chỉnh
  │   ├── budget-owner.service.ts          ← SCD quản lý chủ sở hữu
  │   ├── expense-transaction.service.ts   ← Ghi sổ cái chi phí (OLAP)
  │   └── over-budget-policy.service.ts    ← Kiểm tra chính sách vượt ngân sách
  ├── dto/
  │   ├── allocate-budget.dto.ts
  │   ├── hold-fund.dto.ts
  │   └── transfer-budget.dto.ts
  └── entities/
```

---

## 2. API ENDPOINTS
| Method | Endpoint | Mô tả | Auth |
|---|---|---|---|
| GET | `/api/v1/budgets` | Danh sách quỹ | All |
| POST | `/api/v1/budgets` | Tạo quỹ mới | Admin |
| GET | `/api/v1/periods` | Danh sách kỳ | All |
| POST | `/api/v1/budget-periods/allocate` | Phân bổ ma trận ngân sách | CFO |
| GET | `/api/v1/budget-periods/:id` | Chi tiết kỳ ngân sách | All |
| GET | `/api/v1/budget-periods/:id/availability` | Kiểm tra số dư khả dụng | All |
| GET | `/api/v1/budget-periods/:id/transactions` | Sổ phụ ngân sách | Finance |
| POST | `/api/v1/periods/bulk-delete` | Xóa hàng loạt kỳ | Admin |
| POST | `/api/v1/budgets/bulk-delete` | Xóa hàng loạt quỹ | Admin |
| POST | `/api/v1/budget-periods/bulk-delete` | Xóa hàng loạt phân bổ | Admin |
| POST | `/api/v1/budget-owners/bulk-delete` | Xóa hàng loạt owner | Admin |
| POST | `/api/v1/budget-transfers` | Tạo phiếu điều chuyển | Manager |
| POST | `/api/v1/budget-changes` | Tạo phiếu điều chỉnh | Manager |
| GET | `/api/v1/expense-transactions` | Sổ cái chi phí (Báo cáo) | Finance |

---

## 3. CORE SERVICES (3 HÀM SỐNG CÒN)

### 3.1. holdFund (Giữ chỗ ngân sách)
```typescript
async holdFund(budgetPeriodId: string, amount: number, referenceId: string, manager: EntityManager) {
  // 1. LOCK dòng BudgetPeriod (Pessimistic Write)
  const bp = await manager.findOne(BudgetPeriod, {
    where: { id: budgetPeriodId },
    lock: { mode: "pessimistic_write" }
  });

  // 2. Kiểm tra OverBudgetPolicy
  const available = bp.BudgetAmount - bp.EncumberedAmount - bp.ExpendedAmount;
  if (amount > available) {
    const policy = bp.OverBudgetPolicy || 'HARD_BLOCK';
    await this.overBudgetPolicyService.handle(policy, bp, amount, available);
  }

  // 3. Cập nhật rổ tiền
  bp.EncumberedAmount = Number(bp.EncumberedAmount) + amount;
  bp.BudgetAmountRemaining = bp.BudgetAmount - bp.EncumberedAmount - bp.ExpendedAmount;
  await manager.save(bp);

  // 4. Ghi sổ phụ
  const txn = manager.create(BudgetTransaction, {
    Amount: amount,
    Calcutlation: '-',
    Status: 'HOLD',
    BudgetPeriodID: budgetPeriodId,
    ReferenceID: referenceId,
    Active: true
  });
  await manager.save(txn);
}
```

### 3.2. commitFund (Chuyển HOLD → COMMITTED)
```typescript
async commitFund(budgetPeriodId: string, amount: number, referenceId: string, manager: EntityManager) {
  const bp = await manager.findOne(BudgetPeriod, {
    where: { id: budgetPeriodId },
    lock: { mode: "pessimistic_write" }
  });

  // Chuyển từ Encumbered sang Expended
  bp.EncumberedAmount = Number(bp.EncumberedAmount) - amount;
  bp.ExpendedAmount = Number(bp.ExpendedAmount) + amount;
  bp.BudgetAmountRemaining = bp.BudgetAmount - bp.EncumberedAmount - bp.ExpendedAmount;
  await manager.save(bp);

  // Cập nhật trạng thái sổ phụ
  await manager.update(BudgetTransaction,
    { ReferenceID: referenceId, Status: 'HOLD' },
    { Status: 'COMMITTED' }
  );
}
```

### 3.3. cancelFund (Hoàn trả HOLD)
```typescript
async cancelFund(budgetPeriodId: string, amount: number, referenceId: string, manager: EntityManager) {
  const bp = await manager.findOne(BudgetPeriod, {
    where: { id: budgetPeriodId },
    lock: { mode: "pessimistic_write" }
  });

  // Trả lại Encumbered
  bp.EncumberedAmount = Number(bp.EncumberedAmount) - amount;
  bp.BudgetAmountRemaining = bp.BudgetAmount - bp.EncumberedAmount - bp.ExpendedAmount;
  await manager.save(bp);

  // Đánh dấu sổ phụ là CANCELLED
  await manager.update(BudgetTransaction,
    { ReferenceID: referenceId, Status: 'HOLD' },
    { Status: 'CANCELLED' }
  );
}
```

### 3.4. OverBudgetPolicy Handler
```typescript
async handle(policy: string, bp: BudgetPeriod, requestedAmount: number, available: number) {
  switch (policy) {
    case 'HARD_BLOCK':
      throw new BadRequestException({
        code: 'OVER_BUDGET',
        message: `Vượt ngân sách! Khả dụng: ${available}, Yêu cầu: ${requestedAmount}`,
        available, requested: requestedAmount
      });

    case 'REQUIRE_MANAGER_APPROVAL':
      // Bẻ lái luồng sang BudgetManager
      await this.workflowService.rerouteToManager(bp.BudgetManagerID);
      break;

    case 'ALLOW_ALL':
      // Cho qua nhưng gửi notification cảnh báo
      await this.notificationService.sendOverBudgetWarning(bp.BudgetManagerID, requestedAmount, available);
      break;
  }
}
```

---

## 4. RECONCILIATION JOB (Đối soát tự động)
```typescript
// Chạy mỗi đêm lúc 2:00 AM
@Cron('0 2 * * *')
async reconcile() {
  const periods = await this.budgetPeriodRepo.find({ where: { Active: true } });
  for (const bp of periods) {
    const sumHold = await this.budgetTxRepo.sum('Amount', { BudgetPeriodID: bp.id, Status: 'HOLD' });
    const sumCommit = await this.budgetTxRepo.sum('Amount', { BudgetPeriodID: bp.id, Status: 'COMMITTED' });
    
    if (sumHold !== bp.EncumberedAmount || sumCommit !== bp.ExpendedAmount) {
      await this.alertService.sendReconciliationMismatch(bp, sumHold, sumCommit);
    }
  }
}
```

---

## 5. RỦI RO BACKEND
1. 🔴 **Deadlock:** 2 phiếu cùng Hold 2 quỹ theo thứ tự ngược → Lock Order cố định (Sort BudgetPeriodID ASC trước khi lock).
2. 🔴 **Inconsistency:** Server crash giữa chừng UPDATE/INSERT → Bọc trong DB Transaction (Atomic).
3. ⚠️ **Floating Point:** `decimal(18,3)` + phép cộng JS → Dùng `Number()` ép kiểu hoặc thư viện `decimal.js`.
4. ⚠️ **Reconciliation false alarm:** Nếu có phiếu đang trong Transaction chưa commit → Job đối soát phải skip các phiếu đang processing.
