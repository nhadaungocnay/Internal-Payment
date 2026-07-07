# ADVANCE & PAYMENT - THIẾT KẾ BACKEND CHI TIẾT (NestJS)

---

## 1. CẤU TRÚC MODULE
```
src/modules/
  ├── advance/
  │   ├── advance.module.ts
  │   ├── controllers/advance.controller.ts
  │   ├── services/
  │   │   ├── advance.service.ts              ← CRUD + Submit
  │   │   ├── advance-clearance.service.ts    ← Thuật toán cấn trừ
  │   │   └── advance-debt-checker.service.ts ← Kiểm tra công nợ
  │   ├── dto/
  │   └── entities/
  └── payment/
      ├── payment.module.ts
      ├── controllers/payment.controller.ts
      ├── services/
      │   ├── payment.service.ts              ← Direct Payment
      │   ├── payment-clearance.service.ts    ← Hoàn ứng
      │   ├── payment-audit.service.ts        ← KT chốt số
      │   └── dispatcher.service.ts           ← Chia bài KT
      ├── dto/
      └── entities/
```

---

## 2. API ENDPOINTS

### Advance
| Method | Endpoint | Mô tả |
|---|---|---|
| POST | `/api/v1/advances` | Tạo phiếu tạm ứng |
| GET | `/api/v1/advances` | Danh sách (Filter) |
| GET | `/api/v1/advances/uncleared?employeeId=X` | Danh sách còn nợ |
| POST | `/api/v1/advances/:id/submit` | Submit + Hold Budget |

### Payment
| Method | Endpoint | Mô tả |
|---|---|---|
| POST | `/api/v1/payments/direct` | Thanh toán thẳng (Kèm `requestId`) |
| POST | `/api/v1/payments/clearance` | Hoàn ứng (Kèm `advanceId` + danh sách hóa đơn) |
| PUT | `/api/v1/payments/:id/audit` | KT chốt số tiền hợp lệ |
| POST | `/api/v1/payments/:id/submit` | Submit + Commit Budget |

---

## 3. CORE LOGIC

### 3.1. Advance Debt Checker (Kiểm tra công nợ)
```typescript
async checkDebt(employeeId: string): Promise<DebtCheckResult> {
  const unclearedAdvances = await this.advanceRepo.find({
    where: { RequesterID: employeeId, RemainingClearingAmount: MoreThan(0) }
  });

  const totalDebt = unclearedAdvances.reduce((sum, a) => sum + Number(a.RemainingClearingAmount), 0);
  const oldestAdvance = unclearedAdvances.sort((a, b) => a.CreatedAt - b.CreatedAt)[0];
  const daysOverdue = oldestAdvance ? daysBetween(oldestAdvance.CreatedAt, new Date()) : 0;

  return {
    hasDebt: totalDebt > 0,
    totalDebt,
    daysOverdue,
    blocked: daysOverdue > 90 || totalDebt > 100_000_000,  // Cấu hình từ SystemConfig
    unclearedCount: unclearedAdvances.length,
  };
}
```

