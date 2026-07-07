# WORKFLOW - THIẾT KẾ UX/UI CHI TIẾT

---

## 1. MÀN HÌNH THIẾT KẾ WORKFLOW (Workflow Designer)
### Layout
- **Kiểu:** Canvas kéo thả (Flowchart Editor).
- Bên trái: Palette chứa các Status có thể kéo vào Canvas.
- Giữa: Canvas vẽ State Machine (Node = Status, Edge = Transition).
- Bên phải: Panel Properties (Hiện khi click vào Node/Edge).

### Tính năng
- **Kéo Node:** Kéo Status từ Palette thả vào Canvas.
- **Nối Edge:** Click và kéo từ Node A → Node B tạo Transition.
- **Click Node:** Panel phải hiện PropertiesJSON dạng Checkbox (Lấy từ PropertyDictionary).
- **Click Edge:** Panel phải hiện:
  - Tên nút bấm (TransitionName)
  - ScreenCode (Dropdown)
  - Conditions (Query Builder - kéo thả AND/OR)
  - Validators (Chọn từ ScriptRegistry)
  - Post-Functions (Chọn từ ScriptRegistry + Sắp xếp Order)

---

## 2. MÀN HÌNH QUERY BUILDER (Cấu hình Conditions)
### Layout
```
┌─────────────────────────────────────────────┐
│ ĐIỀU KIỆN CHUYỂN TRẠNG THÁI                │
├─────────────────────────────────────────────┤
│ ┌ AND ──────────────────────────────────┐   │
│ │ ☑ BUDGET_AVAILABLE                    │   │
│ │ ┌ OR ────────────────────────────┐    │   │
│ │ │ ☑ IS_DEPARTMENT_HEAD           │    │   │
│ │ │ ☑ IS_DIRECTOR                  │    │   │
│ │ │         [+ Thêm Rule] [AND/OR] │    │   │
│ │ └────────────────────────────────┘    │   │
│ │         [+ Thêm Rule] [+ Thêm Nhóm]  │   │
│ └───────────────────────────────────────┘   │
├─────────────────────────────────────────────┤
│                    [Hủy]  [Lưu]             │
└─────────────────────────────────────────────┘
```

---

## 3. MÀN HÌNH SCRIPT EDITOR (Code Registry)
### Layout
- **Bên trái:** Danh sách Scripts (Filter theo Type: Condition/Validator/Post-Function).
- **Bên phải:** Monaco Editor (Code Editor) với:
  - Syntax Highlighting cho JavaScript.
  - Auto-complete cho các biến context (`transaction`, `payload`, `user`).
  - Nút **[▶ Test]** → Chọc API Sandbox. Hiện kết quả (Pass/Fail) bên dưới.

---

## 4. MÀN HÌNH INBOX (Việc cần duyệt)
### Layout
- **Kiểu:** Kanban Board hoặc DataGrid.
- **Kanban Columns:** Chờ duyệt | Đã duyệt | Đã từ chối.
- Mỗi Card hiện: Mã số, Trích yếu, Loại, Người tạo, Ngày tạo, Số tiền.
- **Bulk Approve:** Checkbox chọn nhiều → Nút "Duyệt tất cả".

### Tính năng tương tác
- Click Card → Mở chi tiết chứng từ (Trong Modal hoặc Slide Panel).
- Nút Approve → Nếu Transition có ScreenCode → Mở Modal tương ứng (VD: RejectModal yêu cầu nhập Lý do).
- Nút Reject → Mở RejectModal (Bắt buộc nhập lý do).

---

## 5. MÀN HÌNH APPROVAL TIMELINE (Thanh tiến trình)
### Layout (Dọc - Giống tracking Shopee)
```
✅ 01/01 09:00  Tạo phiếu ──── Nguyễn Văn A
    │
✅ 01/01 10:30  Trình duyệt ── Nguyễn Văn A
    │
✅ 02/01 08:00  Duyệt ──────── Trần Thị B (Trưởng phòng)
    │                          💬 "OK, đồng ý mua"
🔄 Đang chờ    Duyệt ──────── Lê Văn C (Giám đốc)
    │
⬜ Chưa tới    Kế toán ─────── ???
```
- Mỗi bước hiện: Icon trạng thái, Thời gian, Tên hành động, Người thực hiện, Comment (nếu có).
- Delegation: Nếu người duyệt là ủy quyền → Hiện "(Duyệt thay cho Trần Văn D)".

---

## 6. RỦI RO UX/UI
1. ⚠️ **Flowchart Designer phức tạp:** Cần dùng thư viện mạnh (ReactFlow / JointJS). Tự code từ đầu quá rủi ro.
2. ⚠️ **Query Builder lồng sâu:** Nếu 5-6 cấp AND/OR → UI bị tràn ngang. Giới hạn tối đa 3 cấp lồng.
3. ⚠️ **Inbox tải chậm:** Nếu có 1000 phiếu chờ duyệt → Server-side Pagination + Filter status.
