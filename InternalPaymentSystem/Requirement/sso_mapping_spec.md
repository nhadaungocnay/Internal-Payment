# Tài liệu đặc tả: Luồng đồng bộ & Giao diện đối chiếu Mapping SSO/LDAP

Tài liệu này phác thảo giải pháp kiến trúc và giao diện người dùng (UI) dành cho quản trị viên (Admin) khi hệ thống tích hợp đồng bộ tài khoản từ các nguồn xác thực tập trung (SSO/LDAP) hoặc nhập file Excel hàng loạt.

---

## 1. Nguyên lý hoạt động của luồng Đồng bộ tự động
Khi tiến hành đồng bộ (bằng tay qua nút bấm của Admin hoặc chạy tự động bằng Cron Job định kỳ), hệ thống sẽ quét qua danh sách người dùng nhận về từ LDAP/SSO Provider và tiến hành đối chiếu với dữ liệu `Employee` sẵn có theo thứ tự ưu tiên:

1.  **Độ ưu tiên 1 (Email)**: So khớp địa chỉ email (`User.Email` === `Employee.Email`).
2.  **Độ ưu tiên 2 (Mã nhân viên)**: So khớp mã nhân viên được SSO trả về với `Employee.EmployeeCode`.
3.  **Độ ưu tiên 3 (Số điện thoại)**: So khớp `User.PhoneNumber` === `Employee.Mobile` / `Employee.Phone`.

---

## 2. Thiết kế Giao diện Đối chiếu & Phê duyệt (Admin Mapping Confirmation)

Để đảm bảo an toàn tuyệt đối và tránh gán sai tài khoản, Admin sẽ được cung cấp một màn hình duyệt tạm (Staging Grid) tương tự như luồng duyệt Import Excel trước khi chính thức ghi nhận vào database.

### Sơ đồ Giao diện (Mockup/Layout Spec)

```
+---------------------------------------------------------------------------------------+
|  QUẢN LÝ ĐỒNG BỘ SSO/LDAP                                                             |
+---------------------------------------------------------------------------------------+
|  [ Nguồn: Active Directory ]  [ Tiêu chí map: Email | Mã NV ]      [ Chạy đồng bộ ]    |
+---------------------------------------------------------------------------------------+
|  Trạng thái đề xuất mapping tạm thời:                                                 |
|                                                                                       |
|  [ ] Username    | Email             | Nhân viên đề xuất      | Trạng thái | Hành động|
|  -----------------------------------------------------------------------------------  |
|  [x] hung.nv     | hung.nv@co.com    | Nguyễn Việt Hùng (IT)  | Matched    | [Đổi map]|
|  [x] an.nv       | an.nv@co.com      | TRÙNG: 2 NV tên An     | Conflict   | [Chọn NV]|
|  [ ] thanh.le    | thanh.le@co.com   | (Chưa tìm thấy nhân sự)| New User   | [Tạo NV] |
|                                                                                       |
+---------------------------------------------------------------------------------------+
|  [ Hủy bỏ ]                                                  [ Phê duyệt lưu (1/3) ]  |
+---------------------------------------------------------------------------------------+
```

---

## 3. Chi tiết các trạng thái đối chiếu (Mapping Statuses)

| Trạng thái | Ý nghĩa | Hành động của Hệ thống | Hành động của Admin |
| :--- | :--- | :--- | :--- |
| **Matched** (Khớp) | Hệ thống tìm thấy chính xác 1 Employee thỏa mãn các tiêu chí và chưa bị gán cho ai khác. | Tự động tích chọn dòng này. | Có thể click `Đổi map` nếu muốn đổi sang nhân viên khác thủ công. |
| **Conflict** (Xung đột) | Tìm thấy nhiều hơn 1 Employee trùng khớp (Ví dụ: trùng email/phone hoặc trùng tên khi search) HOẶC Employee đó đã bị liên kết với User khác. | Báo đỏ hàng dữ liệu, không cho phép duyệt lưu. | Bắt buộc click `Chọn nhân sự` để phân định thủ công hoặc chọn gỡ liên kết cũ. |
| **New User** (Tài khoản mới) | Không tìm thấy Employee nào khớp với thông tin User của SSO. | Hiển thị cảnh báo màu vàng. | Admin có 3 tùy chọn:<br/>1. Click `Tạo NV` để sinh nhanh một Employee nháp.<br/>2. Chọn map thủ công với 1 Employee sẵn có.<br/>3. Bỏ qua (Chỉ tạo User đăng nhập, không có liên kết Employee). |

---

## 4. Đặc tả API đồng bộ & ghi nhận

### 1. API Chạy thử đồng bộ (Sync Preview)
*   **Method**: `POST`
*   **Path**: `/v1/admin/sync-sso/preview`
*   **Response**: Trả về danh sách đề xuất khớp nối kèm trạng thái (`Matched`, `Conflict`, `New User`) để hiển thị lên bảng.

### 2. API Lưu cấu hình đối chiếu (Confirm Sync)
*   **Method**: `POST`
*   **Path**: `/v1/admin/sync-sso/confirm`
*   **Request Body**:
    ```json
    {
      "mappings": [
        { "username": "hung.nv", "employeeId": "e0000000-0000-0000-0000-000000000002" },
        { "username": "thanh.le", "employeeId": null, "autoCreateEmployee": true }
      ]
    }
    ```
*   **Tác động**: Hệ thống lưu thông tin Email/Phone vào bảng `User`, đồng thời ghi nhận các khóa ngoại `EmployeeID` thỏa mãn điều kiện ràng buộc Unique 1-to-1.
