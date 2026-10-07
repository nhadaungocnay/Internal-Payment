# Transaction: Đặc tả Yêu cầu Nghiệp vụ (BRD)

## 1. Tổng quan Nghiệp vụ
Phân hệ Sổ Cái Giao Dịch đóng vai trò là lõi quản lý định danh thực thể (`Transaction`) của toàn bộ hệ thống. Mọi đơn từ Payment, Advance, Request, Payroll khi sinh ra đều được bọc trong một Transaction Node chuẩn để quản lý mã số thống nhất, trạng thái luồng duyệt, phân quyền người xử lý hiện tại, liên kết chéo (`TransactionLink`) và theo dõi đơn (`TransactionWatcher`).

## 2. Các Quy tắc Nghiệp vụ Cốt lõi
- **BR-TX-01 (Sinh Mã Giao Dịch Tự Động):** Mã giao dịch (`Code`) được sinh tự động theo quy tắc: `[Prefix]-[Năm]-[Số thứ tự 6 chữ số]` (Ví dụ: `PAY-2026-000001`, `ADV-2026-000002`).
- **BR-TX-02 (Liên kết Chéo Bất biến - TransactionLink):** Ghi nhận mối quan hệ cha - con hoặc tham chiếu giữa các đơn (Payment liên kết Request, Payment cấn trừ Advance).
- **BR-TX-03 (Người theo dõi - Watchers):** Cho phép các bên liên quan (Kế toán, Trưởng phòng) theo dõi tiến độ đơn mà không cần trực tiếp tham gia luồng duyệt.
