# Technical Spec — Workflow v2 & Budget 5-Bucket Engine

> **Phiên bản:** `v1.71.0` | **Ngày:** 2026-12-01

## 1. Backend: `FinancialStageHookService` & `WorkflowEngineService`
- **`WorkflowStatus.SemanticStage`:** Kiểu `BudgetBucketStage = 'AVAILABLE' | 'RESERVED' | 'PAYABLE' | 'ADVANCED' | 'COMMITTED'` (tương thích ngược chuỗi cũ).
- **`WorkflowEngineService.executeTransition()`:** Chạy trong `dataSource.transaction(manager)`. Nếu transition không gắn script tài chính thủ công cũ (`MANUAL_FIN_SCRIPTS`), tự động gọi `FinancialStageHookService.onStageTransition({ fromStage, toStage, toIsFinal, transaction, manager })`.
- **Nhận diện `BudgetChange` / `BudgetTransfer`:** Dùng `manager.exists(BudgetChange | BudgetTransfer, { where: { TransactionNodeID: transaction.id } })`.

## 2. Frontend: `SemanticStageBoard.tsx`
- Hiển thị 5 cột ngang kéo-thả (`AVAILABLE → RESERVED → PAYABLE → ADVANCED → COMMITTED`), dùng chung hàm `inferBucket(node)` với `NodePropertiesPanel.tsx`.
- Ẩn 24 script ngân sách tự động khỏi `AddRuleModal.tsx` và `/workflow/scripts`.

## 3. Bộ Eval Test (`cd backend && npm run eval`)
- **5/5 suites, 24/24 tests PASS:** `budget-workflow.eval.spec.ts`, `nine-transactions.eval.spec.ts`, `workflow-v2-modules.eval.spec.ts`, `security-concurrency.eval.spec.ts`, `setup-bootstrap.eval.spec.ts`.
