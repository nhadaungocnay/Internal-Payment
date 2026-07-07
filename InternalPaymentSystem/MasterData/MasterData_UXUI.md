# MASTER DATA - THIẾT KẾ UX/UI CHI TIẾT
*Nguồn: Phase1_MasterData.md + MasterData_System.md*

---

## 1. NGUYÊN TẮC THIẾT KẾ UX

1. **Static Components:** Mọi form đều là React Components tĩnh, code cứng. KHÔNG dùng Dynamic Views.
2. **Cascade Select:** Mọi tree 3 cấp (Expense, Product) phải dùng pattern chọn từ Cha → Con → Chi tiết.
3. **Inline Edit:** Bảng đơn giản (Unit, Department) cho phép sửa trực tiếp trên ô DataGrid.
4. **Responsive:** Desktop-first, nhưng phải hiển thị tốt trên Tablet cho sếp duyệt khi đi công tác.
5. **Bulk Delete (Xóa hàng loạt):** Tất cả các DataGrid đều phải trang bị Checkbox (RowSelection) và nút "Xóa đã chọn" (màu Đỏ) ở góc phải thanh Toolbar. Nút này chỉ hiện/enable khi có >= 1 dòng được chọn, kèm theo Popconfirm xác nhận trước khi xóa.

---

## 2. MÀN HÌNH QUẢN LÝ PHÒNG BAN (Department)

### 2.1. Layout
- **Kiểu:** DataGrid.
- Bảng danh sách các phòng ban với tính năng phân trang.
- Có hiển thị thông tin Phòng ban cha (Parent Department) cho từng dòng.

### 2.2. Tính năng
- Thêm phòng ban mới qua Modal.
- Edit/Delete phòng ban trực tiếp trên lưới (Actions).

### 2.3. Validation UX
- Mã phòng ban (`DepartmentCode`) bắt buộc, không cho trùng lặp. Nếu trùng → Hiện lỗi inline dưới ô Input.
- Tên phòng ban bắt buộc.

---

## 3. MÀN HÌNH QUẢN LÝ NHÂN VIÊN (Employee)

### 3.1. Layout
- **Kiểu:** DataGrid với Server-side Pagination + Filter/Sort.
- Thanh Filter: Lọc theo Phòng ban (Dropdown), Trạng thái (Active/Inactive).
- Nút "Tạo mới" → Mở Modal Form.

### 3.2. Modal Form (Tạo/Sửa)
```
┌──────────────────────────────────────┐
│         TẠO NHÂN VIÊN MỚI           │
├──────────────────────────────────────┤
│ Mã NV:        [____________]        │
│ Tên NV:       [____________]        │
│ Phòng ban:    [Dropdown ▼ ]         │
│ Email:        [____________]        │
│ Số điện thoại:[____________]        │
│ Trạng thái:   ● Hoạt động           │
├──────────────────────────────────────┤
│              [Hủy]  [Lưu]           │
└──────────────────────────────────────┘
```

### 3.3. Validation UX
- Email phải đúng format → Check realtime khi user rời khỏi ô.
- SĐT chỉ chấp nhận số, 10-11 ký tự.

---

## 4. MÀN HÌNH DANH MỤC CHI PHÍ (Expense)

### 4.1. Layout
- **Kiểu:** DataGrid (Danh sách) chia làm 3 màn hình tương ứng với 3 cấp:
  1. Expense Categories (Cấp 1)
  2. Expense Subcategories (Cấp 2)
  3. Expense Items (Cấp 3)

### 4.2. Tính năng
- Quản lý qua Modal Form (Tạo/Sửa/Xóa).
- Đối với cấp con (Subcategory/Items), Modal Form yêu cầu chọn danh mục cha tương ứng qua Select Dropdown.
- Tích hợp Excel Import/Export (qua `<ExcelToolbar />`) cho phép thao tác hàng loạt.

---

## 5. MÀN HÌNH DANH MỤC SẢN PHẨM (Product)

### 5.1. Layout
- **Kiểu:** DataGrid (Danh sách) tương tự như module Chi phí, được chia nhỏ thành các màn hình độc lập:
  - Product Categories
  - Product Subcategories
  - Product Items
  - Units (Đơn vị tính)
  - Product Units (Quy đổi đơn vị tính)

### 5.2. Tính năng
- Quản lý qua Modal Form với thao tác Tạo/Sửa/Xóa chuẩn.
- Bảng danh sách Product có Dropdown để gán `Expense` (Chi phí mặc định) và `Unit` (Đơn vị tính cơ bản).
- Bảng Product Units quản lý lịch sử và tỷ lệ quy đổi của từng sản phẩm sang đơn vị khác.
- Hỗ trợ Import/Export Excel cho tất cả các bảng.

---

## 6. MÀN HÌNH DANH MỤC PHÊ DUYỆT (Approval Tree)

### 6.1. Layout
- **Kiểu:** DataGrid hiển thị danh sách các Cây Phê duyệt (Approval Trees).
- Nút "Thêm Tree" và "Sửa Builder" trên từng dòng.

### 6.2. Tính năng
- Tạo cây phê duyệt bằng Modal Form.
- (Tương lai) Tích hợp Drag & Drop Builder. Hiện tại cấu trúc các Node phê duyệt đang được lưu trữ dưới dạng JSON text thông qua TextArea.

---

## 7. MÀN HÌNH ỦY QUYỀN (Delegation)

### 7.1. Layout
- **Kiểu:** DataGrid (Danh sách) hiển thị lịch sử ủy quyền.

### 7.2. Tính năng
- Hiển thị danh sách các lệnh ủy quyền (Delegator, Delegatee, ApprovalTree, Từ ngày - Đến ngày).
- Tích hợp Import/Export Excel.

---

## 8. RỦI RO UX/UI
1. ⚠️ **Tree quá sâu:** Nếu Expense/Product có hàng trăm node → Tree bị chậm. Khắc phục: Lazy loading (Chỉ load con khi mở rộng node cha).
2. ⚠️ **Drag & Drop Approval Tree lỗi trên Mobile:** Touch event không tương thích. Khắc phục: Thêm nút "Di chuyển lên/xuống" cho phiên bản Mobile.
3. ⚠️ **AsyncSelect Expense/Product chậm:** Nếu có hàng ngàn sản phẩm → Khắc phục: Server-side search với debounce 300ms.
