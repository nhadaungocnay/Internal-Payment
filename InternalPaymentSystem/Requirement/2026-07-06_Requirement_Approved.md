# Yêu cầu đã duyệt ngày 2026-07-06

## 1.1. Bổ sung trường cho Approval Tree
- **Mô tả:** Tại màn hình/chức năng Approval Tree (Cây phê duyệt), cần bổ sung thêm 2 trường thông tin:
  1. Kế toán thanh toán
  2. Người mua hàng
- **Mục đích:** Để hỗ trợ tự động điền trước (pre-fill) dữ liệu vào form. Cụ thể: 
  - Điền trước vào phần chọn "Người mua hàng" bên chức năng Request.
  - Điền trước vào phần "Kế toán" bên chức năng Thanh toán (Payment) hoặc Tạm ứng (Advance Payment) khi người dùng chọn một cây phê duyệt cụ thể.

## 1.2. Màn hình Chi tiết Request (Tờ trình)
- **Mô tả:** Ngân sách (Budget) hiện tại không được hiển thị trong phần xem chi tiết của chức năng Request.
- **Yêu cầu:** Cần bổ sung hiển thị thông tin Ngân sách vào màn hình detail của Request.

## 1.3. Menu Setup cho Budget Approval Tree
- **Mô tả:** Chức năng "Budget Approval Tree" (Cây phê duyệt ngân sách) chưa hiển thị trên thanh menu bên trái (navigation menu).
- **Yêu cầu:** Cần bổ sung "Budget Approval Tree" vào menu để người dùng có thể truy cập và thiết lập (setup).

## 1.4. Bổ sung trường cho Request (Tờ trình)
- **Mô tả:** Chức năng tạo mới và xem thông tin Request hiện tại đang thiếu các trường thông tin về người mua hàng và người đề nghị.
- **Yêu cầu:** Bổ sung thêm 2 trường "Người mua hàng" và "Người đề nghị" vào form tạo mới và màn hình xem thông tin chi tiết của Request.
### 7. Yêu cầu hiển thị Quản lý User trên UI
- **Yêu cầu:** Đưa tính năng / bảng quản lý "User" (Tài khoản người dùng) lên menu "System Config / Setting" (trên giao diện Frontend).
- **Mục đích:** Hỗ trợ Admin/Tester dễ dàng gán hoặc ánh xạ (map) User vào thông tin nhân viên (Employee) trực tiếp trên giao diện thay vì phải sửa thủ công trong Database. Điều này sẽ phục vụ tốt cho mục đích test luồng phê duyệt bằng các tài khoản thực tế.
