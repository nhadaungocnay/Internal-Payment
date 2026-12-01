# Technical Spec — Security, API, Auto-Setup & Deployment

> **Phiên bản:** `v1.71.0` | **Ngày:** 2026-12-01

## 1. Bảo mật & RBAC
- **Authentication:** JWT (`JWT_SECRET` ≥ 32 ký tự), `JwtAuthGuard`, `GlobalPermissionsGuard` (`ModelAccess`), `EmployeeRequiredGuard`.
- **SQLi Prevention:** `DynamicQueryBuilder` kiểm tra whitelist trường lọc trước khi build query.
- **Auditability:** `AuditLogSubscriber` ghi nhận INSERT/UPDATE/DELETE; `IdempotencyKey` chống submit trùng.

## 2. Auto-Setup (`/vi/setup`) & i18n
- `SystemSeedService.onApplicationBootstrap()` tự động seed idempotent: 6 `Role`, `AppMenu`, `ModelAccess`, `NotificationScheme`, và **2 ngôn ngữ (`en`, `vi`) + 32 `TranslationKey` + 64 `TranslationValue`** (từ `system-translations.data.ts`, không phụ thuộc thư mục frontend).
- `TestDataService.syncWorkflowV2SemanticStages()` tự động đồng bộ `SemanticStage` 5 rổ tiền khi nạp dữ liệu mẫu.

## 3. Triển khai Production
- **Docker Compose:** `docker-compose.yml` (PostgreSQL 15) và `docker-compose.mssql.yml` (SQL Server 2022).
- **Bare-metal:** Node.js 20 LTS + PM2 + Nginx Reverse Proxy + SSL (chi tiết tại `README.md`).
