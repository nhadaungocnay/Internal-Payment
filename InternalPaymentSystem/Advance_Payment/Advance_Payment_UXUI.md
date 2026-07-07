# ADVANCE & PAYMENT - THIẾT KẾ UX/UI CHI TIẾT

---

## 1. MÀN HÌNH TẠM ỨNG (Advance)

### 1.1. Danh sách (Advance List)
- DataGrid: Mã số, Người ứng, Số tiền ứng, Đã hoàn, Còn nợ, Trạng thái, Ngày tạo.
- Filter đặc biệt: "Chỉ hiện phiếu còn nợ" (Toggle).
- Cột "Còn nợ" highlight đỏ nếu > 0.

### 1.2. Form tạo Advance
```
┌──────────────────────────────────────────┐
│ TẠO PHIẾU TẠM ỨNG                       │
├──────────────────────────────────────────┤
│ Tiêu đề:   [Ứng tiền đi công tác HN__]  │
│ Người ứng:  Nguyễn Văn A (Auto)         │
│ Phòng ban:  Phòng Marketing             │
│ Ngân sách:  [Quỹ Công tác phí ▼]        │
│ Số tiền:    [___10.000.000__]            │
│ Lý do:      [___Hội nghị KH tại HN____] │
├──────────────────────────────────────────┤
│ ⚠️ CẢNH BÁO CÔNG NỢ                     │
│ Bạn còn 2 phiếu tạm ứng chưa hoàn      │
│ Tổng nợ: 15.000.000 (45 ngày)           │
├──────────────────────────────────────────┤
│              [Hủy]  [Lưu nháp] [Submit]  │
└──────────────────────────────────────────┘
```
- **DebtWarningBanner:** Nếu NV còn nợ → Hiện cảnh báo vàng. Nếu quá 90 ngày → Chặn Submit (Đỏ).

---

## 2. MÀN HÌNH THANH TOÁN THẲNG (Direct Payment)

### 2.1. Form
```
┌──────────────────────────────────────────┐
│ TẠO PHIẾU THANH TOÁN                     │
├──────────────────────────────────────────┤
│ Tờ trình gốc: [AsyncSelect ▼]           │
│   → REQ-001: Mua laptop cho NV mới      │
│   → Tổng tiền: 50M | Đã TT: 30M        │
│   → Còn lại: 20.000.000                  │
├──────────────────────────────────────────┤
│ CHI TIẾT HÓA ĐƠN                        │
│ ┌──────┬────────┬──────────┬───────────┐ │
│ │ Sản  │ Số     │ NV đề   │ KT chốt   │ │
│ │ phẩm │ lượng  │ nghị    │           │ │
│ ├──────┼────────┼──────────┼───────────┤ │
│ │ Laptop│ 1     │ 18.000   │ [______] │ │
│ │ Chuột │ 2     │ 500      │ [______] │ │
│ └──────┴────────┴──────────┴───────────┘ │
│ Tổng NV:    18.500.000                   │
│ Tổng KT:    ??? (Chờ KT chốt)           │
├──────────────────────────────────────────┤
│              [Hủy]  [Submit]             │
└──────────────────────────────────────────┘
```

---

## 3. MÀN HÌNH HOÀN ỨNG (Advance Clearance) ⭐ PHỨC TẠP NHẤT

### 3.1. Layout (Split View)
```
┌────────── THÔNG TIN TẠM ỨNG ──────────┐  ┌──────────── HÓA ĐƠN THỰC TẾ ──────────┐
│ Mã: ADV-001                             │  │ CHI TIẾT CHỨNG TỪ                       │
│ Người ứng: Nguyễn Văn A                 │  │ ┌──────┬────────┬──────────┬───────────┐ │
│ Số tiền ứng: 10.000.000                 │  │ │ Khoản│ NV đề  │ KT chốt  │ Lý do    │ │
│ Lý do: Đi công tác Hà Nội              │  │ ├──────┼────────┼──────────┼───────────┤ │
│ Ngày ứng: 01/01/2026                    │  │ │ Vé   │ 3.000  │ 3.000    │          │ │
│ Tình trạng: Chờ hoàn ứng               │  │ │ Khách│ 5.000  │ 5.000    │          │ │
│                                          │  │ │ Ăn   │ 3.000  │ 2.000    │ Bỏ bia  │ │
│                                          │  │ │ Taxi │ 1.000  │ 1.000    │          │ │
│                                          │  │ └──────┴────────┴──────────┴───────────┘ │
│                                          │  │ Tổng NV:  12.000.000                     │
│                                          │  │ Tổng KT:  11.000.000                     │
└──────────────────────────────────────────┘  └──────────────────────────────────────────┘
                    ┌───────────────────────────────────────────┐
                    │ 💰 TÓM TẮT CẤN TRỪ                      │
                    │ Đã ứng:     10.000.000                    │
                    │ KT chốt:    11.000.000                    │
                    │ Chênh lệch: +1.000.000                    │
                    │ → 🔴 CÔNG TY PHẢI CHI THÊM: 1.000.000    │
                    └───────────────────────────────────────────┘
```

### 3.2. Widget Tóm tắt Cấn trừ
- **Ứng > Chi:** Nền xanh, text: "NV phải nộp lại: X triệu".
- **Ứng < Chi:** Nền đỏ, text: "Công ty phải chi thêm: X triệu".
- **Ứng = Chi:** Nền xám, text: "Khớp hoàn toàn".

---

## 4. MÀN HÌNH KẾ TOÁN (Accountant Workspace)
### Layout (Kanban Board)
```
┌─ Chờ chia bài ─┐  ┌── Đang xử lý ──┐  ┌── Đã hoàn tất ──┐
│ PAY-010         │  │ PAY-008          │  │ PAY-005          │
│ Thanh toán IT   │  │ Hoàn ứng MKT    │  │ Thanh toán VP    │
│ 50.000.000      │  │ 12.000.000       │  │ 3.000.000        │
│ [Nhận việc]     │  │ [Chốt số]        │  │ ✅ Done          │
├─────────────────┤  ├──────────────────┤  ├──────────────────┤
│ PAY-011         │  │                  │  │ PAY-004          │
│ Thanh toán HR   │  │                  │  │ Hoàn ứng Sales   │
│ 8.000.000       │  │                  │  │ 5.000.000        │
│ [Nhận việc]     │  │                  │  │ ✅ Done          │
└─────────────────┘  └──────────────────┘  └──────────────────┘
```
- Kế toán trưởng nhìn cột "Chờ chia bài" → Click "Nhận việc" hoặc kéo thả sang cột "Đang xử lý".

---

## 5. RỦI RO UX/UI
1. ⚠️ **Clearance Split View quá chật trên Mobile:** Chuyển sang Tab view thay vì Split khi < 768px.
2. ⚠️ **Widget Cấn trừ tính sai:** Widget PHẢI lấy số từ Backend (API), KHÔNG tự tính ở Frontend.
3. ⚠️ **Kanban drag lỗi:** Kéo Card giữa chừng mất mạng → Optimistic UI + Retry mechanism.
