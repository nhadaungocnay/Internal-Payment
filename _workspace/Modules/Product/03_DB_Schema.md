# Product: Thiết kế Cơ sở Dữ liệu (Database Schema)

## 1. Các Thực thể Database
- **`Product`**: Bảng sản phẩm (`Code`, `Name`, `Description`, `DefaultUnitPrice`, `CategoryID`, `SubCategoryID`, `UnitID`).
- **`ProductCategory`**: Nhóm danh mục chính (Thiết bị IT, Văn phòng phẩm, Dịch vụ...).
- **`ProductSubCategory`**: Nhóm danh mục phụ.
- **`ProductUnit`**: Bảng quy đổi đơn vị tính và hệ số quy đổi.
- **`Unit`**: Danh mục đơn vị tính chuẩn.
