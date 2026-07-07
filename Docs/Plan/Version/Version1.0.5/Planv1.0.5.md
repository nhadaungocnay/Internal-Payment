# Kế hoạch Thực thi Module 3: Budget Management (Version 1.0.5)

Mục tiêu của Module 3 là hoàn thiện Core Engine kiểm soát Ngân sách (Budget Engine) và cung cấp giao diện Dashboard thống kê trực quan cho Cấp quản lý/Kế toán trưởng. Tính năng cực kỳ quan trọng ở đây là Zero Over-budgeting (Chống vượt ngân sách) qua cơ chế "Giữ chỗ" (Reservation).

## User Review Required
> [!IMPORTANT]
> **Quyết định thư viện biểu đồ**
> Để vẽ biểu đồ cột (Bar Chart) thể hiện ngân sách trên Dashboard, tôi đề xuất sử dụng thư viện **`recharts`** (rất nhẹ, hiện đại, và được tối ưu cho React) thay vì `chart.js`. Bạn có đồng ý cài đặt thêm thư viện này cho Frontend không?

## Proposed Changes

---

### Backend (NestJS)

Chúng ta sẽ mở rộng `BudgetService` và xây dựng `BudgetController` để cung cấp dữ liệu cho Dashboard.

#### [MODIFY] [budget.service.ts](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/backend/src/budget/budget.service.ts)
- Bổ sung hàm `commitFund(transactionId)`: Chuyển đổi trạng thái giao dịch từ `PENDING` sang `COMMITTED`, đồng thời giảm `reservedAmount` và tăng `usedAmount` trong bảng `Budget` tương ứng.
- Bổ sung hàm `clearAdvanceFund()`: Cập nhật logic xử lý đối trừ hoàn ứng (Sinh giao dịch bù/trừ dựa trên độ chênh lệch giữa số thực chi và số đã tạm ứng).
- Bổ sung hàm `getBudgetDashboardData(periodId)`: Trả về danh sách ngân sách của các phòng ban trong một kỳ (Period) để Frontend vẽ biểu đồ (bao gồm Total, Reserved, Used).

#### [NEW] [budget.controller.ts](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/backend/src/budget/budget.controller.ts)
- API `GET /budget/dashboard`: Gọi `getBudgetDashboardData()`.
- API `GET /budget/periods`: Lấy danh sách các kỳ ngân sách (Quý 1, Quý 2...).

#### [NEW] [budget.module.ts](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/backend/src/budget/budget.module.ts)
- Khởi tạo module, import các Entity liên quan (`Budget`, `BudgetTransaction`, `Period`, `Department`).

#### [MODIFY] [app.module.ts](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/backend/src/app.module.ts)
- Đảm bảo `BudgetModule` đã được đăng ký và import vào luồng chạy chính.

---

### Frontend (Next.js)

Thiết kế màn hình Dashboard cho Kế toán, tuân thủ nguyên tắc Premium Dark Mode mà chúng ta đã thống nhất.

#### [NEW] [frontend/src/pages/dashboard/budget.tsx](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/frontend/src/pages/dashboard/budget.tsx)
- Tạo Page hiển thị Biểu đồ Budget.
- Gọi API `GET /budget/dashboard`.

#### [NEW] [frontend/src/components/BudgetDashboard.tsx](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/frontend/src/components/BudgetDashboard.tsx)
- Dùng thư viện `recharts` để vẽ **Bar Chart** dạng Stacked hoặc Side-by-Side.
- Trục X: Tên các Phòng ban (Marketing, IT, HR...).
- Trục Y: Số tiền (VNĐ).
- Legend: Ngân sách Tổng (Total), Đang Giữ chỗ (Reserved), Đã Sử dụng (Used).
- Bảng chi tiết (Data Table) bên dưới biểu đồ.

---

## Verification Plan

### Automated Tests
- Khởi động lại `backend` và `frontend`. 
- Cài đặt thư viện `npm install recharts` tại frontend.

### Manual Verification
1. Dùng Data Seeder (hoặc chèn SQL thủ công) tạo ra 1 `Period`, vài `Department`, và vài `Budget` mẫu có sẵn `totalAmount`, `reservedAmount`, `usedAmount`.
2. Truy cập `http://localhost:3001/dashboard/budget`.
3. Kiểm tra xem biểu đồ có render đúng thiết kế Premium Dark Mode và số liệu có khớp với Database hay không.
