# Org: Thiết kế Cơ sở Dữ liệu (Database Schema)

## 1. Các Thực thể Database
- **`Department`**: Bảng phòng ban (`Code`, `Name`, `ParentID`, `ManagerID`, `CompanyID`).
- **`Employee`**: Bảng nhân viên (`EmployeeCode`, `FullName`, `Email`, `DepartmentID`, `DirectManagerID`, `Position`).
