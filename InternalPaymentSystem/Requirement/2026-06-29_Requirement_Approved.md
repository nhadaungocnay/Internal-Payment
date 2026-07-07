# Tài liệu Nghiệp vụ đã Phê duyệt (Approved Requirements) - 2026-06-29

## Mục 1.1: Quản lý Danh mục Trạng thái Quy trình (Status Category Management) - ĐÃ DUYỆT

### 1. Mô tả yêu cầu
Người dùng muốn xây dựng một bảng quản lý danh mục phân loại trạng thái (Status Category) để cấu hình động màu sắc (màu nền, màu viền, màu chữ) hiển thị của mỗi Node Trạng thái trên Canvas thiết kế quy trình (Workflow Designer), thay vì hardcode như hiện tại.

### 2. Thiết kế Cơ sở dữ liệu (Database Schema)

#### Bảng mới: `StatusCategory`
Lưu trữ thông tin phân loại trạng thái và cấu hình màu sắc tương ứng:
- `id`: `uuid` (Khóa chính)
- `CategoryCode`: `varchar(255)` (Mã phân loại, ví dụ: `TO_DO`, `IN_PROGRESS`, `DONE`)
- `CategoryName`: `nvarchar(500)` (Tên phân loại, ví dụ: `Cần thực hiện`, `Đang xử lý`, `Hoàn thành`)
- `BackgroundColor`: `varchar(50)` (Màu nền, ví dụ: `#f4f5f7`)
- `BorderColor`: `varchar(50)` (Màu viền, ví dụ: `#dfe1e6`)
- `TextColor`: `varchar(50)` (Màu chữ, ví dụ: `#42526e`)
- `Active`: `boolean` (Trạng thái hoạt động, mặc định: `true`)
- Thừa kế các trường audit: `CreatedAt`, `UpdatedAt`, `CreatedBy`, `UpdatedBy`

#### Thay đổi bảng hiện tại: `Status`
- Thêm trường `CategoryID` (`uuid`, nullable) liên kết nhiều-một (`@ManyToOne`) tới bảng `StatusCategory`.

---

### 3. Thiết kế luồng xử lý kỹ thuật (Technical Workflow)

#### Backend (NestJS):
- **Entities:** Tạo mới `StatusCategory.entity.ts` và cập nhật `Status.entity.ts` để thiết lập mối quan hệ.
- **CRUD APIs:** Tạo mới module/controller/service cho `StatusCategory` hỗ trợ thêm, sửa, xóa, lấy danh sách.
- **Seeding:** Tự động seed sẵn 3 nhóm mặc định (`TO_DO`, `IN_PROGRESS`, `DONE`) vào CSDL khi dựng hệ thống để đảm bảo tính sẵn sàng.

#### Frontend (Next.js):
- **Menu quản trị:** Thêm màn hình quản lý Danh mục Trạng thái quy trình (quản lý bảng `StatusCategory` với ColorPicker hoặc Input chọn mã màu).
- **Workflow Designer:**
  - Lấy danh sách StatusCategory từ API.
  - Khi người dùng cấu hình một Status, cho phép chọn Category từ DB.
  - Hàm `getNodeStyle` trên Canvas thiết kế sẽ tự động map và lấy các mã màu (`BackgroundColor`, `BorderColor`, `TextColor`) động cấu hình từ DB để render node.

---

## Mục 1: Phân quyền sử dụng Ngân sách (Budget-Department ACL) - ĐÃ DUYỆT (2026-06-29)
- **1.1 Trùng khoảng thời gian active**: Không được phép tồn tại 2 bản ghi phân quyền sử dụng ngân sách cho cùng một Quỹ ngân sách và cùng một Phòng ban có khoảng thời gian hiệu lực (`StartDate` đến `EndDate`) trùng nhau (overlap).
- **1.2 Cảnh báo và điều hướng**: Nếu phát hiện trùng lặp khi tạo/sửa:
  - Hệ thống hiển thị cảnh báo cho người dùng.
  - Hướng dẫn hoặc chuyển hướng người dùng đến bản ghi đang hoạt động (active) để cập nhật lại ngày hiệu lực, thay vì tạo mới đè lên nhau.

## Mục 2: Ẩn thông tin số dư khả dụng và Cấu hình Loại Giao dịch (TransactionType) - ĐÃ DUYỆT (2026-06-29)
- **2.1 Ẩn ngân sách khả dụng còn lại**: Trên giao diện tạo Tờ trình mua sắm, người tạo đề xuất KHÔNG được phép biết số dư ngân sách còn lại bao nhiêu. Ẩn phần hiển thị số dư ngân sách khả dụng.
- **2.2 Loại tờ trình (Purchase Request)**: Trường chọn "Loại tờ trình / Loại giao dịch" phải móc đúng dữ liệu từ danh mục `TransactionType` (với cấu hình tương ứng là `PurchaseRequest`/`Request`) lên Select Option để người dùng chọn bình thường.
- **2.3 Tạm ứng (Advance)**: Trường chọn Loại Giao dịch (`transactionType`) cần nạp đúng danh sách từ danh mục `TransactionType` (với `TargetTable` là `Advance`).
- **2.4 Thanh toán (Payment)**: Trường chọn Loại Giao dịch (`transactionType`) cần nạp đúng danh sách từ danh mục `TransactionType` (với `TargetTable` là `Payment`).

## Mục 3: Kiểm tra tính năng Tìm kiếm & Lọc (Search & Filter) - ĐÃ DUYỆT (2026-06-29)
- **3.1 Rà soát toàn bộ hệ thống**: Rà soát, kiểm tra và sửa lỗi tính năng tìm kiếm (search) và lọc (filter) nâng cao ở tất cả các màn hình danh sách (Phòng ban, Nhân viên, Ngân sách, Tờ trình, Tạm ứng, Thanh toán...) đảm bảo lọc dữ liệu hoạt động chính xác.

## Mục 4: Tích hợp các hàm ngân sách vào Workflow Post-Function - ĐÃ DUYỆT (2026-06-29)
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
