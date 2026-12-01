# Technical Spec — Kiến trúc Tổng thể & Database (74 Entities)

> **Phiên bản:** `v1.71.0` | **Ngày:** 2026-12-01

## 1. Stack & Kiến trúc
- **Backend:** NestJS + TypeORM (`backend/src`), GlobalExceptionFilter, Swagger/DTO validation.
- **Frontend:** Next.js 16 (App Router, Turbopack, Ant Design, `next-intl` `vi`/`en`).
- **Database:** Multi-RDBMS — **PostgreSQL 15** (Production mặc định), **SQL Server 2022** (`docker-compose.mssql.yml`), **SQLite** (Dev/Jest).

## 2. 74 TypeORM Entities (9 Domains)
- **Core & Auth (15):** `User`, `Role`, `UserRole`, `ModelAccess`, `AppMenu`, `SystemConfig`, `Language`, `TranslationKey`, `TranslationValue`, `IdempotencyKey`, `Attachment`, `Comment`, `Notification`, `AuditLog`, `JobSchedule`.
- **Master Data (14):** `Department`, `Employee`, `ApprovalPosition`, `ExpenseCategory/Sub/Expense`, `ProductCategory/Sub/Product`, `Unit`, `ProductUnit`, `ApprovalTree/Detail/Delegation`.
- **Budget 5-Bucket (12):** `Budget`, `Period`, `BudgetPeriod`, `BudgetTransaction`, `ExpenseTransaction`, `BudgetOwner`, `BudgetApprovalTree`, `BudgetDepartment`, `BudgetTransfer/Detail`, `BudgetChange/Detail`.
- **Transaction & Workflow (14):** `Transaction`, `TransactionType`, `TransactionTypeCategory`, `TransactionLink`, `TransactionAuditLog`, `TransactionWatcher`, `Status`, `StatusCategory`, `Workflow`, `WorkflowStatus` (`SemanticStage`), `WorkflowStatusTransition`, `WorkflowHistory`, `WorkflowScriptRegistry`, `WorkflowPropertyDictionary`.
- **Financial Docs (14):** `Request/Detail/Template/TemplateDetail`, `Advance/Payment/Refund`, `AccountingCategoryApprover`, `Payment/Detail/Profile/Request`, `Payroll/Detail`.
- **Notification (5):** `NotificationEvent`, `NotificationScheme`, `NotificationRule`, `NotificationTemplate`, `EmailDeliveryLog`.

## 3. Migrations & Concurrency
- **12 TypeORM Migrations** Cross-RDBMS (bao gồm `1787800000000-AddSemanticStageToWorkflowStatus.ts`), hỗ trợ `PG SAVEPOINT` và `MSSQL T-SQL` normalization.
- **Pessimistic Row Locking** (`getPessimisticLockOption`) trên `BudgetPeriod` & `Transaction` chống race-condition.
