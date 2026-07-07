# UI/UX Design Plan - Phase 8: Stitch Component Generation

## 1. Mục tiêu (Goal)
- Xóa bỏ (hoặc bỏ qua) các thiết kế cũ trên nền tảng Stitch.
- Phân tích và tạo mới các UI Component/Screen dựa trên tài liệu `[Module]_UXUI.md`.

## 2. Các Màn Hình Cần Thiết Kế (Từ 7 file UXUI)
Dựa theo tài liệu, chúng ta sẽ thiết kế các màn hình sau:

### Core System
- Màn hình Đăng nhập (Login Page)
- Màn hình Quản trị Cấu hình (System Config)
- Màn hình Quản lý App Menu

### Master Data
- Màn hình Quản lý Phòng ban (Department)
- Màn hình Quản lý Nhân viên (Employee)
- Màn hình Cây chi phí (Expense Tree) & Cây sản phẩm (Product Tree)
- Màn hình Cây phê duyệt (Approval Tree Builder)
- Màn hình Ủy quyền (Delegation)

### Workflow
- Màn hình Thiết kế Workflow (Workflow Designer)
- Màn hình Query Builder (Cấu hình Conditions)
- Màn hình Script Editor (Code Registry)
- Màn hình Inbox (Việc cần duyệt) & Timeline

### Budget
- Màn hình Phân bổ Ngân sách (Budget Matrix)
- Màn hình Chi tiết Kỳ ngân sách (BudgetPeriod Detail)
- Màn hình Điều chuyển (Budget Transfer)
- Màn hình Báo cáo (Budget Reports)

### Request & Transaction
- Màn hình Danh sách (Request List)
- Màn hình Tạo/Sửa (Request Form)

### Advance Payment
- Màn hình Tạm ứng (Advance)
- Màn hình Thanh toán thẳng (Direct Payment)
- Màn hình Hoàn ứng (Advance Clearance)
- Màn hình Kế toán (Accountant Workspace)

## 3. Quy Trình Thực Hiện (Execution Plan)
- **Bước 1:** Lên danh sách các prompt để tạo màn hình trên Stitch.
- **Bước 2:** Gọi tool `generate_screen_from_text` trên `StitchMCP` lần lượt cho từng màn hình quan trọng.
- **Bước 3:** Báo cáo tiến độ và trích xuất HTML/JSX đưa về thư mục `_workspace/ui_ux_design.md` để lưu log.

## 4. Open Questions & User Review Required
> [!WARNING]
> **User Action Required:** Hệ thống MCP Stitch hiện tại không hỗ trợ API "Delete All Screens". User vui lòng vào trực tiếp project Stitch (ID: 13271728650101473113) để xóa các màn hình cũ nếu muốn dọn dẹp, hoặc Agent sẽ mặc định **tạo thêm các màn hình mới** song song với các màn hình cũ.
