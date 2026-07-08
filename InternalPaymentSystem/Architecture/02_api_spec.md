# 2. API Specification

| Module | Controller | Method | Endpoint | Description |
|---|---|---|---|---|
| workflow | WorkflowDesignerController | **GET** | `/v1/workflows/:id/diagram` | |
| workflow | WorkflowDesignerController | **PUT** | `/v1/workflows/:id/diagram` | |
| workflow | WorkflowCrudController | **GET** | `/v1/workflows-crud/workflows` | |
| workflow | WorkflowCrudController | **POST** | `/v1/workflows-crud/workflows` | |
| workflow | WorkflowCrudController | **PUT** | `/v1/workflows-crud/workflows/:id` | |
| workflow | WorkflowCrudController | **DELETE** | `/v1/workflows-crud/workflows/:id` | |
| workflow | WorkflowCrudController | **GET** | `/v1/workflows-crud/status` | |
| workflow | WorkflowCrudController | **POST** | `/v1/workflows-crud/status` | |
| workflow | WorkflowCrudController | **PUT** | `/v1/workflows-crud/status/:id` | |
| workflow | WorkflowCrudController | **DELETE** | `/v1/workflows-crud/status/:id` | |
| workflow | WorkflowCrudController | **GET** | `/v1/workflows-crud/scripts` | |
| workflow | WorkflowCrudController | **POST** | `/v1/workflows-crud/scripts` | |
| workflow | WorkflowCrudController | **PUT** | `/v1/workflows-crud/scripts/:id` | |
| workflow | WorkflowCrudController | **DELETE** | `/v1/workflows-crud/scripts/:id` | |
| workflow | WorkflowCrudController | **GET** | `/v1/workflows-crud/properties` | |
| workflow | WorkflowCrudController | **POST** | `/v1/workflows-crud/properties` | |
| workflow | WorkflowCrudController | **PUT** | `/v1/workflows-crud/properties/:id` | |
| workflow | WorkflowCrudController | **DELETE** | `/v1/workflows-crud/properties/:id` | |
| workflow | StatusCategoryController | **POST** | `/v1/workflows-crud/categories` | |
| workflow | StatusCategoryController | **GET** | `/v1/workflows-crud/categories` | |
| workflow | StatusCategoryController | **GET** | `/v1/workflows-crud/categories/:id` | |
| workflow | StatusCategoryController | **PUT** | `/v1/workflows-crud/categories/:id` | |
| workflow | StatusCategoryController | **DELETE** | `/v1/workflows-crud/categories/:id` | |
| workflow | ApprovalController | **GET** | `/v1/approval/inbox` | |
| workflow | ApprovalController | **POST** | `/v1/approval/seed-transfer-workflow` | |
| transaction | TransactionController | **GET** | `/v1/transactions` | |
| transaction | TransactionController | **GET** | `/v1/transactions/:id` | |
| transaction | TransactionController | **GET** | `/v1/transactions/:id/history` | |
| transaction | TransactionController | **GET** | `/v1/transactions/:id/related` | |
| transaction | TransactionController | **POST** | `/v1/transactions` | |
| transaction | TransactionWorkflowController | **POST** | `/v1/transactions/:id/transition` | |
| transaction | TransactionWorkflowController | **GET** | `/v1/transactions/:id/available-transitions` | |
| transaction | TransactionTypeController | **GET** | `/v1/transaction-types/categories` | |
| transaction | TransactionTypeController | **POST** | `/v1/transaction-types/categories` | |
| transaction | TransactionTypeController | **PATCH** | `/v1/transaction-types/categories/:id` | |
| transaction | TransactionTypeController | **DELETE** | `/v1/transaction-types/categories/:id` | |
| transaction | TransactionTypeController | **GET** | `/v1/transaction-types` | |
| transaction | TransactionTypeController | **POST** | `/v1/transaction-types` | |
| transaction | TransactionTypeController | **PATCH** | `/v1/transaction-types/:id` | |
| transaction | TransactionTypeController | **DELETE** | `/v1/transaction-types/:id` | |
| transaction | SearchController | **GET** | `/v1/search` | |
| request | RequestController | **POST** | `/v1/requests` | |
| request | RequestController | **GET** | `/v1/requests` | |
| request | RequestController | **GET** | `/v1/requests/:id` | |
| request | RequestController | **POST** | `/v1/requests/:id/submit` | |
| product | ProductController | **POST** | `/product/categories` | |
| product | ProductController | **GET** | `/product/categories` | |
| product | ProductController | **PATCH** | `/product/categories/:id` | |
| product | ProductController | **DELETE** | `/product/categories/:id` | |
| product | ProductController | **POST** | `/product/categories/bulk-delete` | |
| product | ProductController | **POST** | `/product/subcategories` | |
| product | ProductController | **GET** | `/product/subcategories` | |
| product | ProductController | **PATCH** | `/product/subcategories/:id` | |
| product | ProductController | **DELETE** | `/product/subcategories/:id` | |
| product | ProductController | **POST** | `/product/subcategories/bulk-delete` | |
| product | ProductController | **POST** | `/product/items` | |
| product | ProductController | **GET** | `/product/items` | |
| product | ProductController | **PATCH** | `/product/items/:id` | |
| product | ProductController | **DELETE** | `/product/items/:id` | |
| product | ProductController | **POST** | `/product/items/bulk-delete` | |
| product | ProductController | **POST** | `/product/units` | |
| product | ProductController | **GET** | `/product/units` | |
| product | ProductController | **PATCH** | `/product/units/:id` | |
| product | ProductController | **DELETE** | `/product/units/:id` | |
| product | ProductController | **POST** | `/product/units/bulk-delete` | |
| product | ProductController | **POST** | `/product/product-units` | |
| product | ProductController | **GET** | `/product/product-units` | |
| product | ProductController | **PATCH** | `/product/product-units/:id` | |
| product | ProductController | **DELETE** | `/product/product-units/:id` | |
| product | ProductController | **POST** | `/product/product-units/bulk-delete` | |
| org | OrgController | **POST** | `/org/departments` | |
| org | OrgController | **GET** | `/org/departments` | |
| org | OrgController | **PATCH** | `/org/departments/:id` | |
| org | OrgController | **DELETE** | `/org/departments/:id` | |
| org | OrgController | **POST** | `/org/departments/bulk-delete` | |
| org | OrgController | **POST** | `/org/employees` | |
| org | OrgController | **GET** | `/org/employees` | |
| org | OrgController | **PATCH** | `/org/employees/:id` | |
| org | OrgController | **DELETE** | `/org/employees/:id` | |
| org | OrgController | **POST** | `/org/employees/bulk-delete` | |
| org | OrgController | **GET** | `/org/positions` | |
| org | OrgController | **POST** | `/org/positions` | |
| org | OrgController | **PATCH** | `/org/positions/:id` | |
| org | OrgController | **DELETE** | `/org/positions/:id` | |
| org | OrgController | **POST** | `/org/positions/bulk-delete` | |
| expense | ExpenseController | **POST** | `/expense/categories` | |
| expense | ExpenseController | **GET** | `/expense/categories` | |
| expense | ExpenseController | **PATCH** | `/expense/categories/:id` | |
| expense | ExpenseController | **DELETE** | `/expense/categories/:id` | |
| expense | ExpenseController | **POST** | `/expense/categories/bulk-delete` | |
| expense | ExpenseController | **POST** | `/expense/subcategories` | |
| expense | ExpenseController | **GET** | `/expense/subcategories` | |
| expense | ExpenseController | **PATCH** | `/expense/subcategories/:id` | |
| expense | ExpenseController | **DELETE** | `/expense/subcategories/:id` | |
| expense | ExpenseController | **POST** | `/expense/subcategories/bulk-delete` | |
| expense | ExpenseController | **POST** | `/expense/items` | |
| expense | ExpenseController | **GET** | `/expense/items` | |
| expense | ExpenseController | **PATCH** | `/expense/items/:id` | |
| expense | ExpenseController | **DELETE** | `/expense/items/:id` | |
| expense | ExpenseController | **POST** | `/expense/items/bulk-delete` | |
| excel | ExcelController | **GET** | `/excel/template/:model` | |
| excel | ExcelController | **GET** | `/excel/export/:model` | |
| excel | ExcelController | **POST** | `/excel/import/:model/validate` | |
| excel | ExcelController | **POST** | `/excel/import/:model/confirm` | |
| budget | BudgetController | **GET** | `/v1/budgets` | |
| budget | BudgetController | **GET** | `/v1/budgets/master/periods` | |
| budget | BudgetController | **POST** | `/v1/budgets/master/periods` | |
| budget | BudgetController | **POST** | `/v1/budgets/master/periods/bulk-delete` | |
| budget | BudgetController | **POST** | `/v1/budgets` | |
| budget | BudgetController | **POST** | `/v1/budgets/bulk-delete` | |
| budget | BudgetController | **GET** | `/v1/budgets/periods` | |
| budget | BudgetController | **POST** | `/v1/budgets/periods` | |
| budget | BudgetController | **POST** | `/v1/budgets/periods/bulk-delete` | |
| budget | BudgetController | **GET** | `/v1/budgets/periods/:id` | |
| budget | BudgetController | **PATCH** | `/v1/budgets/master/periods/:id` | |
| budget | BudgetController | **PATCH** | `/v1/budgets/:id` | |
| budget | BudgetController | **PATCH** | `/v1/budgets/periods/:id` | |
| budget | BudgetTransferController | **GET** | `/v1/budgets/transfers` | |
| budget | BudgetTransferController | **GET** | `/v1/budgets/transfers/:id` | |
| budget | BudgetTransferController | **POST** | `/v1/budgets/transfers` | |
| budget | BudgetTransferController | **DELETE** | `/v1/budgets/transfers/:id` | |
| budget | BudgetTransactionController | **GET** | `/v1/budget-transactions` | |
| budget | BudgetOwnerController | **GET** | `/v1/budgets/owners` | |
| budget | BudgetOwnerController | **GET** | `/v1/budgets/owners/:id` | |
| budget | BudgetOwnerController | **POST** | `/v1/budgets/owners` | |
| budget | BudgetOwnerController | **PATCH** | `/v1/budgets/owners/:id` | |
| budget | BudgetOwnerController | **POST** | `/v1/budgets/owners/bulk-delete` | |
| budget | BudgetDepartmentController | **POST** | `/budget-department` | |
| budget | BudgetDepartmentController | **GET** | `/budget-department` | |
| budget | BudgetDepartmentController | **GET** | `/budget-department/allowed/:departmentId` | |
| budget | BudgetDepartmentController | **GET** | `/budget-department/:id` | |
| budget | BudgetDepartmentController | **PUT** | `/budget-department/:id` | |
| budget | BudgetDepartmentController | **DELETE** | `/budget-department/:id` | |
| budget | BudgetChangeController | **GET** | `/v1/budgets/changes` | |
| budget | BudgetChangeController | **GET** | `/v1/budgets/changes/:id` | |
| budget | BudgetChangeController | **POST** | `/v1/budgets/changes` | |
| budget | BudgetChangeController | **DELETE** | `/v1/budgets/changes/:id` | |
| budget | BudgetChangeController | **POST** | `/v1/budgets/changes/bulk-delete` | |
| budget | BudgetApprovalTreeController | **GET** | `/v1/budgets/approval-trees` | |
| budget | BudgetApprovalTreeController | **POST** | `/v1/budgets/approval-trees` | |
| budget | BudgetApprovalTreeController | **DELETE** | `/v1/budgets/approval-trees/:id` | |
| approval | ApprovalController | **POST** | `/approval/trees` | |
| approval | ApprovalController | **GET** | `/approval/trees` | |
| approval | ApprovalController | **PATCH** | `/approval/trees/:id` | |
| approval | ApprovalController | **DELETE** | `/approval/trees/:id` | |
| approval | ApprovalController | **POST** | `/approval/trees/bulk-delete` | |
| approval | ApprovalController | **POST** | `/approval/trees/generate-from-positions` | |
| approval | ApprovalController | **POST** | `/approval/trees/:id/clone` | |
| approval | ApprovalController | **POST** | `/approval/trees/:id/reindex` | |
| approval | ApprovalController | **POST** | `/approval/trees/:id/apply-running` | |
| approval | ApprovalController | **POST** | `/approval/delegations` | |
| approval | ApprovalController | **GET** | `/approval/delegations` | |
| approval | ApprovalController | **PATCH** | `/approval/delegations/:id` | |
| approval | ApprovalController | **DELETE** | `/approval/delegations/:id` | |
| advance-payment | AdvancePaymentController | **POST** | `/v1/advance-payment/advances` | |
| advance-payment | AdvancePaymentController | **POST** | `/v1/advance-payment/advances/:id/submit` | |
| advance-payment | AdvancePaymentController | **GET** | `/v1/advance-payment/advances` | |
| advance-payment | AdvancePaymentController | **GET** | `/v1/advance-payment/advances/:id` | |
| advance-payment | AdvancePaymentController | **POST** | `/v1/advance-payment/payments` | |
| advance-payment | AdvancePaymentController | **POST** | `/v1/advance-payment/payments/:id/submit` | |
| advance-payment | AdvancePaymentController | **GET** | `/v1/advance-payment/payments` | |
| advance-payment | AdvancePaymentController | **GET** | `/v1/advance-payment/payments/:id` | |

## 2.1. Standard API Flow Diagram
```mermaid
sequenceDiagram
    participant C as Client (Frontend)
    participant Auth as AuthGuard
    participant Ctl as Controller
    participant Svc as Service
    participant DB as PostgreSQL

    C->>Ctl: Request API (with JWT Bearer)
    Ctl->>Auth: Validate JWT Token
    
    alt Invalid Token
        Auth-->>C: 401 Unauthorized
    else Valid Token
        Auth->>Ctl: Pass User Info (userId, role)
        Ctl->>Svc: Call Business Logic
        Svc->>DB: Query / Mutate Data
        DB-->>Svc: Return Entity/Result
        Svc-->>Ctl: Return Formatted Data
        Ctl-->>C: HTTP 200/201 (JSON Response)
    end
```
