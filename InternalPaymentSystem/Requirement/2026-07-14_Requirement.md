---
## Discussion Session — 15:50 (UI Request Details Table)

### Context
Người dùng phản ánh giao diện nhập liệu phần "Chi tiết Hàng hóa / Dịch vụ" (Request Details) ở cả màn hình Tạo mới và Chi tiết Tờ trình Mua sắm đang bị bóp méo, co cụm lại, khiến việc nhập liệu khó khăn (ví dụ số tiền lớn bị khuất, các cột dính vào nhau). Ở màn hình Chi tiết, giao diện còn bị thiếu dòng "Tổng cộng".
Nguyên nhân kỹ thuật: Form List đang dùng layout Row/Col với tỷ lệ cố định (`span`), khi bị thu hẹp diện tích (như khi màn hình Chi tiết bị chia cột với thẻ Tiến trình), các cột sẽ bị ép nhỏ lại quá mức.

### Requirements Captured
## Functional Requirements
| # | Feature | Description | Priority | Acceptance Criteria |
|---|---------|-------------|----------|---------------------|
| FR-1 | Tối ưu UI Bảng Chi tiết | Sửa lại giao diện lưới nhập liệu chi tiết Hàng hóa/Dịch vụ để không bị co cụm. | P0 | - Các ô nhập liệu phải đủ rộng để nhìn rõ nội dung.<br>- Nếu không đủ không gian, cho phép cuộn ngang (horizontal scroll). |
| FR-2 | Bổ sung dòng Tổng cộng | Thêm dòng "Tổng cộng" vào phần chi tiết của trang Chi tiết Tờ trình (RequestDetailPage). | P0 | - Hiển thị tổng tiền chính xác giống như màn hình Create. |

### Open Items
| # | Question | Status |
|---|----------|--------|
| Q-1 | Chọn phương án thiết kế UI nào cho bảng này? (Cuộn ngang hay Chuyển sang dạng Bảng Table thật sự hay Dạng Card xếp dọc) | ❓ Pending |
---
### Decisions Made
| # | Decision | Rationale | Date |
|---|----------|-----------|------|
| D-1 | Dùng Table hiển thị + Modal/Popup để Thêm/Sửa | Bảng xếp dọc (Card) chiếm quá nhiều diện tích. Dùng dạng Bảng (Table) để xem tổng quan cho gọn, nhưng khi thêm/sửa chi tiết thì mở Popup (Form dọc) để nhập liệu cho rộng rãi, không bị bóp méo. | 2026-07-14 |
