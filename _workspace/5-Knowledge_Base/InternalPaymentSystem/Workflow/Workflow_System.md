# Workflow — System Architecture & Flow (v1.71.0)

`WorkflowEngineService.executeTransition()` chạy trong `dataSource.transaction(manager)` và tự động gọi `FinancialStageHookService.onStageTransition({ fromStage, toStage, toIsFinal, transaction, manager })`.
