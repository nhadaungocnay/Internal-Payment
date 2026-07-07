# Lập Kế Hoạch Phase 12.0.0: Static View Fallback & System Fields

## Tóm tắt Hiện trạng
Hiện tại, ngoài phân hệ lõi (Core/Admin) đã được chạy 100% bằng cơ chế `DynamicViewEngine`, các phân hệ nghiệp vụ khác (như Budget, Product, Expense...) vẫn đang sử dụng cấu trúc giao diện "code cứng" (Static Views). Nếu chuyển đổi trực tiếp toàn bộ sang Dynamic View, có rủi ro sẽ làm gián đoạn trải nghiệm người dùng hiện tại nếu chưa kịp cấu hình XML đầy đủ. 
Ngoài ra, để tiến tới mô hình Metadata-driven hoàn chỉnh, chúng ta cần khả năng quản lý cấu trúc từng trường dữ liệu (Fields) của các đối tượng (Models).

## User Review Required
> [!IMPORTANT]
> Sếp vui lòng xem qua chiến lược dưới đây và chốt phương án trước khi tôi tiến hành code.

## Proposed Changes

### 1. Cơ chế Static View Fallback (Chuyển đổi an toàn)
- Thay vì xóa bỏ ngay lập tức các giao diện tĩnh hiện tại ở `/pages/budget`, `/pages/product`..., tôi sẽ bọc chúng lại bên trong `DynamicViewEngine`.
- Cung cấp một `props` mới cho Engine là `fallbackComponent`. 
- **Cách hoạt động:** Khi người dùng truy cập trang, hệ thống sẽ ưu tiên tìm cấu hình XML từ database. 
  - Nếu có cấu hình XML -> Render View Động.
  - Nếu KHÔNG có cấu hình XML -> Render ngay lập tức cái View Tĩnh (fallbackComponent) gốc của Sếp, đảm bảo giữ nguyên 100% giao diện và tính năng ban đầu, không bị gãy vỡ. Mọi chức năng cũ vẫn hoạt động trơn tru.

### 2. Quản trị System Fields (Trường Dữ liệu Hệ thống)
- Bổ sung thực thể **`SystemField`** (tương đương `ir.model.fields` của Odoo) vào Database để định nghĩa cấu trúc từng cột của một Model.
- **Các trường cần thiết:**
  - `modelId` (ManyToOne -> SystemModel)
  - `fieldName` (Tên cột trong database, VD: `totalAmount`)
  - `fieldLabel` (Tên hiển thị, VD: `Tổng tiền`)
  - `fieldType` (Loại dữ liệu: String, Integer, Float, Boolean, ManyToOne, OneToMany...)
  - `relationModelId` (Dùng khi fieldType là ManyToOne/OneToMany để trỏ sang bảng khác)
  - `isRequired`, `isReadonly`, `defaultValue`...
- Sau khi có bảng này, FormBuilder và TreeList có thể dùng dữ liệu này để hiển thị các form động kể cả khi cấu hình XML bị thiếu, hoặc dùng để build ra cấu trúc XML tự động.

## Verification Plan

### Kế hoạch Kiểm thử
- Tôi sẽ thử nghiệm cơ chế bọc Fallback tại trang danh sách **Budget** (hoặc một trang nghiệp vụ nào đó). Nếu xóa cấu trúc XML, trang Budget gốc sẽ hiện ra nguyên vẹn.
- Bổ sung cấu hình `SystemField` vào giao diện System Admin để Sếp có thể thao tác quản lý trực tiếp.
