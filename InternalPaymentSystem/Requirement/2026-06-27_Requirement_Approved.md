# Nhật ký Trao đổi Yêu cầu (2026-06-27)

## Mục 1.1: Phân hệ Tờ trình (Request) & Tạm ứng / Thanh toán (Advance & Payment)
**Nội dung phản ánh từ User:** 
- Giao diện (UI) phần "Tờ trình", "Tạm ứng" và "Thanh toán" đã có sẵn trên Menu và hiển thị danh sách (như ảnh chụp phần "Danh sách Tờ trình Mua sắm (Request)"). 
- Tuy nhiên, hệ thống có vẻ không kết nối được với Database (dữ liệu trống, không hoạt động).

**Đánh giá từ BA & Architect:**
- Dựa trên đối chiếu với tiến độ dự án (`task.md`) và phân tích mã nguồn (`GitNexus`), hiện tại dự án mới chỉ hoàn tất Phase 4 (Workflow Engine) và tích hợp Workflow vào Phase 3 (Transaction).
- Các **Phase 5 (Request)** và **Phase 6 (Advance & Payment)** hoàn toàn chưa được triển khai ở phía Backend (Chưa có DB Schema, Entity, Controller, Service) mà mới chỉ được Frontend thiết kế sẵn Layout/Menu giả lập (placeholder) hoặc các trang tĩnh.
- Do đó, việc giao diện hiển thị "No data" và không kết nối được Database là chính xác với tiến độ hiện tại vì Back-end của phân hệ này chưa hề tồn tại.

**Đề xuất hướng giải quyết:**
- Bước 1: Cần thống nhất và lập kế hoạch (`[PLAN]`) thiết kế DB Schema và API cho phân hệ Tờ trình (Phase 5).
- Bước 2: Bắt tay vào xây dựng Backend cho Request, sau đó tích hợp Workflow Engine.
- Bước 3: Cập nhật Frontend để gọi API thực tế của Request thay vì giao diện tĩnh.
- Tương tự cho Tạm ứng và Thanh toán (Phase 6).

### Mục 1.3: Fix lỗi sập toàn bộ hệ thống (TypeORM User ID)
- **Vấn đề**: Người dùng báo lỗi click vào module nào cũng báo lỗi và không hiện dữ liệu.
- **Nguyên nhân**: Quá trình khởi động Server Backend bị sập (Crash) liên tục do lỗi TypeORM: `Referenced column id was not found in entity User`. Nguyên nhân sâu xa là trong file `AccountingCategoryApprover.entity.ts` (thuộc Phase 6) khai báo khoá ngoại `AccountantUserID` trỏ đến cột `id` của bảng `User`, nhưng bảng `User` dùng khóa chính là `PrimaryKey` chứ không phải `id`.
- **Giải pháp**: Đã sửa lại `referencedColumnName: 'PrimaryKey'` trong entity `AccountingCategoryApprover`. Server NestJS đã khởi động thành công trở lại.

### Mục 1.4: Phân quyền Quản lý Ngân sách theo Bộ phận (BudgetOwner)
**Nội dung trao đổi:** 
User thắc mắc: "Có vẻ như trong phần Budget chúng ta quên bảng quản lý bộ phận nào được dùng ngân sách nào."

**Đánh giá từ BA & Architect:**
- **Không hề bị quên.** Trong thiết kế Database của hệ thống, chúng ta đã áp dụng mô hình **Hybrid SCD (Slowly Changing Dimension Type 2)** và "Tiêu chuẩn Vàng" (Gold Standard). Bảng đảm nhiệm vai trò phân bổ bộ phận quản lý/sử dụng ngân sách chính là bảng `BudgetOwner`.
- Bảng `BudgetOwner` chứa các trường quan trọng:
  - `BudgetID`: Định danh quỹ ngân sách.
  - `DepartmentID`: Bộ phận được quyền quản lý và sử dụng quỹ này.
  - `StartDate` & `EndDate`: Khoảng thời gian (Effective Dating) mà bộ phận này sở hữu quỹ.
