# Approved Requirements - 2026-07-20

## Approved Items — 2026-07-20 10:43

| # | Requirement | Priority | Approved By |
|---|-------------|----------|-------------|
| FR-1 | Local Rate Limiting (cục bộ cho API nhạy cảm như Login, Khởi tạo giao dịch) | P0 | User |
| FR-2 | Idempotency Header (ngăn chặn double-submit trên luồng thanh toán) | P0 | User |

### Acceptance Criteria
- **Rate Limiting**: Trả về HTTP 429 Too Many Requests nếu vượt ngưỡng (VD: 5req/phút). Sử dụng `@nestjs/throttler` In-Memory.
- **Idempotency**: Trả về HTTP 409 Conflict hoặc cache lại kết quả cũ (HTTP 200) nếu request gửi lại cùng một Idempotency-Key từ Client truyền qua Header. Lưu bằng In-Memory Cache.

### Decisions Made
- D-1: Rate Limiting chỉ áp dụng cục bộ cho API nhạy cảm, tránh ảnh hưởng đến các request khác.
- D-2: Client tự sinh `Idempotency-Key` (UUID) truyền qua Header.
- D-3: Sử dụng In-Memory Cache để lưu trữ trạng thái thay vì Redis để tiết kiệm resource và phù hợp với kiến trúc đơn node hiện tại.
- D-4: Triển khai URL thân thiện sử dụng `TransactionSEQ` thay cho UUID theo **Phương án B** với tiền tố `/transaction/[code]`.
- D-5: Tạo cổng điều phối chung (Dispatcher Router) trên Frontend tại `frontend/src/app/(modules)/transaction/[code]/page.tsx` để tự động render giao diện chi tiết dựa trên `TransactionTypeCode` từ Backend.
- D-6: Tạo Index unique cho cột `TransactionSEQ` dưới DB và bắt buộc kiểm tra quyền truy cập (Access Control) ở Backend.
- D-7: Áp dụng Giải pháp "Thiết kế Sẵn sàng" (Multi-Tenant Readiness): giữ code sạch, tập trung hóa logic phân quyền và dùng TypeORM repositories để sẵn sàng cấu hình đa công ty khi cần.

## Approved Items — 2026-07-20 14:48

| # | Requirement | Priority | Approved By |
|---|-------------|----------|-------------|
| FR-3 | Friendly URL Slugs (`/transaction/[code]`) | P0 | User |
| FR-4 | System Authorization (RBAC + Watchers) | P0 | User |

### Acceptance Criteria
- **Friendly URL Slugs**: Khi truy cập `/transaction/REQ_OPEX-28`, Frontend sẽ gọi API `/v1/transactions/code/REQ_OPEX-28` để nhận về dữ liệu giao dịch và render đúng component chi tiết tương ứng với `TransactionTypeCode`.
- **System Authorization**:
  - Áp dụng kiểm tra quyền ở Backend: chỉ cho phép `Creator`, `Buyer`, `Approver` (trong luồng), `Watcher`, `Admin` hoặc người dùng có vai trò kiểm soát (`CFO`/`ACCOUNTANT`) được phép xem/tác động giao dịch.
  - Loại bỏ hoàn toàn cơ chế tự động xem chung phòng ban (`isSameDepartment`) để bảo mật thông tin nhạy cảm.
- **Watcher Mechanism**:
  - Tạo mới thực thể và bảng database `TransactionWatcher` để lưu thông tin người theo dõi ad-hoc.
  - Xây dựng API và widget giao diện Frontend cho phép xem danh sách và thêm/bớt Watcher.

## Approved Items — 2026-07-20 15:45

| # | Requirement | Priority | Approved By |
|---|-------------|----------|-------------|
| FR-5 | Ràng buộc Unique 1-to-1 User/Employee | P0 | User |
| FR-6 | Bổ sung trường Email và Phone vào User | P0 | User |
| FR-7 | Cơ chế đối chiếu & Phê duyệt Mapping SSO | P0 | User |

### Acceptance Criteria
- **Ràng buộc Unique 1-to-1**: Thiết lập `@Column({ unique: true, nullable: true })` cho `EmployeeID` trong bảng `User`. Khi gán từ màn hình User hoặc Employee, hệ thống phải check chéo để đảm bảo không gán trùng cho người đã được liên kết.
- **Bổ sung Email và Phone vào User**: Thêm cột `Email` và `PhoneNumber` (hoặc `Phone`) vào bảng `User` để hỗ trợ ánh xạ tự động khi chạy đồng bộ SSO/LDAP.
- **Khắc phục lỗi gán Employee**: Sửa lỗi API cập nhật tài khoản để gán đúng `EmployeeID` và cập nhật chính xác cột "Nhân viên (Mapped)" trên UI quản trị User.
- **Phê duyệt Mapping SSO/LDAP**: Cấu hình tài liệu thiết kế màn hình đối chiếu & duyệt mapping tự động của Admin (cho phép admin override trước khi ghi nhận đồng bộ).

### Decisions Made
- D-8: Đồng ý bổ sung ràng buộc unique cho `EmployeeID` trong bảng `User` để ép buộc ràng buộc 1-to-1 ở mức Database.
- D-9: Bổ sung cột `Email` và `PhoneNumber` vào bảng `User`.
- D-10: Thiết kế tài liệu luồng đồng bộ mapping SSO/LDAP kết hợp màn hình duyệt/mapping của Admin.


