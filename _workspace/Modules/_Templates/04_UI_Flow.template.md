# [Tên_Module]: Thiết kế Giao diện & Trải nghiệm Người dùng (UI/UX Flow & Components)

## 1. Bản đồ Cây Giao diện (Component Hierarchy)
```
src/modules/[module-name]/
├── components/
│   ├── [Module]Table.tsx           # Bảng hiển thị danh sách, phân trang, filter
│   ├── [Module]FilterBar.tsx       # Thanh tìm kiếm, lọc theo status/phòng ban/ngày
│   ├── [Module]CreateDialog.tsx    # Modal/Form tạo mới hoặc chỉnh sửa đơn
│   ├── [Module]DetailView.tsx      # Màn hình/Drawer xem chi tiết đơn
│   ├── [Module]ApprovalActions.tsx # Cụm nút bấm Duyệt / Từ chối (Dynamic theo quyền)
│   └── [Module]Timeline.tsx        # Lịch sử luồng duyệt & Audit log
├── hooks/
│   ├── use[Module]List.ts          # Hook fetch dữ liệu danh sách + pagination
│   └── use[Module]Actions.ts       # Hook thực thi Tạo, Duyệt, Hủy đơn
└── store/
    └── use[Module]Store.ts         # Zustand Store quản lý filter & modal state
```

---

## 2. Bố cục Màn hình (Wireframe & Layouts)

### 2.1 Màn hình Danh sách ([Module] List View)
```
+-------------------------------------------------------------------------------+
| Header: Quản lý [Tên Module]               [ + Tạo Đơn Mới ] (Primary Btn)    |
+-------------------------------------------------------------------------------+
| Filter: [ Tìm kiếm... ] [ Trạng thái: Tất cả v ] [ Phòng ban v ] [ Lọc ]     |
+-------------------------------------------------------------------------------+
| Mã đơn      | Tiêu đề          | Số tiền      | Người tạo   | Trạng thái | Thao tác |
| ADV-2026-01 | Chi công tác...  | 5,000,000 đ  | Nguyễn Văn A| [ĐANG CHỜ] | [Xem] [...] |
| ADV-2026-02 | Mua sắm vật tư.. | 12,500,000 đ | Trần Thị B  | [ĐÃ DUYỆT] | [Xem] [...] |
+-------------------------------------------------------------------------------+
| Phân trang: < 1 2 3 >                          Hiển thị 10/100 bản ghi        |
+-------------------------------------------------------------------------------+
```

---

## 3. Quản lý State Frontend (Zustand Store Pattern)
- **Tách biệt State UI và Business Logic:**
  - `filters`: Quản lý query params (page, limit, status, search).
  - `selectedEntity`: Quản lý item đang mở trong Modal chi tiết.
  - `isCreateOpen`: Toggle đóng/mở form tạo.
- **Re-render Discipline:** Luôn dùng selector khi lấy state từ Zustand (`const filters = useStore(state => state.filters)`).
