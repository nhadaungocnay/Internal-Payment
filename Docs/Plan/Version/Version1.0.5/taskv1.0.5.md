# Checklist Công việc Version 1.0.5 (Module 3 Budget)

- [x] Backend (NestJS)
  - [x] Bổ sung `commitFund` & `clearAdvanceFund` & `getBudgetDashboardData` vào `budget.service.ts`
  - [x] Khởi tạo `budget.controller.ts` (API `/budget/dashboard` & `/budget/periods`)
  - [x] Đăng ký `BudgetModule` vào `app.module.ts`
- [x] Frontend (Next.js)
  - [x] Cài đặt thư viện `recharts` (`npm install recharts`)
  - [x] Xây dựng component `BudgetDashboard.tsx`
  - [x] Tạo trang `pages/dashboard/budget.tsx`
- [x] Verification
  - [x] Seed dữ liệu mẫu (Period, Department, Budget) vào SQLite
  - [x] Khởi động server (Backend & Frontend)
  - [x] Cập nhật `task.md` gốc và tạo Walkthrough artifact
