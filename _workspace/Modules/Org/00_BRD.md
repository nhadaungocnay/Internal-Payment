# Org: Đặc tả Yêu cầu Nghiệp vụ (BRD)

## 1. Tổng quan Nghiệp vụ
Quản trị toàn bộ sơ đồ cơ cấu tổ chức doanh nghiệp, công ty thành viên, phòng ban, chi nhánh và hồ sơ nhân viên phục vụ định tuyến phân quyền và xác định tuyến duyệt tự động.

## 2. Quy tắc Nghiệp vụ
- Quản lý cây phòng ban cha - con (`Department.ParentID`).
- Quản lý hồ sơ nhân viên (`Employee`: Mã NV, Họ tên, Email, Chức vụ, Phòng ban, Quản lý trực tiếp).
