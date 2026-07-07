# KẾ HOẠCH KẾT NỐI MENU VỚI DYNAMIC VIEW (VERSION 10.1.0)

**Author:** Database Architect / Backend Engineer / Frontend Engineer
**Status:** APPROVED

---

## 1. PHÂN TÍCH VẤN ĐỀ
Hiện tại, `AppMenu` chỉ lưu trữ đường dẫn tĩnh (ví dụ: `path: "/admin/users"`). Điều này bắt buộc Frontend phải tạo sẵn một file `.tsx` cứng cho mỗi đường dẫn.
Theo chuẩn Odoo ERP, một Menu không nên trỏ thẳng tới một URL vật lý, mà nên trỏ tới một **Window Action** (`ir.actions.act_window` - tương đương `sys_ui_actions` của chúng ta). Action này sau đó sẽ quyết định:
- Model nào được gọi (`targetModel`)
- Giao diện nào được hiển thị (`viewModes`)
- Bộ lọc dữ liệu nào được áp dụng (`domainFilter`)

## 2. GIẢI PHÁP ĐỀ XUẤT (MENU -> ACTION -> VIEW)

### 2.1. Thay đổi cấu trúc Database (Backend)
- Thêm trường `actionId` (`uuid`, nullable) vào Entity `AppMenu`.
- Tạo quan hệ (Relationship) `@ManyToOne(() => UIAction)` giữa `AppMenu` và `UIAction`.
- Sửa lại XML `sys_ui_views` của `AppMenu` để thêm thẻ `<field name="actionId" string="Hành động (Action ID)" />` lên giao diện quản lý Menu, giúp Admin có thể điền ID của UIAction vào.

### 2.2. Xây dựng Generic Routing (Frontend)
- Thay vì bắt buộc Menu phải có `path`, nếu Menu có `actionId`, hệ thống sẽ định tuyến người dùng tới trang Generic Route.
- Đề xuất: Cấu trúc route `/web/action/[actionId]` hoặc `/app?action=[actionId]`.
- Tạo một file duy nhất `frontend/src/pages/web.tsx` để đọc tham số `actionId` trên URL, sau đó render `DynamicViewEngine` động:
  ```tsx
  <DynamicViewEngine actionId={query.action} />
  ```

### 2.3. Cập nhật Sidebar (GlobalLayout)
- Khi map các Menu item, nếu `item.actionId` tồn tại, `Link href` sẽ trỏ tới `/web?action=${item.actionId}`.
- Để tương thích ngược với các trang tĩnh hiện có (như `/workspace`), nếu `actionId` null, hệ thống vẫn dùng `item.path`.

---

## 3. THỨ TỰ THỰC HIỆN
1. Update file Entity `AppMenu.entity.ts`.
2. Chạy migrate để update CSDL hoặc xoá CSDL chạy lại Seed (do đang ở giai đoạn Dev).
3. Tạo generic route `frontend/src/pages/web.tsx`.
4. Sửa `GlobalLayout.tsx` để xử lý logic điều hướng.
5. Kiểm thử bằng cách gán `actionId` cho một Menu bất kỳ.
