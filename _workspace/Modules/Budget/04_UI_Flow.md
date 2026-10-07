# Budget: Thiết kế Giao diện & Trải nghiệm Người dùng (UI/UX Flow & Views)

## 1. Bản đồ Cấu trúc Giao diện (Frontend View Map)
```
frontend/src/app/[locale]/(modules)/budget/
├── list/             # Màn hình Danh sách Ngân sách Chính (Tổng quan, Tiến độ chi tiêu)
├── allocation/       # Màn hình Phân bổ Ngân sách theo Phòng ban / Dự án
├── transfers/        # Màn hình Quản lý Phiếu Điều chuyển Ngân sách (Budget Transfers)
├── changes/          # Màn hình Quản lý Phiếu Điều chỉnh Hạn mức (Budget Changes)
├── transactions/     # Sổ cái Lịch sử Biến động Giao dịch Ngân sách (Ledger View)
├── reports/          # Màn hình Dashboard Báo cáo Biểu đồ Phân tích Chi tiêu
├── owners/           # Quản trị Chủ sở hữu Ngân sách (Budget Owners)
├── approval-tree/    # Cấu hình Cây Thẩm quyền Phê duyệt Ngân sách
└── period/           # Quản lý Kỳ / Niên độ Kế toán (Periods)
```

---

## 2. Bố cục Giao diện Trọng điểm (Key Wireframes)

### 2.1 Màn hình Danh sách Ngân sách (`/budget/list`)
```
+-----------------------------------------------------------------------------------------------+
| Header: Quản lý Ngân sách                [ + Tạo Ngân Sách ]  [ Điều Chuyển ]  [ Điều Chỉnh ] |
+-----------------------------------------------------------------------------------------------+
| Filter: [ Kỳ: Năm 2026 v ] [ Phòng ban: Tất cả v ] [ Trạng thái: ACTIVE v ] [ Tìm kiếm... ]   |
+-----------------------------------------------------------------------------------------------+
| Mã NS       | Hạng mục        | Tổng cấp      | Khả dụng      | Đang giữ    | Đã chi      | Tỷ lệ |
| BDG-IT-01   | Chi phí Cloud   | 500,000,000 đ | 320,000,000 đ | 30,000,000 đ| 150,000,000 | [60%] |
| BDG-MKT-02  | Sự kiện Q2      | 200,000,000 đ |  45,000,000 đ | 15,000,000 đ| 140,000,000 | [77%] |
+-----------------------------------------------------------------------------------------------+
| Thanh tiến độ trực quan: [ ======= Đã chi (30%) ======= ][ == Tạm giữ (6%) == ][ Còn lại == ]|
+-----------------------------------------------------------------------------------------------+
```

### 2.2 Modal Điều chuyển Ngân sách (`/budget/transfers`)
- Chọn **Ngân sách Nguồn** $\rightarrow$ Hệ thống tự động hiển thị số dư khả dụng hiện tại.
- Chọn **Ngân sách Đích** $\rightarrow$ Nhập số tiền $\rightarrow$ Hệ thống validate tức thời ($Amount \le AvailableAmount$).
- Nhập lý do điều chuyển và đính kèm biên bản phê duyệt.

---

## 3. Quản lý State Frontend & Trải nghiệm Người dùng
- **Real-time Balance Indicator:** Thanh đo tỷ lệ chi tiêu đổi màu tự động:
  - Xanh lá: Sử dụng $< 70\%$
  - Vàng: Sử dụng $70\% - 90\%$
  - Đỏ cảnh báo: Sử dụng $> 90\%$ hoặc chạm hạn mức.
- **Zustand & React Query Cache Invalidation:** Khi một giao dịch thanh toán hoặc điều chuyển được duyệt, React Query tự động invalidate cache `budget-list` và `budget-summary` để giao diện cập nhật số dư mới nhất tức thì.
