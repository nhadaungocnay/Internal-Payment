# REQUEST - THIẾT KẾ BACKEND CHI TIẾT (NestJS)

---

## 1. CẤU TRÚC MODULE
```
src/modules/request/
  ├── request.module.ts
  ├── controllers/
  │   ├── request.controller.ts
  │   └── request-template.controller.ts
  ├── services/
  │   ├── request.service.ts             ← Core CRUD + Submit/Close
  │   ├── request-detail.service.ts      ← Quản lý chi tiết mặt hàng
  │   └── request-template.service.ts    ← Tạo từ mẫu
  ├── dto/
  └── entities/
```

---

## 2. API ENDPOINTS
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/api/v1/requests` | Danh sách (Filter status qua JOIN Transaction) |
| POST | `/api/v1/requests` | Tạo Draft (Payload: `{ transactionTypeId, title, budgetPeriodId }`) |
| GET | `/api/v1/requests/:id` | Chi tiết (JOIN Transaction lấy Status) |
| PUT | `/api/v1/requests/:id` | Cập nhật + Sync Transaction.Title |
| POST | `/api/v1/requests/:id/details` | CRUD chi tiết mặt hàng |
| POST | `/api/v1/requests/:id/submit` | Kích hoạt Submit flow |
| POST | `/api/v1/requests/:id/close` | Force Close + Refund Budget |
| POST | `/api/v1/requests/from-template/:templateId` | Tạo từ mẫu |
| GET | `/api/v1/requests/:id/budget-check` | Kiểm tra ngân sách realtime |

---

## 3. CORE LOGIC

### 3.1. Tạo Request (Draft)
```typescript
async create(dto: CreateRequestDto, currentUser: User) {
  return await this.dataSource.transaction(async (manager) => {
    // 1. Validate TransactionType thuộc nhóm REQUEST
    const category = await this.validateCategory(dto.transactionTypeId, 'REQUEST', manager);

    // 2. Tạo Node Transaction
    const node = await this.transactionService.createNode(dto.transactionTypeId, dto.title, null, manager);

    // 3. Tạo Request (Trỏ về Node)
    const request = manager.create(Request, {
      TransactionID: node.id,
      TransactionSEQ: node.TransactionSEQ,
      Title: dto.title,
      RequesterID: currentUser.employeeId,
      DepartmentID: currentUser.departmentId,
      BudgetPeriodID: dto.budgetPeriodId,
      ApprovalTreeID: dto.approvalTreeId,
      TotalAmount: 0,
      TotalAmountPaid: 0,
      TotalAmountRemaining: 0,
    });
    const saved = await manager.save(request);

    // 4. Cập nhật ReferenceID trên Node
    node.ReferenceID = saved.id;
    await manager.save(node);

    return saved;
  });
}
```

### 3.2. Submit (Cross-Module Orchestration)
```typescript
async submit(requestId: string, currentUser: User) {
  return await this.dataSource.transaction(async (manager) => {
    const request = await manager.findOne(Request, { where: { id: requestId } });

    // 1. Tính lại TotalAmount từ Detail
    const totalAmount = await this.recalculateTotal(requestId, manager);
    request.TotalAmount = totalAmount;
    request.TotalAmountRemaining = totalAmount;

    // 2. Hold Budget
    await this.budgetService.holdFund(request.BudgetPeriodID, totalAmount, request.TransactionID, manager);

    // 3. Kích hoạt Workflow chuyển trạng thái (SUBMIT transition)
    const txn = await manager.findOne(Transaction, { id: request.TransactionID });
    const submitTransition = await this.workflowService.findTransitionByName(txn, 'SUBMIT');
    await this.workflowEngine.executeTransition(txn.id, submitTransition.id, {}, currentUser);

    await manager.save(request);
  });
}
```

### 3.3. Force Close + Refund
```typescript
async forceClose(requestId: string, currentUser: User) {
  return await this.dataSource.transaction(async (manager) => {
    const request = await manager.findOne(Request, { where: { id: requestId } });
    const refundAmount = request.TotalAmount - request.TotalAmountPaid;

    if (refundAmount > 0) {
      await this.budgetService.cancelFund(request.BudgetPeriodID, refundAmount, request.TransactionID, manager);
    }

    // Chuyển trạng thái sang CLOSED
    await this.workflowEngine.executeTransition(request.TransactionID, 'CLOSE_TRANSITION', {}, currentUser);
  });
}
```

---

## 4. RỦI RO BACKEND
1. 🔴 **TotalAmount tính sai:** Backend PHẢI SUM từ Detail. KHÔNG tin Frontend. Chỉ tính tại thời điểm Submit.
2. 🔴 **Force Close Refund sai:** `RefundAmount = TotalAmount - TotalAmountPaid`. Nếu âm → BUG nghiêm trọng.
3. ⚠️ **Detail Update sau Submit:** Nếu user Edit Detail sau khi Submit → Check `editable` property trên Status.
4. ⚠️ **Template stale:** ProductID trong Template bị Inactive → Skip + Warning khi tạo từ mẫu.
