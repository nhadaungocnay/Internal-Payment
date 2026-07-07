# Nhật ký Yêu cầu Nghiệp vụ (Requirement Log) - 2026-06-29

Dưới đây là các yêu cầu nghiệp vụ được trao đổi và thống nhất:

## Mục 1. Phân quyền sử dụng Ngân sách (Budget-Department ACL)
- **1.1 Trùng khoảng thời gian active**: Không được phép tồn tại 2 bản ghi phân quyền sử dụng ngân sách cho cùng một Quỹ ngân sách và cùng một Phòng ban có khoảng thời gian hiệu lực (`StartDate` đến `EndDate`) trùng nhau (overlap).
- **1.2 Cảnh báo và điều hướng**: Nếu phát hiện trùng lặp khi tạo/sửa:
  - Hệ thống hiển thị cảnh báo cho người dùng.
  - Hướng dẫn hoặc chuyển hướng người dùng đến bản ghi đang hoạt động (active) để cập nhật lại ngày hiệu lực, thay vì tạo mới đè lên nhau.

## Mục 2. Ẩn thông tin số dư khả dụng và Cấu hình Loại Giao dịch (TransactionType)
- **2.1 Ẩn ngân sách khả dụng còn lại**: Trên giao diện tạo Tờ trình mua sắm, người tạo đề xuất KHÔNG được phép biết số dư ngân sách còn lại bao nhiêu. Ẩn phần hiển thị số dư ngân sách khả dụng.
- **2.2 Loại tờ trình (Purchase Request)**: Trên màn hình tạo Tờ trình, trường chọn "Loại tờ trình / Loại giao dịch" hiện tại không hiển thị danh sách để chọn. Cần sửa lỗi để móc đúng dữ liệu từ danh mục `TransactionType` (với `TargetTable` hoặc cấu hình tương ứng là `PurchaseRequest`/`Request`) lên Select Option.
- **2.3 Tạm ứng (Advance)**: Trên màn hình tạo phiếu Tạm ứng, trường chọn Loại Giao dịch (`transactionType`) cần nạp đúng danh sách từ danh mục `TransactionType` (với `TargetTable` là `Advance`).
- **2.4 Thanh toán (Payment)**: Trên màn hình tạo phiếu Thanh toán, trường chọn Loại Giao dịch (`transactionType`) cần nạp đúng danh sách từ danh mục `TransactionType` (với `TargetTable` là `Payment`).

## Mục 3. Kiểm tra tính năng Tìm kiếm & Lọc (Search & Filter)
- **3.1 Rà soát toàn bộ hệ thống**: Kiểm tra và sửa lỗi tính năng tìm kiếm (search) và lọc (filter) nâng cao ở tất cả các màn hình danh sách (Phòng ban, Nhân viên, Ngân sách, Tờ trình, Tạm ứng, Thanh toán...) do hiện tại bộ lọc đang hoạt động không chính xác hoặc không phản hồi.

## Mục 4. Tích hợp các hàm ngân sách vào Workflow Post-Function
- **4.1 Nhu cầu**: Đưa 4 chức năng tác động ngân sách của `BudgetReconcileService` thành các Post-Function cấu hình được trên từng transition của quy trình phê duyệt (Workflow), thay vì code cứng trong các service riêng biệt.
- **4.2 Các hàm ngân sách cần tích hợp**:
  1. `BUDGET_HOLD`: Gọi `BudgetReconcileService.holdFund` (ví dụ khi Tờ trình hoặc Tạm ứng được gửi duyệt).
  2. `BUDGET_COMMIT`: Gọi `BudgetReconcileService.commitFund` (khi Thanh toán được duyệt chốt/hoàn tất).
  3. `BUDGET_CANCEL`: Gọi `BudgetReconcileService.cancelFund` (khi Tờ trình/Tạm ứng bị từ chối/hủy bỏ).
  4. `BUDGET_ADJUST`: Gọi `BudgetReconcileService.adjustFund` (khi có điều chỉnh dự toán ngân sách).
- **4.3 Cơ chế kích hoạt**:
  * Workflow Engine quét danh sách `postFunctions` cấu hình trong transition.
  * Nếu gặp post-function có code/action khớp với 1 trong 4 loại trên, engine sẽ tự động xác định đối tượng liên quan (Request, Advance, Payment), lấy ra Kỳ ngân sách (`BudgetPeriodID`), số tiền tương ứng, và thực thi hàm cập nhật số dư qua `EntityManager` của transaction hiện tại.
  * Đối với script sandbox (`isolated-vm`), do môi trường sandbox bị cách ly hoàn toàn và không truyền được đối tượng DB `manager` vào, các tác vụ DB/Ngân sách này sẽ được định nghĩa dưới dạng **Built-in Post-Functions** chạy bằng code NestJS gốc của Workflow Engine sau khi chạy script sandbox.
