# Kế hoạch Thực thi Mở rộng Data Model cho Portal (Version 1.0.7)

Theo đúng định hướng trong tài liệu Database Schema Draft (`_workspace/db_schema_draft.md`), hiện tại form và database của Đề nghị (Request), Tạm ứng (Advance) và Thanh toán (Payment) còn thiếu nhiều thông tin thực tế. 

Bản nâng cấp này sẽ làm giàu (enrich) Data Model và UI Form để đảm bảo đầy đủ nghiệp vụ.

## Open Questions
> [!IMPORTANT]
> **Quản lý Hạng mục (Items)**
> Đối với Đề nghị Mua sắm (Request) và Thanh toán (Payment), nhân viên thường phải nhập nhiều dòng chi tiết. Thay vì tạo bảng danh mục `Product` và `Expense` cứng ngắc vào lúc này, tôi đề xuất tạo các bảng `RequestItem` và `PaymentItem` cho phép nhập text tự do (`itemName`) kèm số lượng (`quantity`) và đơn giá (`price`). Sau này chúng ta có thể ráp danh mục vào sau. Bạn đồng ý với cách tiếp cận này chứ?

## Proposed Changes

---

### Backend (NestJS)

Cấu trúc lại Database để lưu trữ thông tin đầy đủ.

#### [NEW] [backend/src/entities/RequestItem.entity.ts](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/backend/src/entities/RequestItem.entity.ts)
- `id`: uuid
- `request`: ManyToOne -> Request
- `itemName`: string (Tên hàng hóa/dịch vụ)
- `quantity`: int
- `estimatedPrice`: decimal

#### [NEW] [backend/src/entities/PaymentItem.entity.ts](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/backend/src/entities/PaymentItem.entity.ts)
- `id`: uuid
- `payment`: ManyToOne -> Payment
- `expenseName`: string (Tên khoản mục chi phí)
- `actualAmount`: decimal

#### [MODIFY] [backend/src/entities/Request.entity.ts](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/backend/src/entities/Request.entity.ts)
- Bổ sung `title` (Tiêu đề đề nghị).
- Bổ sung `departmentId` (Phòng ban yêu cầu).
- Bổ sung quan hệ `OneToMany` tới `RequestItem`.

#### [MODIFY] [backend/src/entities/Advance.entity.ts](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/backend/src/entities/Advance.entity.ts)
- Bổ sung `title` (Tiêu đề tạm ứng).
- Bổ sung `departmentId` (Phòng ban yêu cầu).
- Bổ sung `expectedDate` (Ngày dự kiến hoàn ứng).

#### [MODIFY] [backend/src/entities/Payment.entity.ts](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/backend/src/entities/Payment.entity.ts)
- Bổ sung `title` (Tiêu đề thanh toán).
- Bổ sung `departmentId` (Phòng ban yêu cầu).
- Bổ sung quan hệ `OneToMany` tới `PaymentItem`.

#### [MODIFY] [backend/src/portal/portal.service.ts](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/backend/src/portal/portal.service.ts)
- Cập nhật hàm `createRequest` để insert cả `title`, `departmentId` và lặp qua mảng `items` để lưu vào `RequestItem`.
- Tương tự với `createPayment` (lưu mảng `PaymentItem`) và `createAdvance`.

#### [MODIFY] [backend/src/app.module.ts](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/backend/src/app.module.ts)
- Đăng ký thêm 2 entity mới: `RequestItem` và `PaymentItem`.

---

### Frontend (Next.js)

Nâng cấp giao diện Modal để người dùng có thể điền thông tin chi tiết.

#### [MODIFY] [frontend/src/components/PortalDashboard.tsx](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/frontend/src/components/PortalDashboard.tsx)
- Mở rộng chiều rộng Modal (`max-w-3xl`) thay vì nhỏ xíu như cũ.
- Bổ sung các Input chuẩn: `Tiêu đề`, `Phòng ban` cho cả 3 form.
- Dành cho **Request Form**:
  - Giao diện dạng lưới (Grid/Table) cho phép bấm nút "+ Thêm hàng hóa" để thêm nhiều dòng `RequestItem` (Tên, Số lượng, Đơn giá dự kiến). Hệ thống tự tính `totalEstimatedAmount`.
- Dành cho **Payment Form**:
  - Giao diện dạng lưới cho phép bấm nút "+ Thêm chi phí" để thêm nhiều dòng `PaymentItem` (Tên chi phí, Số tiền thực chi). Hệ thống tự tính `totalAmount`.
- Dành cho **Advance Form**:
  - Bổ sung input chọn Ngày (`date`) cho trường `expectedDate`.

---

## Verification Plan

### Automated Tests
- Khởi động lại backend server (TypeORM tự động sinh bảng mới).

### Manual Verification
1. Xóa Database cũ (`dev-database.sqlite`) để TypeORM build lại cấu trúc bảng mới một cách sạch sẽ. (Sẽ viết lại script Seed).
2. Vào `http://localhost:3001/portal`, tạo mới một **Phiếu Đề nghị Mua sắm**.
3. Điền Tiêu đề, Thêm 3 dòng Hàng hóa vào lưới (Mỗi dòng một Đơn giá và Số lượng).
4. Lưu và kiểm tra xem tổng tiền có được tính đúng hiển thị ra ngoài bảng Danh sách Phiếu hay không.
