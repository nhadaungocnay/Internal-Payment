# MASTER PLAN: TÍCH HỢP FRONTEND & BACKEND API (17/06/2026)

Dựa trên các báo cáo phân tích giao diện của 9 Module (Budget, Org, Product, Expense, Workflow, Approval, Request, Advance, Payment), dưới đây là kế hoạch chi tiết chia Phase để khắc phục triệt để tình trạng "ấn không được" và gỡ bỏ hoàn toàn dữ liệu ảo (Mock Data).

---

## Phase 1: Kích hoạt DynamicViewEngine (Cấu hình UI Động)
**Vấn đề:** Rất nhiều trang đang bị Fallback về giao diện tĩnh vì Database chưa có cấu hình XML Architecture (`UIView`).
**Mục tiêu:** Khôi phục tính năng tự động vẽ List/Kanban/Form cho các danh mục.
**Module áp dụng:**
- **Org:** `Department`, `Employee`, `Position`
- **Product:** `Category`, `Sub-Category`, `Unit`
- **Expense:** `Category`, `Sub-Category`
- **Budget:** `Period`, `Transfer`
**Thực thi:**
- `[ ]` Viết Seed Script Backend để nạp tự động toàn bộ `UIView` (List/Form) cho các `targetModel` này.
- `[ ]` Test lại trên trình duyệt để đảm bảo dữ liệu từ Database hiển thị lên bảng thay vì `MOCK_DATA`.

---

## Phase 2: Tích hợp API cho Giao diện Nghiệp vụ tĩnh (Static Pages)
**Vấn đề:** Các trang giao diện phức tạp được code cứng (hardcode) nhưng các nút bấm chưa có sự kiện `onClick`.
**Mục tiêu:** Gắn sự kiện, gọi API thực tế qua Axios/Fetch, bỏ `MOCK_DATA`.
**Module áp dụng:**
- **Workflow:** `Status`, `Registry`, `Builder`
- **Approval:** `Inbox`, `Group`, `Tree`
- **Advance/Payment:** Trang List tổng hợp
**Thực thi:**
- `[ ]` Khai báo các Interface/Type thực tế tương ứng với Entity Backend.
- `[ ]` Bổ sung `useEffect` để fetch data từ API Backend (`/api/data/...` hoặc endpoint cụ thể).
- `[ ]` Code logic `onClick` cho các nút Thêm, Xóa, Sửa, Gửi duyệt.

---

## Phase 3: Nối thông Mạch Nghiệp Vụ Cốt Lõi (Core Business Flow)
**Vấn đề:** Các thao tác quan trọng như Tạo Đề nghị, Tạo Tạm ứng chưa gọi API để lưu vào DB.
**Mục tiêu:** Cho phép người dùng chạy một quy trình thực tế từ đầu tới cuối trên UI.
**Module áp dụng:**
- **Request:** `Create`
- **Advance:** `Create`
- **Payment:** `Create`
- **Budget:** Quản lý ngân sách (`change`, `budget-period`)
**Thực thi:**
- `[ ]` Tích hợp Form Submit gọi method `POST` tới API Backend.
- `[ ]` Tích hợp hiển thị thông báo thành công/lỗi (Toast notification).
- `[ ]` Xử lý chuyển trang (Redirect) sau khi tạo thành công phiếu mới.

---

## Phase 4: Tổng Kiểm Tra (QA) & Dọn Dẹp
**Mục tiêu:** Hệ thống sạch sẽ, chạy mượt mà không có nút bấm nào bị liệt.
**Thực thi:**
- `[ ]` Chạy toàn bộ các Test Case (bấm tất cả các nút trên 9 Module).
- `[ ]` Xóa toàn bộ file hoặc đoạn code chứa `MOCK_DATA` không còn sử dụng.
- `[ ]` Tối ưu hóa API Call (chống gọi API dư thừa).

---

> **Lưu ý của BA:** Kế hoạch này được lập ra để Engineer bám sát thực hiện. Vui lòng **Confirm (Duyệt)** để tiến hành triển khai Phase 1!
