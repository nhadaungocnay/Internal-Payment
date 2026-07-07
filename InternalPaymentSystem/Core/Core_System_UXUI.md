# CORE SYSTEM - THIẾT KẾ UX/UI CHI TIẾT

---

## 1. MÀN HÌNH ĐĂNG NHẬP (Login Page)
### Layout
- Màn hình Split: Bên trái là ảnh Cover dự án / Slogan, Bên phải là Form đăng nhập tối giản.
- Form gồm: Logo Công ty, Email/Username, Password, Nút "Đăng nhập".
- Hỗ trợ Loading Spinner khi đang call API.

---

## 2. GLOBAL LAYOUT & DYNAMIC SIDEBAR
### Layout
- **Sidebar (Trái):** Load động từ API `/system/menus`.
- **Header (Trên):** Chứa GlobalSearchBar, Notification Bell, User Avatar (Dropdown Profile/Logout).
- **Main Area (Giữa):** Nơi render các Page (Tờ trình, Tạm ứng).

### UI Behavior
- Sidebar thu gọn/phóng to.
- Click Icon Notification -> Dropdown hiện 5 thông báo mới nhất.
- Loading Bar mảnh chạy ngang đỉnh màn hình khi chuyển trang (NextJS NProgress).

---

## 3. MÀN HÌNH QUẢN TRỊ CẤU HÌNH (Admin > System Config)
### Layout
- Dạng DataGrid (Bảng dữ liệu chỉnh sửa Inline hoặc Popup Form).

```
┌──────────────────────────────────────────────────────┐
│ CẤU HÌNH HỆ THỐNG TOÀN CỤC                           │
├──────────────────────────────────────────────────────┤
│ ┌──────────────┬────────────────────────┬─────────┐  │
│ │ Config Key   │ Giá trị                │ Kiểu    │  │
│ ├──────────────┼────────────────────────┼─────────┤  │
│ │ MAX_DEBT_DAYS│ [ 90_______________ ]  │ Number  │  │
│ │ BLOCK_LIMIT  │ [ 100000000________ ]  │ Number  │  │
│ │ ATTACH_LIMIT │ [ 20_______________ ]  │ Number  │  │
│ └──────────────┴────────────────────────┴─────────┘  │
│           [Thêm cấu hình mới]                        │
└──────────────────────────────────────────────────────┘
```

---

## 4. MÀN HÌNH QUẢN LÝ APP MENU (Admin > Menus)
### Layout
- Dạng Tree Table (Bảng có thể mở rộng cấp độ con).
- Cho phép Kéo-Thả (Drag & Drop) để sắp xếp vị trí Menu.

| Tên Menu | Path | Icon | Role Allowed | Actions |
|---|---|---|---|---|
| 🗂️ Quản lý Tờ trình | | Folder | ALL | [Sửa] |
| ├── 📝 Tạo mới | /requests/create | Plus | ALL | [Sửa] |
| ├── 📋 Danh sách | /requests | List | ALL | [Sửa] |
| ⚙️ Quản trị hệ thống | | Setting | ADMIN | [Sửa] |
| ├── 👥 Tài khoản | /admin/users | User | ADMIN | [Sửa] |

---

## 5. FILE UPLOAD COMPONENT (Dùng chung toàn dự án)
### Layout (Khu vực đính kèm chứng từ)
- Dạng Dropzone nét đứt.
- Hiển thị danh sách file đã up (Icon format file + Tên + Dung lượng + Nút Xóa/Tải xuống).

```
┌──────────────────────────────────────────────┐
│ 📎 TÀI LIỆU ĐÍNH KÈM                        │
│ ┌──────────────────────────────────────────┐ │
│ │ ☁️ Kéo thả file hóa đơn vào đây         │ │
│ │      hoặc [Bấm để chọn file]             │ │
│ │   (Tối đa 20MB, hỗ trợ PDF, JPG, PNG)    │ │
│ └──────────────────────────────────────────┘ │
│                                              │
│ 📄 Hoa_don_tiep_khach_T1.pdf (2.4MB)   [❌]  │
│ 🖼️ Anh_chup_bill_taxi.jpg (1.1MB)      [❌]  │
└──────────────────────────────────────────────┘
```

---

## 6. RỦI RO UX/UI
1. ⚠️ **Sidebar chớp nháy (FOUC):** Nếu gọi API lấy Menu chậm, màn hình Sidebar sẽ bị trắng lúc load. **Khắc phục:** Skeleton Loading cho Sidebar.
2. ⚠️ **Dropzone Upload lag:** User thả 10 file cùng lúc. **Khắc phục:** Upload bất đồng bộ từng file, hiện Progress Bar (%) cho từng file.
3. ⚠️ **Form Admin quá đơn giản:** Giao diện quản lý cấu hình có thể bị user sửa bậy biến string thành json. **Khắc phục:** Input Component tự bắt Validation dựa vào DataType (Nếu DataType = Number thì chặn nhập chữ).
