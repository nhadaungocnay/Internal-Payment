# Approval: Thiết kế Cơ sở Dữ liệu (Database Schema)

## 1. Các Thực thể Database
- **`ApprovalTree`**: Cây thẩm quyền phê duyệt gắn theo từng loại giao dịch và phòng ban.
- **`ApprovalDetail`**: Các cấp duyệt cụ thể kèm hạn mức tối đa (`MaxAmount`) và chức danh duyệt.
- **`ApprovalPosition`**: Danh mục chức danh quản lý trong cây duyệt.
- **`ApprovalDelegation`**: Phiếu ủy quyền phê duyệt giữa 2 nhân viên (`DelegatorID`, `DelegateeID`, `FromDate`, `ToDate`).
