# BUDGET - THIẾT KẾ UX/UI CHI TIẾT

---

## 1. MÀN HÌNH PHÂN BỔ NGÂN SÁCH (Budget Allocation)
### Layout
- **Kiểu:** DataGrid / Table danh sách.
- Hàng: Các bản ghi phân bổ (Giao giữa Kỳ và Quỹ).
- Cột: Tên Quỹ, Tên Kỳ, Bắt đầu, Kết thúc, Tiền cấp phát, Điều chỉnh, Giữ chỗ, Đã chi, Khả dụng.

### Tính năng
- Tìm kiếm, Lọc theo Kỳ và Quỹ.
- Nút "Import từ Excel": Upload file .xlsx để tạo hàng loạt.
- Xóa hàng loạt bằng Checkbox.

---

## 2. MÀN HÌNH CHI TIẾT KỲ NGÂN SÁCH (BudgetPeriod Detail)
### Layout (Split View)
**Phần trên: Summary Dashboard**
```
┌─────────────────────────────────────────────┐
│  QUỸ THIẾT BỊ IT - QUÝ 1/2026              │
├─────────────┬──────────┬───────────┬────────┤
│ Được cấp    │ Giữ chỗ  │ Đã chi    │ Còn   │
│ 500.000.000 │ 80.000   │ 300.000   │ 120M  │
│ ████████████│ ████     │ ████████  │ ████  │
│ (100%)      │ (16%)    │ (60%)     │ (24%) │
└─────────────┴──────────┴───────────┴────────┘
   [═══════════════════════════════░░░░░░░░░░]
   Xanh(Đã chi)  Vàng(Hold)  Xám(Còn lại)
```

**Phần dưới: Sổ phụ giao dịch (DataGrid)**
| STT | Ngày | Mã số | Loại | Số tiền | Trạng thái | Người tạo |
|---|---|---|---|---|---|---|
| 1 | 01/01 | REQ-001 | Tờ trình | -80.000.000 | 🟡 HOLD | Nguyễn A |
| 2 | 05/01 | PAY-001 | Thanh toán | -50.000.000 | 🟢 COMMITTED | Trần B |
| 3 | 10/01 | REQ-002 | Tờ trình | +30.000.000 | 🔴 CANCELLED | Lê C |

---

## 3. MÀN HÌNH ĐIỀU CHUYỂN (Budget Transfer)
### Layout (DataGrid Danh Sách)
- **Kiểu:** DataGrid / Table danh sách.
- Thể hiện danh sách các yêu cầu điều chuyển ngân sách (Budget Transfer).
- Có thanh công cụ (Toolbar) chuẩn: Tìm kiếm, Lọc, Export/Import, Xóa hàng loạt và Tạo mới.

### Màn hình Tạo / Chi tiết yêu cầu điều chuyển
- Form thông tin chung (Header): Lý do điều chuyển, Trạng thái duyệt, **Quỹ nguồn**, **Quỹ đích**, Tổng tiền chuyển (Readonly - Auto Sum), Tổng tiền nhận (Readonly - Auto Sum).
- **Bảng Detail (Grid nhập liệu):** Thể hiện chi tiết chuyển đổi chi phí: Chọn **Chi phí nguồn** ➜ Chọn **Chi phí đích** và nhập **Số tiền điều chuyển**.
- Validation realtime: Chặn Submit nếu tổng số tiền điều chuyển vượt quá "Còn lại nguồn" của Quỹ nguồn.

---

## 3.5. MÀN HÌNH ĐIỀU CHỈNH (Budget Change)
### Layout (DataGrid Danh Sách)
- **Kiểu:** DataGrid / Table danh sách.
- Thể hiện danh sách các yêu cầu điều chỉnh ngân sách (Budget Change).
- Có thanh công cụ (Toolbar) chuẩn: Tìm kiếm, Lọc, Export/Import, Xóa hàng loạt và Tạo mới.

### Màn hình Tạo / Chi tiết yêu cầu điều chỉnh
- Form thông tin chung (Header): Lý do điều chỉnh, Trạng thái duyệt, **Quỹ bị điều chỉnh**, Tổng tiền điều chỉnh (Readonly - Auto Sum).
- **Bảng Detail (Grid nhập liệu):** Nhập các chi phí cần điều chỉnh: Chọn **Chi phí (Expense)**, chọn **Phép tính (+/-)** và nhập **Số tiền điều chỉnh**.

---

## 4. MÀN HÌNH BÁO CÁO (Budget Reports)
### Dashboard Cards (Top)
- Card 1: Tổng ngân sách đã cấp (Năm nay).
- Card 2: Tổng đã chi (Tỷ lệ %).
- Card 3: Tổng đang Hold.
- Card 4: Số phiếu vượt ngân sách.

### Charts (Bottom)
- **Bar Chart:** Ngân sách vs Thực chi theo Quỹ.
- **Pie Chart:** Phân bổ chi phí theo ExpenseCategory (Lấy từ ExpenseTransaction).
- **Line Chart:** Xu hướng chi tiêu theo tháng.

---

## 5. RỦI RO UX/UI
1. ⚠️ **Budget Matrix quá rộng:** Nhiều kỳ + nhiều quỹ → Horizontal scroll. Khắc phục: Sticky column đầu tiên (Tên quỹ).
7. ⚠️ **Số âm hiển thị sai:** Available < 0 khi vượt ngân sách → Hiển thị số đỏ + icon cảnh báo.
8. ⚠️ **Biểu đồ chậm:** ExpenseTransaction nhiều dòng → Backend phải aggregate sẵn, Frontend không tính toán.
9. **Bulk Delete (Xóa hàng loạt):** Tất cả danh mục Master Data của Budget (Periods, Budgets, Budget Owners) phải có tính năng Xóa hàng loạt: Checkbox chọn nhiều dòng + Nút "Xóa đã chọn" màu Đỏ (kèm Popconfirm).