- **Ý nghĩa kiến trúc**: Cách thiết kế này thanh lịch và chính xác hơn rất nhiều so với một bảng "Budget_Department" thông thường. Khi có quyết định thay đổi tổ chức (ví dụ: luân chuyển quỹ từ Phòng Marketing sang Phòng Sales), Admin chỉ cần chốt `EndDate` của Marketing và tạo 1 dòng mới cho Sales với `StartDate` hôm nay. Lịch sử chi phí (`ExpenseTransaction`) sẽ không bao giờ bị sai lệch.
- **Tình trạng hiện tại:** Bảng `BudgetOwner` đã được khai báo hoàn chỉnh trong Code Base (`backend/src/entities/budget/BudgetOwner.entity.ts`) và đã nằm trong `db_schema_draft.md`.

**Kết luận:** Hệ thống đã được thiết kế sẵn tính năng này một cách cực kỳ tối ưu và đầy đủ. User hoàn toàn có thể yên tâm.

### Mục 1.5: Bổ sung Bảng Quản lý Bộ phận được quyền sử dụng Ngân sách (BudgetDepartment / BudgetUsageACL)
**Nội dung trao đổi bổ sung từ User:** 
User đính chính: "Budget_Department là bảng setup bộ phận nào được dùng ngân sách nào. Có thể vài bộ phận sử dụng ngân sách A của bộ phận IT. Còn `BudgetOwner` để xác định thời điểm đó ngân sách đó thuộc phòng ban nào."

**Đánh giá từ BA & Architect:**
- **Sự khác biệt rõ ràng:** 
  - `BudgetOwner`: Quyết định **Ai sở hữu/quản lý** ngân sách này tại một thời điểm (vd: Phòng IT sở hữu ngân sách "Mua sắm thiết bị 2026").
  - `BudgetDepartment`: Quyết định **Ai được phép tiêu/sử dụng** ngân sách này (vd: Phòng Marketing và Phòng Sales cũng được phép tạo Tờ trình tiêu vào quỹ "Mua sắm thiết bị 2026" của Phòng IT).
- Đây là một yêu cầu rất thực tế ở mô hình ma trận (Matrix Organization) hoặc Shared Services. Mô hình hiện tại của chúng ta chỉ mới chặn ở cấp độ `BudgetOwner` (Sở hữu) mà chưa có cơ chế cấp quyền sử dụng (Usage ACL) chéo phòng ban.

**Giải pháp đề xuất:**
1. **Database Schema:** Tạo mới bảng `BudgetDepartment` (hoặc `BudgetUsageACL`) với các trường:
   - `PrimaryKey` (uuid)
   - `BudgetID` (uuid): FK tới quỹ Budget.
   - `DepartmentID` (uuid): FK tới bộ phận được cấp quyền.
   - `Active` (boolean): Trạng thái hoạt động (Mặc định: `true`).
   - `StartDate` (date): Ngày bắt đầu. Mặc định tự điền là ngày tạo.
   - `EndDate` (date): Ngày kết thúc. Mặc định tự điền là `2099-12-31`.
   - Các trường Audit tiêu chuẩn (`CreatedAt`, `UpdatedAt`, `CreatedBy`, `UpdatedBy`).
2. **Backend Logic & API:** 
   - Viết API CRUD để Admin cấu hình.
   - **Xử lý tự động (Trigger/Service Logic)**: Khi User chuyển trạng thái `Active` sang `false` (Ngưng hoạt động), hệ thống tự động cập nhật `EndDate` bằng ngày hiện tại.
3. **Validation Logic & Filter trên UI (Giao diện Tờ trình / Tạm ứng):**
   - Khi tạo Tờ trình (Request), màn hình sẽ có trường chọn "Bộ phận" (Department).
   - Danh sách "Kỳ Ngân sách" (BudgetPeriod) hiện ra để user chọn sẽ được **lọc (filter) tự động theo Bộ phận đang được chọn trên form**, KHÔNG phụ thuộc vào bộ phận của User đang đăng nhập.
   - Cơ chế filter: Lấy danh sách các quỹ Budget mà Bộ phận đó được cấp quyền sử dụng trong bảng `BudgetDepartment` (thỏa mãn `Active = true` và thời gian hiện tại nằm trong khoảng `StartDate`, `EndDate`).
   - Nếu qua vòng API Submit, backend cũng sẽ check lại tính hợp lệ của `BudgetPeriodID` và `DepartmentID` trên form theo đúng logic trên.

[YÊU CẦU DUYỆT]: User hãy đọc phương án trên và xác nhận "**[APPROVE] mục 1.5**" để Architect tiến hành chốt tài liệu và lập kế hoạch code.
