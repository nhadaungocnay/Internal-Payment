### Requirement: Tính năng Chỉnh sửa Tờ trình (Edit Request) theo Workflow PropertiesJSON
- **Mục tiêu**: Bổ sung nút 'Chỉnh sửa' trong trang Chi tiết Tờ trình Mua sắm.
- **Điều kiện hoạt động**: Dựa vào `PropertiesJSON.editable` của Trạng thái (WorkflowStatus) hiện tại.
- **Hành vi**: 
  - Nếu `editable: true` -> Hiện nút Sửa, khi click vào thì mở khoá các trường nhập liệu để người dùng sửa đổi và Lưu lại.
  - Nếu `editable: false` -> Ẩn nút Sửa, form bị disable hoàn toàn (Như hiện tại).
