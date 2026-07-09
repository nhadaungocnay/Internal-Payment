## Approved Items — 2026-07-09 11:54

| # | Requirement | Priority | Approved By |
|---|-------------|----------|-------------|
| FR-WF-EDIT | Bổ sung nút Chỉnh sửa trên trang Chi tiết Tờ trình dựa vào PropertiesJSON.editable | P0 | User |

### Acceptance Criteria
- Đọc `PropertiesJSON.editable` từ trạng thái hiện tại (WorkflowStatus).
- Nếu `editable === true`, hiện nút [Sửa] để kích hoạt form, cho phép lưu thay đổi.
- Nếu `editable === false` (hoặc null), giữ nguyên trạng thái disable hiện tại.

## Approved Items — 2026-07-09 15:08

| # | Requirement | Priority | Approved By |
|---|-------------|----------|-------------|
| FR-1 | Ghi nhận lịch sử (WorkflowHistory) khi người dùng chỉnh sửa Tờ trình | P0 | User |
| FR-2 | Xây dựng tính năng "Lịch sử điều chỉnh" (Jira-like Audit Log) chi tiết cho Transaction sử dụng Mô hình JSONB (`TransactionAuditLog` table). Thiết kế Multi-DB (đảm bảo tương thích tối đa với SQL Server). | P0 | User |
| FR-3 | Giao diện hiển thị lịch sử điều chỉnh dưới dạng **Popup Drawer** trong trang Chi tiết Tờ trình. | P1 | User |

### Acceptance Criteria
- [FR-1] Khi bấm Lưu lại tờ trình, một bản ghi WorkflowHistory được sinh ra với nội dung "Cập nhật tờ trình" và hiện trên dòng thời gian Tiến trình phê duyệt.
- [FR-2] Bảng `TransactionAuditLog` chỉ sinh ra đúng 1 dòng log cho mỗi lần nhấn Lưu. Cấu trúc JSON chuẩn chỉ, tương thích SQL Server (NVARCHAR MAX) và PostgreSQL (JSONB). Đánh Index `TransactionID`.
- [FR-3] Trên trang `request/[id]/page.tsx`, có nút mở Popup Drawer để xem lịch sử ai đã đổi trường dữ liệu nào, từ giá trị cũ sang giá trị mới.

