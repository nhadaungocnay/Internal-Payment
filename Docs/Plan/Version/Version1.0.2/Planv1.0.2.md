# Phân tích Chi tiết Module 1: Registry & Sandbox Engine (Version 1.0.2)

## 1. Mục tiêu
Xây dựng một "Từ điển" lưu trữ các đoạn Script quy tắc (Conditions & Validators) cho quy trình phê duyệt. Từ điển này cho phép Admin viết code JavaScript động trên giao diện (sử dụng Monaco Editor) và lưu xuống Database. Hệ thống Sandbox ở Backend có nhiệm vụ nhận đoạn code này và thực thi một cách an toàn.

## 2. Thiết kế Database (TypeORM)
- **`SysConditionDictionary`**: Bảng lưu trữ Điều kiện (Conditions).
  - `code` (varchar, PK): Mã điều kiện (VD: `LIMIT_50M`).
  - `name` (nvarchar): Tên điều kiện (VD: `Ngân sách <= 50 triệu`).
  - `evaluationScript` (nvarchar): Code JS đánh giá (VD: `result = context.amount <= 50000000;`).
- **`SysValidatorDictionary`**: Bảng lưu trữ Trình xác thực (Validators). Tương tự Condition.

## 3. Thiết kế Backend (NestJS)
- **Entities**: Tạo file `Registry.entity.ts` chứa 2 entity trên.
- **Registry Module**: Tạo `RegistryController` và `RegistryService` cung cấp các API CRUD (GET, POST, PUT, DELETE) cho 2 bảng.
- **Sandbox Controller**: Tạo `SandboxController` với API `POST /sandbox/evaluate`. Nhận vào `script` và `context` JSON, gọi đến `SandboxService.evaluate()` và trả về kết quả (true/false) để Frontend test trực tiếp.

## 4. Thiết kế Frontend (Next.js)
- **Màn hình `/admin/registry`**:
  - Giao diện 2 cột: Cột trái liệt kê danh sách các Conditions/Validators lấy từ API Backend.
  - Cột phải là Form chi tiết.
  - Tích hợp `@monaco-editor/react` để gõ code `evaluationScript`.
  - Có nút "Test Script", cho phép Admin tự định nghĩa một chuỗi `context` JSON giả lập, bấm Test sẽ gọi lên `POST /sandbox/evaluate` và hiện kết quả ngay trên màn hình.
