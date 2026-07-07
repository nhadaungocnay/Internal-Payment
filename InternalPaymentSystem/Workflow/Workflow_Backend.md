# WORKFLOW - THIẾT KẾ BACKEND CHI TIẾT (NestJS)

---

## 1. CẤU TRÚC MODULE
```
src/modules/workflow/
  ├── workflow.module.ts
  ├── controllers/
  │   ├── workflow.controller.ts          ← CRUD Workflow/Status/Transition
  │   ├── script-registry.controller.ts   ← CRUD Scripts + Test Sandbox
  │   ├── property-dictionary.controller.ts
  │   ├── status-category.controller.ts   ← [MỚI] CRUD StatusCategory
  │   └── approval.controller.ts          ← Inbox, Approve, Reject, Delegate
  ├── services/
  │   ├── workflow-engine.service.ts       ← ⭐ Core: executeTransition()
  │   ├── condition-evaluator.service.ts   ← Parse & eval Nested AND/OR
  │   ├── script-executor.service.ts       ← isolated-vm Sandbox Runner
  │   ├── approval-router.service.ts       ← Tìm người duyệt tiếp theo (4 modes: ORG/ANY/ALL/VOTE)
  │   ├── approval-inbox.service.ts        ← Query việc cần duyệt
  │   ├── delegation-checker.service.ts    ← Kiểm tra ủy quyền
  │   ├── escalation.service.ts            ← [MỚI] CronJob nhắc nhở + leo cấp khi quá MaxWaitHours
  │   ├── status-category.service.ts       ← [MỚI] CRUD StatusCategory
  │   └── workflow-executor.factory.ts     ← [MỚI] Factory pattern cho built-in executors
  ├── executors/                           ← [MỚI] 5 Built-in Budget Post-Function Executors
  │   ├── budget-hold.executor.ts          ← BUDGET_HOLD: Giữ chỗ ngân sách
  │   ├── budget-commit.executor.ts        ← BUDGET_COMMIT: Xác nhận chi
  │   ├── budget-cancel.executor.ts        ← BUDGET_CANCEL: Hoàn trả ngân sách
  │   ├── budget-adjust.executor.ts        ← BUDGET_ADJUST: Điều chỉnh số tiền hold
  │   └── budget-transfer.executor.ts      ← BUDGET_TRANSFER: Chuyển khoản ngân sách
  ├── dto/
  └── entities/
```

---

