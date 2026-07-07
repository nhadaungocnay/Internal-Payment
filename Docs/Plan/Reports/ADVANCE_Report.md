# Báo cáo Phân tích Module: ADVANCE

## 1. Business Analyst (BA) Perspective
Module `advance` đảm nhiệm các chức năng liên quan đến quản lý nghiệp vụ advance. Quá trình phân tích cho thấy module này đóng vai trò quan trọng trong việc chuẩn hóa dữ liệu và cung cấp API xử lý logic.

## 2. Database Architect Perspective (Entities & Schema)
Các bảng (Entities) liên quan được định nghĩa:
- **Advance.entity.ts**
- **AdvancePayment.entity.ts**

## 3. Backend Engineer Perspective (API & Logic)
Các thành phần mã nguồn Backend:
- `advance.controller.ts`: Định nghĩa các REST API endpoints.
- `advance.module.ts`: Đóng gói dependency injection cho module.
- `advance.service.ts`: Chứa business logic và xử lý database.

## 4. Frontend Engineer Perspective (UI/UX)
Các màn hình giao diện (Pages) liên quan:
- `src/pages/advance/create.tsx`
- `src/pages/advance/index.tsx`

## 5. QA Tester Perspective (Testing & Validation)
- **Trạng thái Test Tự động:** Hiện tại hệ thống chưa cấu hình bộ test (Jest/Mocha) tự động cho module này (`No tests configured`).
- **Kiểm thử thủ công:** Cần QA tiến hành Manual Test các chức năng CRUD cơ bản thông qua giao diện Dynamic UI, đặc biệt là các luồng tạo mới và sửa đổi dữ liệu.
- **Rủi ro tiềm ẩn:** Không có unit tests bảo vệ logic trong `advance.service.ts`, dẫn đến rủi ro regression bugs khi thay đổi schema.
