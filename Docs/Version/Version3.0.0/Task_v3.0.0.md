# TASK TRACKER V3.0.0

- [x] Khởi tạo thư mục và tài liệu V3.0.0.
- [x] Dùng Nest CLI sinh ra `budget` module, controller, service.
- [x] Code logic `budget.service.ts`:
  - [x] Implement `checkAvailability`.
  - [x] Implement `reserveFund` (Sinh trạng thái HOLD & trừ tiền).
  - [x] Implement `commitFund` (Đổi trạng thái sang SPENT).
  - [x] Implement `cancelFund` (Đổi trạng thái sang REFUND & cộng hoàn tiền).
- [x] Xây dựng các Endpoint API test trong `budget.controller.ts`.
- [x] Chạy Server và test luồng Reserve -> Commit.
