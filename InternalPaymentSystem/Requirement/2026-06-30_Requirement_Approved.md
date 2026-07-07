# Nhật ký Yêu cầu hệ thống đã Phê duyệt - Ngày 2026-06-30

## Phê duyệt: Phương án 1 (Loại bỏ khóa ngoại cứng ở bảng Lịch sử + Snapshot tên)

Người dùng đã duyệt **Phương án 1** để xử lý vấn đề xóa/sửa đổi Transition khi Workflow đang chạy mà không làm hỏng dữ liệu lịch sử phê duyệt.

### Chi tiết phương án được duyệt:
1. **Loại bỏ ràng buộc khóa ngoại cứng ở database:**
   - Bảng `WorkflowHistory` là bảng log (Audit Log), dữ liệu phải bất biến.
   - Loại bỏ ràng buộc khóa ngoại vật lý (`@ManyToOne` kèm `@JoinColumn` ở mức database) từ `WorkflowHistory.TransitionID` sang `WorkflowStatusTransition`. Trường `TransitionID` sẽ chỉ lưu chuỗi UUID tĩnh.
2. **Kỹ thuật Phi chuẩn hóa / Snapshot:**
   - Cập nhật cấu trúc bảng `WorkflowHistory` để lưu trực tiếp các trường thông tin tĩnh tại thời điểm thực hiện hành động: `TransitionName` (nvarchar), `FromStatusName` (nvarchar), `ToStatusName` (nvarchar).
   - Khi thực hiện bước chuyển trạng thái (trong `WorkflowEngineService.executeTransition`), hệ thống sẽ truy vấn các tên tương ứng và ghi trực tiếp (snapshot) vào dòng Log lịch sử.
   - Điều này đảm bảo lịch sử cũ vẫn hiển thị chính xác tên hành động/trạng thái tại thời điểm bấm nút, ngay cả khi cấu hình transition hoặc status đó bị sửa đổi hoặc xóa hoàn toàn sau này.

---

## Phê duyệt: Quy hoạch nơi chứa và tách riêng các Built-in Scripts (Post-functions/Validators gốc)

Người dùng đã duyệt phương án quy hoạch các built-in scripts viết cứng dưới NestJS như sau:

### Chi tiết phương án được duyệt:
1. **Quản lý tập trung trong thư mục riêng:**
   - Toàn bộ mã nguồn viết cứng (Hard-coded) của các Post-functions và Validators gốc dưới NestJS (như `BUDGET_HOLD`, `BUDGET_COMMIT`...) sẽ được tách biệt và gom chung trong một thư mục chuyên biệt dưới backend (ví dụ: `backend/src/modules/workflow/executors/`).
2. **Đăng ký hệ thống:**
   - Các chức năng built-in này sẽ được đăng ký tự động/tĩnh vào bảng `WorkflowScriptRegistry` kèm theo cờ cấm sửa xóa `IsSystem = true`.
3. **Tách biệt files độc lập (Strategy / Factory Pattern):**
   - Mỗi hàm built-in được viết thành một class riêng biệt implement một Interface chung (ví dụ: `WorkflowElementExecutor`), tuân thủ nguyên tắc đơn nhiệm (Single Responsibility Principle) giúp tối đa hóa khả năng bảo trì, mở rộng và viết unit tests.
4. **Giữ nguyên cơ chế Sandbox:**
   - Các script động tùy biến thêm của từng đơn vị vẫn chạy qua cơ chế sandbox `isolated-vm` thô như cũ.

---

## Phê duyệt: Viết validate kiểm tra ngân sách còn lại so với giao dịch

Người dùng đã phê duyệt triển khai tính năng Validator kiểm tra số dư ngân sách khả dụng còn lại của kỳ trước khi thực hiện bước chuyển trạng thái.

### Chi tiết phương án được duyệt:
1. **Nghiệp vụ chặn ngân sách (Available Budget Check):**
   - Công thức tính số dư khả dụng:
     $$\text{Available Budget} = \text{AllocatedAmount} - (\text{EncumberedAmount} + \text{ExpendedAmount})$$
   - Ném lỗi chặn cứng (`BadRequestException` kèm thông báo tiếng Việt trực quan) nếu số tiền yêu cầu của giao dịch lớn hơn số dư khả dụng của kỳ ngân sách đó.
2. **Quy hoạch mã nguồn Validators ở Backend:**
   - Tạo thư mục chuyên biệt `backend/src/modules/workflow/validators/`.
   - Tạo Interface chung `WorkflowElementValidator`.
   - Tạo Validator cụ thể `BudgetRemainingValidator` (`budget-remaining.validator.ts`) để thực hiện nghiệp vụ kiểm tra trên.
3. **Factory cho Validators:**
   - Tạo class `WorkflowValidatorFactory` (`workflow-validator.factory.ts`) sử dụng `ModuleRef` để phân giải động các class validator dựa trên mã code.
4. **Tích hợp vào Workflow Engine:**
   - Cập nhật `WorkflowEngineService.executeTransition` để tự động kích hoạt các Validators được cấu hình trong thuộc tính của Transition trước khi tiến hành chuyển trạng thái.
5. **Đăng ký registry hệ thống:**
   - Đăng ký `BUDGET_REMAINING_VALIDATOR` vào bảng `WorkflowScriptRegistry` dưới dạng `ScriptType = 'VALIDATOR'` và `IsSystem = true`.

