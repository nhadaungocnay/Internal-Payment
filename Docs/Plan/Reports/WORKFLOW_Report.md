# Báo cáo Phân tích Module: WORKFLOW

## 1. Business Analyst (BA) Perspective
Module `workflow` đảm nhiệm các chức năng liên quan đến quản lý nghiệp vụ workflow. Quá trình phân tích cho thấy module này đóng vai trò quan trọng trong việc chuẩn hóa dữ liệu và cung cấp API xử lý logic.

## 2. Database Architect Perspective (Entities & Schema)
Các bảng (Entities) liên quan được định nghĩa:
- **Workflow.entity.ts**
- **WorkflowHistory.entity.ts**
- **WorkflowScriptRegistry.entity.ts**
- **WorkflowStatus.entity.ts**
- **WorkflowStatusTransition.entity.ts**

## 3. Backend Engineer Perspective (API & Logic)
Các thành phần mã nguồn Backend:
- `sandbox.controller.ts`: Định nghĩa các REST API endpoints.
- `sandbox.module.ts`: Đóng gói dependency injection cho module.
- `sandbox.service.ts`: Chứa business logic và xử lý database.
- `workflow.controller.ts`: Định nghĩa các REST API endpoints.
- `workflow.module.ts`: Đóng gói dependency injection cho module.
- `workflow.service.ts`: Chứa business logic và xử lý database.

## 4. Frontend Engineer Perspective (UI/UX)
Các màn hình giao diện (Pages) liên quan:
- `src/pages/workflow/[id]/builder.tsx`
- `src/pages/workflow/builder.tsx`
- `src/pages/workflow/index.tsx`
- `src/pages/workflow/registry.tsx`
- `src/pages/workflow/status.tsx`

## 5. QA Tester Perspective (Testing & Validation)
- **Trạng thái Test Tự động:** Hiện tại hệ thống chưa cấu hình bộ test (Jest/Mocha) tự động cho module này (`No tests configured`).
- **Kiểm thử thủ công:** Cần QA tiến hành Manual Test các chức năng CRUD cơ bản thông qua giao diện Dynamic UI, đặc biệt là các luồng tạo mới và sửa đổi dữ liệu.
- **Rủi ro tiềm ẩn:** Không có unit tests bảo vệ logic trong `workflow.service.ts`, dẫn đến rủi ro regression bugs khi thay đổi schema.