### 3.2. Clearance Algorithm (Thuật toán cấn trừ)
```typescript
async processClearance(paymentId: string, advanceId: string, manager: EntityManager) {
  const payment = await manager.findOne(Payment, { id: paymentId });
  const advance = await manager.findOne(Advance, { id: advanceId });

  // 1. Tổng số KT đã chốt
  const accountantTotal = await manager
    .createQueryBuilder(PaymentDetail, 'pd')
    .where('pd.PaymentID = :id', { id: paymentId })
    .select('SUM(pd.AccountantAmount)', 'total')
    .getRawOne();
  const clearingAmount = Number(accountantTotal.total);

  // 2. Tính chênh lệch
  const advanceAmount = Number(advance.AdvanceAmount);
  const difference = clearingAmount - advanceAmount;

  // 3. Xử lý ngân sách
  if (difference > 0) {
    // Chi thêm → Hold thêm
    await this.budgetService.holdFund(advance.BudgetPeriodID, difference, payment.TransactionID, manager);
  } else if (difference < 0) {
    // Hoàn trả dư
    await this.budgetService.cancelFund(advance.BudgetPeriodID, Math.abs(difference), advance.TransactionID, manager);
  }

  // 4. Commit toàn bộ
  await this.budgetService.commitFund(advance.BudgetPeriodID, clearingAmount, payment.TransactionID, manager);

  // 5. Ghi bảng đối trừ
  await manager.save(AdvancePayment, {
    AdvanceID: advanceId,
    PaymentID: paymentId,
    CurrentRemainingAmount: advance.RemainingClearingAmount,
    ClearingAmount: clearingAmount,
    NewRemainingAmount: 0,
  });

  // 6. Cập nhật Advance
  advance.ClearingAmount = clearingAmount;
  advance.RemainingClearingAmount = 0;
  await manager.save(advance);

  // 7. Ghi sổ cái chi phí (OLAP)
  await this.expenseTransactionService.writeEntries(payment, manager);

  // 8. Tạo TransactionLink
  await this.transactionLinkService.createLink(advance.TransactionID, payment.TransactionID, manager);
}
```

### 3.3. Accountant Audit (KT chốt số)
```typescript
async auditPaymentDetail(paymentId: string, detailId: string, accountantAmount: number, currentUser: User) {
  const detail = await this.paymentDetailRepo.findOne({ where: { id: detailId, PaymentID: paymentId } });
  
  // Lưu song song: EmployeeAmount giữ nguyên, AccountantAmount được KT cập nhật
  detail.AccountantAmount = accountantAmount;
  await this.paymentDetailRepo.save(detail);

  // Recalculate Payment.AccountantTotalAmount
  const total = await this.paymentDetailRepo
    .createQueryBuilder('pd')
    .where('pd.PaymentID = :id', { id: paymentId })
    .select('SUM(pd.AccountantAmount)', 'total')
    .getRawOne();
  
  await this.paymentRepo.update(paymentId, { AccountantTotalAmount: total.total });
}
```

### 3.4. Dispatcher (Chia bài Kế toán)
```typescript
async dispatch(transactionId: string, categoryId: string, manager: EntityManager) {
  const approvers = await manager.find(AccountingCategoryApprover, { where: { CategoryID: categoryId } });
  // Round-robin hoặc Least-loaded
  const assigned = this.pickLeastLoadedAccountant(approvers);
  await this.notificationService.sendAssignment(assigned, transactionId);
}
```

---

## 4. BACKGROUND JOBS
```typescript
// Nhắc nhở hoàn ứng (Chạy hàng ngày lúc 8:00 AM)
@Cron('0 8 * * *')
async remindAdvanceClearance() {
  const overdueAdvances = await this.advanceRepo.find({
    where: { RemainingClearingAmount: MoreThan(0), CreatedAt: LessThan(daysAgo(30)) }
  });
  for (const adv of overdueAdvances) {
    const daysPassed = daysBetween(adv.CreatedAt, new Date());
    if (daysPassed === 30 || daysPassed === 60 || daysPassed === 90) {
      await this.emailService.sendReminder(adv.RequesterID, adv);
    }
  }
}
```

---

## 5. RỦI RO BACKEND
1. 🔴 **Clearance tính sai:** Unit Test bắt buộc cho 3 kịch bản: Ứng=Chi, Ứng<Chi, Ứng>Chi.
2. 🔴 **Double Payment:** Validator: `Request.TotalAmountRemaining >= PaymentAmount` trước khi cho Submit.
3. 🔴 **Budget race condition:** holdFund + commitFund phải nằm trong cùng 1 DB Transaction + Pessimistic Lock.
4. ⚠️ **KT quên audit:** Phiếu Payment ở trạng thái Pending_Audit quá 7 ngày → Background Job nhắc nhở.
