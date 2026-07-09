## Approved Items — 2026-07-09 11:54

| # | Requirement | Priority | Approved By |
|---|-------------|----------|-------------|
| FR-WF-EDIT | Bổ sung nút Chỉnh sửa trên trang Chi tiết Tờ trình dựa vào PropertiesJSON.editable | P0 | User |

### Acceptance Criteria
- Đọc `PropertiesJSON.editable` từ trạng thái hiện tại (WorkflowStatus).
- Nếu `editable === true`, hiện nút [Sửa] để kích hoạt form, cho phép lưu thay đổi.
- Nếu `editable === false` (hoặc null), giữ nguyên trạng thái disable hiện tại.