## 2. API ENDPOINTS
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/api/v1/workflows` | Danh sách quy trình |
| POST | `/api/v1/workflows` | Tạo quy trình mới |
| GET | `/api/v1/workflows/:id/diagram` | JSON để vẽ State Machine |
| POST | `/api/v1/workflows/:id/statuses` | Thêm Status vào Workflow |
| POST | `/api/v1/workflows/:id/transitions` | Thêm Transition |
| PUT | `/api/v1/workflow-statuses/:id/properties` | Cập nhật PropertiesJSON |
| GET | `/api/v1/script-registry` | Danh sách Scripts |
| POST | `/api/v1/script-registry` | Tạo Script mới |
| POST | `/api/v1/script-registry/test` | Test Script trong Sandbox |
| GET | `/api/v1/property-dictionary` | Danh sách từ điển Properties |
| GET | `/api/v1/approval/inbox` | Việc cần duyệt cho User hiện tại |
| POST | `/api/v1/approval/:transactionId/execute/:transitionId` | Kích hoạt chuyển trạng thái |

---

## 3. CORE ENGINE: executeTransition()
```typescript
async executeTransition(transactionId: string, transitionId: string, payload: any, currentUser: User) {
  return await this.dataSource.transaction(async (manager) => {
    // 1. Lock Transaction
    const txn = await manager.findOne(Transaction, {
      where: { id: transactionId },
      lock: { mode: "pessimistic_write" }
    });
    const transition = await this.getTransition(transitionId);

    // 2. Evaluate Conditions (AND/OR Tree)
    if (transition.PropertiesJSON?.conditions) {
      const met = await this.conditionEvaluator.evaluate(transition.PropertiesJSON.conditions, txn, currentUser);
      if (!met) throw new ForbiddenException('Điều kiện không thỏa mãn');
    }

    // 3. Run Validators
    if (transition.PropertiesJSON?.validators) {
      for (const v of transition.PropertiesJSON.validators) {
        const result = await this.scriptExecutor.run(v.code, { txn, payload, user: currentUser });
        if (!result) throw new BadRequestException(v.errorMessage || 'Validation thất bại');
      }
    }

    // 4. Update Status (Centralized on Transaction table)
    const nextStatus = await this.getWorkflowStatus(transition.ToStatusID);
    txn.StatusID = nextStatus.StatusID;
    txn.StatusCode = nextStatus.StatusCode;
    txn.StatusName = nextStatus.StatusName;
    await manager.save(txn);

    // 5. Run Post-Functions (Ordered)
    if (transition.PropertiesJSON?.postFunctions) {
      const sorted = transition.PropertiesJSON.postFunctions.sort((a, b) => a.order - b.order);
      for (const pf of sorted) {
        await this.scriptExecutor.run(pf.code, { txn, payload, user: currentUser, manager });
      }
    }

    // 6. Log History (Immutable + Snapshot)
    await manager.save(WorkflowHistory, {
      TransactionID: transactionId,
      TransitionID: transitionId,
      FromStatusID: transition.FromStatusID,
      ToStatusID: transition.ToStatusID,
      TransitionName: transition.TransitionName,    // Snapshot
      FromStatusName: txn.StatusName,                // Snapshot
      ToStatusName: nextStatus.StatusName,           // Snapshot
      Comment: payload.comment,
      CreatedBy: currentUser.username,
    });

    // 7. Route next approver
    if (nextStatus.PropertiesJSON?.['routing.mode'] === 'APPROVAL_TREE') {
      await this.approvalRouter.findNextApprover(txn, manager);
    } else if (nextStatus.PropertiesJSON?.['routing.mode'] === 'ACCOUNTING_DISPATCH') {
      await this.approvalRouter.dispatchToAccountant(txn, payload.categoryId, manager);
    }
  });
}
```

---

## 4. CONDITION EVALUATOR (Nested AND/OR)
```typescript
async evaluate(node: ConditionNode, txn: Transaction, user: User): Promise<boolean> {
  if ('operator' in node) {
    // Group node (AND/OR)
    const results = await Promise.all(
      node.rules.map(rule => this.evaluate(rule, txn, user))
    );
    return node.operator === 'AND'
      ? results.every(Boolean)
      : results.some(Boolean);
  } else {
    // Leaf node: Run script
    return await this.scriptExecutor.run(node.code, { txn, user });
  }
}
```

---

## 5. APPROVAL ROUTER — *Cập nhật v2.0.0 (4 Modes)*
```typescript
// 4 chế độ routing: ORG (Tuần tự theo cấp), ANY (1 trong N), ALL (Tất cả), VOTE (Biểu quyết)
async findNextApprover(txn: Transaction, manager: EntityManager) {
  // 1. Lấy ApprovalTree từ chứng từ
  const tree = await this.getApprovalTree(txn);
  
  // 2. Tìm bậc duyệt tiếp theo
  const currentPriority = txn.CurrentPriority || 0;
  const nextDetails = await manager.find(ApprovalDetail, {
    where: { ApprovalTreeID: tree.id, Priority: MoreThan(currentPriority), Active: true },
    order: { Priority: 'ASC' }
  });

  // 3. Phân giải người duyệt: EMPLOYEE (trực tiếp) hoặc POSITION (động)
  for (const detail of nextDetails) {
    if (detail.ApproverType === 'POSITION') {
      detail.resolvedApproverID = await this.resolveTargetId(detail.PositionID, txn.DepartmentID, manager);
    }
  }
  
  // 4. Lọc theo Limit (Chỉ lấy người có Limit >= TotalAmount hoặc Limit = 0)
  const qualified = nextDetails.filter(d => d.Limit >= txn.TotalAmount || d.Limit === 0);
  
  // 5. Check Delegation (Ủy quyền)
  const today = new Date();
  for (const detail of qualified) {
    const approverId = detail.ApproverType === 'EMPLOYEE' ? detail.ApproverID : detail.resolvedApproverID;
    const delegation = await this.delegationChecker.findActive(approverId, today);
    if (delegation) {
      detail.ActualApproverID = delegation.ToEmployeeID; // Swap người duyệt
    }
  }
  
  // 6. Gán và gửi notification
  await this.assignApprovers(txn, qualified, manager);
}

// Phân giải Position → Employee (Recursive department fallback)
async resolveTargetId(positionId: string, departmentId: string, manager: EntityManager): Promise<string> {
  // Tìm employee có PositionID tại departmentId, nếu không có thì leo lên ParentDepartment
  const emp = await manager.findOne(Employee, {
    where: { PositionID: positionId, DepartmentID: departmentId, Active: true }
  });
  if (emp) return emp.id;
  const dept = await manager.findOne(Department, { where: { id: departmentId } });
  if (dept?.ParentDepartmentID) {
    return this.resolveTargetId(positionId, dept.ParentDepartmentID, manager);
  }
  return null;
}
```

---

## 6. RỦI RO BACKEND
1. 🔴 **Circular Transition:** A→B→C→A vô hạn → Thêm `MaxTransitionDepth = 10`. Vượt quá → Throw + Rollback.
2. 🔴 **Script Sandbox escape:** isolated-vm phải chặn `process`, `require`, `fetch`, `eval`.
3. 🔴 **Approval Tree Deadlock:** Không tìm được người duyệt → Fallback tới Super Approver hoặc BudgetManager.
4. ⚠️ **PropertiesJSON parse lỗi:** Wrap trong try-catch. Nếu parse fail → Log error + Skip (không crash engine).
