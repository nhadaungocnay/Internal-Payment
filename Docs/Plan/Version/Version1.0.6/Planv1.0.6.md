# Kế hoạch Thực thi Module 4: Self-Service Portal (Version 1.0.6)

Mục tiêu của Module 4 là cung cấp Cổng thông tin Tự phục vụ dành cho nhân viên (`/portal`), nơi họ có thể xem và tạo các loại phiếu:
1. **Đề nghị Mua sắm (Request)**
2. **Tạm ứng (Advance)**
3. **Thanh toán (Payment)** - Bao gồm tính năng Đối trừ Tạm ứng.

## User Review Required
> [!IMPORTANT]
> **Giả lập Authentication**
> Do hệ thống hiện tại chưa tích hợp Module Đăng nhập (Auth), tôi đề xuất sẽ giả lập một "Nhân viên mặc định" (Hardcoded `requesterId`) mỗi khi tạo mới phiếu hoặc lấy danh sách phiếu. Điều này giúp tiến trình test diễn ra mượt mà. Bạn có đồng ý với cách tiếp cận này không?

## Proposed Changes

---

### Backend (NestJS)

Chúng ta sẽ tạo một `PortalModule` tổng hợp để quản lý các nghiệp vụ của nhân viên.

#### [NEW] [backend/src/portal/portal.service.ts](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/backend/src/portal/portal.service.ts)
- Khởi tạo các hàm:
  - `getMyDocuments(requesterId)`: Trả về danh sách gộp của Request, Advance, và Payment thuộc về nhân viên.
  - `createRequest(payload)`
  - `createAdvance(payload)`
  - `createPayment(payload)`
- *Lưu ý*: Sau này, hàm `createPayment` sẽ móc nối với `BudgetService.reserveFund` và `BudgetService.clearAdvanceFund`. Tạm thời ở V1.0.6, ta chỉ lưu trữ xuống Database để hoàn thiện luồng UI.

#### [NEW] [backend/src/portal/portal.controller.ts](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/backend/src/portal/portal.controller.ts)
- Expose các REST API tương ứng với các hàm trong Service.

#### [NEW] [backend/src/portal/portal.module.ts](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/backend/src/portal/portal.module.ts)
- Đăng ký module và các TypeORM entities (`Request`, `Advance`, `Payment`, `AdvancePayment`).

#### [MODIFY] [backend/src/app.module.ts](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/backend/src/app.module.ts)
- Import `PortalModule`.

---

### Frontend (Next.js)

Giao diện Portal được thiết kế theo Premium Dark Mode.

#### [NEW] [frontend/src/pages/portal/index.tsx](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/frontend/src/pages/portal/index.tsx)
- Trang chính của Cổng thông tin, hiển thị danh sách phiếu (My Documents) chia làm 3 Tab: Request, Advance, Payment.
- Các nút CTA: "+ Tạo Đề nghị", "+ Tạo Tạm ứng", "+ Tạo Thanh toán".

#### [NEW] [frontend/src/components/PortalDashboard.tsx](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/frontend/src/components/PortalDashboard.tsx)
- Bảng danh sách phiếu (dùng Glassmorphism, Badge trạng thái có màu).
- Modal / Drawer dạng Form đơn giản (Step-by-step nếu cần) để user nhập số tiền, lý do.

---

## Verification Plan

### Automated Tests
- Khởi động lại backend server.

### Manual Verification
1. Truy cập `http://localhost:3001/portal`.
2. Thử tạo 1 phiếu Tạm ứng mới.
3. Kiểm tra xem phiếu đó có xuất hiện trong danh sách "My Documents" với trạng thái `DRAFT` hay không.
