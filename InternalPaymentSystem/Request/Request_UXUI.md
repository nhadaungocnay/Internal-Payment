# REQUEST - THIẾT KẾ UX/UI CHI TIẾT

---

## 1. MÀN HÌNH DANH SÁCH (Request List)
### Layout
- DataGrid với Server-side Pagination.
- Thanh Filter: Status (Dropdown JOIN Transaction), Người tạo, Phòng ban, Quỹ ngân sách.
- Nút "Tạo mới" → Mở TransactionTypeSelector (Chọn CAPEX/OPEX/Travel).

### DataGrid Columns
| Mã số | Tiêu đề | Loại | Phòng ban | Tổng tiền | Trạng thái | Ngày tạo |
|---|---|---|---|---|---|---|
| REQ-001 | Mua laptop | CAPEX | IT | 50.000.000 | 🟢 Approved | 01/01/26 |

---

## 2. MÀN HÌNH TẠO/SỬA (Request Form)
### Layout (Split View)
**Phần trên: Thông tin chung**
```
┌──────────────────────────────────────────┐
│ Mã số: REQ-00001     Trạng thái: Draft  │
├──────────────────────────────────────────┤
│ Tiêu đề:    [Mua laptop cho NV mới___]  │
│ Người tạo:  Nguyễn Văn A (Auto-fill)    │
│ Phòng ban:  [Phòng IT ▼]                │
│ Ngân sách:  [Quỹ Thiết bị IT - Q1 ▼]   │
│ Cây duyệt: [Cây duyệt IT ▼]            │
│ Tổng tiền:  50.000.000 (Auto-calc)      │
└──────────────────────────────────────────┘
```

**Phần dưới: DataGrid chi tiết (Excel-like)**
| STT | Sản phẩm | Chi phí | ĐVT | Đơn giá | SL | Thành tiền |
|---|---|---|---|---|---|---|
| 1 | MacBook Pro | Chi phí IT | Cái | 40.000.000 | 1 | 40.000.000 |
| 2 | Túi đựng | Chi phí VP | Cái | 500.000 | 1 | 500.000 |
| | [+ Thêm dòng] | | | | | **Tổng: 40.500.000** |

### Tính năng đặc biệt
- **SmartProductSelect:** Chọn Product → Auto-fill ExpenseID + UnitID.
- **Auto-calc:** Thành tiền = Đơn giá × SL. Tổng tiền = SUM(Thành tiền). Hiển thị realtime.
- **Budget Bar:** Thanh Progress Bar bên dưới hiển thị ngân sách còn lại. Đổi màu khi gõ số tiền.

---

## 3. BUDGET PROGRESS BAR (Realtime)
```
Quỹ Thiết bị IT - Q1/2026
[═══════════════════════════════░░░░░░░░░]
 Đã chi: 300M   Đang giữ: 80M   Còn: 120M
                                    ↑
                         Tờ trình này: 40.5M
                         Sau Submit: 79.5M
```
- Khi user gõ số tiền trong Detail → Bar tự cập nhật realtime.
- Nếu Còn lại < Tổng tờ trình → Bar đỏ + Cảnh báo "Sẽ bị chặn khi Submit".

---

## 4. APPROVAL TIMELINE (Thanh tiến trình duyệt)
- Nằm ở cột phải hoặc Tab "Phê duyệt" trên trang chi tiết.
- Hiển thị dọc giống tracking Shopee.
- Xem phần Workflow_UXUI.md để biết chi tiết.

---

## 5. TRANSITION BUTTONS (Nút chuyển trạng thái)
- Nằm trên cùng của form (Sticky bar).
- Chỉ hiện các nút mà user có quyền bấm (Dựa vào Conditions từ Workflow).
- Ví dụ: User thấy nút [Submit], [Lưu nháp]. Sếp thấy nút [Duyệt], [Từ chối].

---

## 6. RỦI RO UX/UI
1. ⚠️ **DataGrid Detail chậm:** Nếu 100+ dòng → Virtualized rendering (AG Grid).
2. ⚠️ **Budget Bar API quá tải:** Mỗi keystroke gọi API check budget → Debounce 500ms.
3. ⚠️ **Form mất dữ liệu:** User nhập giữa chừng tắt tab → Auto-save draft mỗi 30 giây.
