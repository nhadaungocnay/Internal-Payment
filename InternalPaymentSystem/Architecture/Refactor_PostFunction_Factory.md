# Refactor PostFunction to Factory Pattern

## 1. Context & Problem
Hiện tại, `workflow-engine.service.ts` đang hardcode logic cho các Built-in PostFunctions như `ASSIGN_TO_FIELD`, `APPROVAL_TRANSITION` bằng các block `if/else`.
Điều này vi phạm nguyên tắc Open/Closed của SOLID, khiến Động cơ chính (Core Engine) phải bị sửa đổi mỗi khi hệ thống có thêm một nghiệp vụ PostFunction mới.

## 2. Solution: Plug & Play
Chúng ta áp dụng Factory Pattern:
- **Interface**: `WorkflowElementExecutor`
- **Factory**: `WorkflowExecutorFactory`
- **Các Plugin Class**: `AssignToFieldExecutor`, `ApprovalTransitionExecutor`, ...

Thay vì:
```typescript
if (pfType === 'ASSIGN_TO_FIELD') {
  await this.executeAssignToField(pf, txn, manager);
} else if (pfType === 'APPROVAL_TRANSITION') { ... }
```

Chúng ta sẽ gọi chung qua Factory:
```typescript
const executor = this.executorFactory.getExecutor(pfType);
if (executor) {
  await executor.execute(manager, txn, pf);
}
```

## 3. Impact
- Thay đổi cấu trúc code ở Backend, không ảnh hưởng Database, không ảnh hưởng API payload của Frontend.
- Làm cho code dễ test (Unit test) từng PostFunction riêng biệt.
- Sẵn sàng cho việc scale các PostFunction trong tương lai.
