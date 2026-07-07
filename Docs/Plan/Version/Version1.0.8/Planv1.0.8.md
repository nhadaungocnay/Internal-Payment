# Export Stitch UI to Frontend

Mục tiêu: Tải các file HTML do nền tảng Stitch tạo ra, chuyển đổi sang chuẩn React (TSX) và tích hợp vào dự án Next.js hiện tại của bạn.

## Proposed Changes

### 1. Download & Format Conversion
- Tải 4 màn hình (Screens) từ dự án Stitch (Project ID: `178289706385742950`).
- Viết một script để tự động parse HTML và convert sang TSX:
  - Đổi `class=` thành `className=`.
  - Đóng các thẻ tự đóng (self-closing tags) như `<input>`, `<img>`, `<hr>`.
  - Chuyển đổi các thuộc tính SVG sang dạng camelCase (ví dụ: `stroke-width` thành `strokeWidth`).
  - Gói nội dung vào cấu trúc React Functional Component.

### 2. Thêm vào dự án Next.js
Tôi sẽ tạo một thư mục mới tại `frontend/src/pages/stitch/` để chứa các trang UI gốc từ Stitch, qua đó bạn có thể dễ dàng tham khảo và chia nhỏ thành các components (ví dụ: Sidebar, Table, Modal) sau này.

- `frontend/src/pages/stitch/employee-dashboard.tsx` (Dashboard nhân viên)
- `frontend/src/pages/stitch/request-form.tsx` (Form tạo/sửa yêu cầu)
- `frontend/src/pages/stitch/request-detail.tsx` (Chi tiết yêu cầu duyệt)
- `frontend/src/pages/stitch/budget-dashboard.tsx` (Dashboard ngân sách)

### 3. Cập nhật Global Styles
- Trích xuất các font chữ (Hanken Grotesk, JetBrains Mono) và các class CSS tùy chỉnh (ví dụ `.glass-card`, `.glass-panel`) từ thẻ `<style>` của Stitch.
- Bổ sung các styles này vào file cấu hình CSS gốc của dự án (ví dụ `frontend/src/styles/globals.css` hoặc file tương tự).

## User Review Required
> [!IMPORTANT]
> Bạn có đồng ý với vị trí lưu trữ các trang mẫu này tại `src/pages/stitch/` không? Nếu bạn muốn lưu ở một route khác (như `src/pages/portal/`) hay tích hợp trực tiếp vào các component cụ thể luôn, hãy cho tôi biết nhé!

## Verification Plan
1. Chạy thử script và tạo ra 4 file TSX.
2. Kiểm tra lại nghiệm thu bằng cách chạy `npm run dev` trong thư mục `frontend` và mở trình duyệt truy cập vào các đường dẫn `/stitch/employee-dashboard` để xem giao diện có được render chính xác với Tailwind CSS hay không.
