# Product: Đặc tả Yêu cầu Nghiệp vụ (BRD)

## 1. Tổng quan Nghiệp vụ
Quản lý danh mục hàng hóa, trang thiết bị, vật tư, đơn vị tính và giá định mức phục vụ cho việc lập đề xuất mua sắm (`Request`) và thanh toán (`Payment`).

## 2. Quy tắc Nghiệp vụ
- Phân cấp danh mục 3 tầng: `ProductCategory` -> `ProductSubCategory` -> `Product`.
- Quản lý quy đổi đơn vị tính (`ProductUnit` / `Unit`: Hộp, Thùng, Cái, Gói...).
- Định mức giá tham chiếu giúp cảnh báo giá mua vượt khung quy định của công ty.
