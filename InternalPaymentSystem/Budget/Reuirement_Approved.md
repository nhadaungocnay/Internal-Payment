# DANH SÁCH YÊU CẦU ĐÃ CHỐT: BUDGET MODULE
*Ngày chốt: 2026-06-18*

## 1. CẤU TRÚC RỔ TIỀN (ENCUMBRANCE ACCOUNTING)
**Mục tiêu:** Kiểm soát chặt chẽ ngân sách theo trạng thái thực tế, phân biệt rõ tiền đã chi khỏi công ty và tiền đang bị giam bởi các tờ trình chờ duyệt.
**Quyết định Kiến trúc:**
Thay vì chỉ dùng 2 cột (Cấp phát và Còn lại), bảng `BudgetPeriod` bắt buộc phải tách thành 3 rổ tiền (Buckets):
1. **`AllocatedAmount`:** Ngân sách được cấp ban đầu (Từ CFO nhập xuống).
2. **`EncumberedAmount`:** Ngân sách đang giữ chỗ (Tiền nằm trong các tờ trình đang trình ký, chưa xuất quỹ nhưng không ai khác được dùng).
3. **`ExpendedAmount`:** Ngân sách đã thực chi (Kế toán đã duyệt lệnh chi tiền thật).

*Công thức tính toán:* 
**Khả dụng (Available) = `AllocatedAmount` - `EncumberedAmount` - `ExpendedAmount`**

## 2. TRẠNG THÁI SỔ CÁI GIAO DỊCH (BUDGET TRANSACTION STATUS)
**Mục tiêu:** Lưu vết minh bạch trạng thái của từng dòng tiền, hỗ trợ cơ chế Rollback (hoàn tiền) dễ dàng khi tờ trình bị từ chối.
**Quyết định Kiến trúc:**
Bảng `BudgetTransaction` (Sổ cái) không chỉ lưu số tiền (+/-) mà phải gắn thêm cột `Status`. Vòng đời của 1 dòng tiền chạy như sau:
- Tờ trình tạo mới -> Sinh ra Transaction trạng thái **HOLD** (Hệ thống tự động cộng số tiền này vào cột `EncumberedAmount` của bảng BudgetPeriod).
- Tờ trình duyệt xong / Kế toán chi tiền -> Transaction chuyển từ HOLD sang **COMMITTED** (Hệ thống trừ tiền ở `EncumberedAmount` và cộng sang `ExpendedAmount`).
- Tờ trình bị Từ chối (Reject) -> Transaction chuyển từ HOLD sang **CANCELLED** (Hệ thống hoàn trả lại tiền: Trừ `EncumberedAmount`).

## 3. QUẢN LÝ QUYỀN SỞ HỮU NGÂN SÁCH ĐA CHIỀU (HYBRID SCD)
**Mục tiêu:** Cho phép phòng ban, bộ phận hoặc luồng duyệt (Owner) quản lý ngân sách có thể sáp nhập, luân chuyển theo thời gian mà không làm sai lệch báo cáo quá khứ (Slowly Changing Dimensions) và không gây nặng DB.
**Quyết định Kiến trúc (Kết hợp SCD Type 2 & Type 4):**
- **Tầng Master Data:** Tạo bảng `BudgetOwner` (Gồm: `ID`, `BudgetID`, `DepartmentID`, `StartDate`, `EndDate`). Bảng này quản lý lịch sử "Ai làm chủ cái quỹ nào vào khoảng thời gian nào". (Lưu ý: `ApprovalTreeID` đã được chuyển sang `BudgetApprovalTree`).
- **Tầng Transaction (Ledger):** Khi Tờ trình được Submit, hệ thống dò tìm `BudgetOwner` có hiệu lực tại thời điểm đó (Dựa vào ngày Submit nằm trong khoảng `StartDate` và `EndDate`). Sau đó, tóm lấy `ID` của dòng `BudgetOwner` đó và lưu cứng vào cột **`BudgetOwnerID`** của bảng Sổ cái `BudgetTransaction`.
- **Lợi ích:** Lưu `BudgetOwnerID` vào Transaction chính là việc "Chụp ảnh" (Snapshot) chính xác Surrogate Key của cấu hình tổ chức lúc đó. Dù tương lai có thay đổi phòng ban, dữ liệu quá khứ vẫn trỏ đúng về bản ghi `BudgetOwner` cũ. Báo cáo chạy siêu nhanh và chính xác 100%.

## 4. MÔ HÌNH DỊCH VỤ TẬP TRUNG (SHARED SERVICE) & PHÂN QUYỀN SỬ DỤNG NGÂN SÁCH
**Mục tiêu:** Xử lý bài toán tác nghiệp chéo, ví dụ: Phòng Nhân sự (Người thao tác) được quyền sử dụng Quỹ Lương của Phòng Marketing (Chủ sở hữu) và tự động chạy theo Cây phê duyệt lương MKT. Tách bạch hoàn toàn 3 khái niệm: Tiền của ai (Owner) - Ai được xài (Executor) - Duyệt thế nào (Router).

**Quyết định Kiến trúc:**
1. **Bảng `BudgetApprovalTree` (ACL & Routing):** 
   Được sử dụng như một Bảng Phân Quyền Truy Cập. Bảng này map 3 cột: `BudgetID` <-> `ExecutingDepartmentID` <-> `ApprovalTreeID`.
   - *Bảo mật:* Khi làm tờ trình, hệ thống chỉ hiển thị những Quỹ được map với Phòng ban hiện tại của nhân viên.
   - *Định tuyến:* Chọn quỹ xong, hệ thống tự động bốc `ApprovalTreeID` tương ứng để chạy luồng duyệt, user không cần cấu hình thêm.

2. **Bảng Sổ cái `BudgetTransaction` (Tối ưu Chuẩn hóa ngược - Denormalization):**
   Để báo cáo siêu tốc, bảng Sổ cái sẽ được "chuẩn hóa ngược" bằng cách ghi nhận đồng thời 2 thực thể tổ chức:
   - **`BudgetOwnerID`:** Lấy từ bảng `BudgetOwner` tại thời điểm Submit (như Mục 3). Phục vụ báo cáo chi phí P&L cho CFO (Biết tiền này của phòng nào).
   - **`ExecutingDepartmentID`:** Lấy ID phòng ban của người trực tiếp tạo tờ trình và ghi cứng vào Sổ cái. Phục vụ truy vết và kiểm toán (Biết ai là người xài tiền). Việc ghi thẳng vào Sổ cái giúp triệt tiêu hoàn toàn lệnh `JOIN` phức tạp sang bảng `Request`.

## 5. THIẾT LẬP SỔ CÁI CHI PHÍ (EXPENSE LEDGER - EXPENSE TRANSACTION)
**Mục tiêu:** Tạo ra một "Sổ cái chi tiết" (Fact Table) đóng vai trò là "Phễu hứng" mọi dữ liệu chi phí từ tất cả các phân hệ (Thanh toán, Quyết toán, v.v.), giúp báo cáo P&L nhanh chóng và chính xác mà không cần JOIN dữ liệu phức tạp.
**Quyết định Kiến trúc:**
1. **Thiết kế Cấu trúc (Full Denormalization):** 
   - Để báo cáo siêu tốc, bảng `ExpenseTransaction` sẽ lưu đầy đủ cả 3 cấp độ của cây phân tích chi phí: `ExpenseID` (Mã gốc), `ExpenseSubCategoryID`, `ExpenseCategoryID`.
   - Lưu trữ các khóa định danh quan trọng: `BudgetOwnerID` (Để map với Sổ ngân sách), `ExecutingDepartmentID` (Người xài tiền), và các thông tin chi tiết (Amount, Date, Trạng thái).
2. **Logic Ghi Sổ (Accounting Principles):**
   - **Thanh toán trực tiếp & Quyết toán (Claim):** Ghi nhận vào Sổ cái chi phí ngay khi được duyệt.
   - **Tạm ứng (Advance):** TUYỆT ĐỐI KHÔNG ghi nhận chi phí (Chỉ trừ ngân sách), vì tạm ứng là công nợ, chưa phát sinh chi phí thực tế.
3. **Cơ chế Sửa sai (Reversal):**
   - Không được phép dùng lệnh DELETE để xóa dữ liệu đã ghi sổ. Khi hủy/điều chỉnh, hệ thống bắt buộc tự động sinh ra "Bút toán đảo" (Reversal Entry) với số tiền mang dấu Âm để bù trừ và lưu lại lịch sử Audit.

## 6. ĐIỀU CHỈNH VÀ ĐIỀU CHUYỂN NGÂN SÁCH (TRANSFER & CHANGE)
**Mục tiêu:** Cung cấp công cụ linh hoạt để điều tiết dòng tiền giữa các quỹ/hạng mục khi có biến động, nhưng vẫn đảm bảo tính minh bạch và dấu vết kiểm toán khắt khe nhất.
**Quyết định Kiến trúc:**
1. **`BudgetTransferDetail` (Điều chuyển siêu linh hoạt):** 
   - Cho phép điều chuyển chéo ở cấp độ sâu nhất (Hạng mục chi phí). Cấu trúc lưu trữ: `FromBudgetPeriodID`, `FromExpenseID`, `Amount`, `ToBudgetPeriodID`, `ToExpenseID`. 
   - Không lưu cột "Số tiền nhận" ở chứng từ gốc để tránh dư thừa, báo cáo sẽ tự động lấy từ Sổ cái.
2. **`BudgetChangeDetail` (Điều chỉnh hạn mức):**
   - Phân loại 2 nghiệp vụ: *Điều chỉnh ngân sách* (Tăng/giảm do biến động khách quan) và *Điều chỉnh kế hoạch* (Tăng cường quỹ cho chiến dịch). Cả hai đều tác động trực tiếp lên cột `AllocatedAmount`.
3. **Kiểm soát bằng Workflow & Bút toán kép:**
   - Mọi phiếu Transfer/Change phải đi qua Cây Phê Duyệt. Số dư ngân sách ĐÓNG BĂNG, không suy suyển khi phiếu đang ở trạng thái DRAFT/PENDING.
   - Chỉ khi đạt trạng thái APPROVED, Trigger mới chẻ giao dịch này thành **2 dòng bút toán đối ứng** ném vào Sổ ngân sách `BudgetTransaction` (Dòng âm cho bên giao, dòng dương cho bên nhận) để tạo ra Báo cáo "Trong suốt như pha lê".

## 7. CẤU HÌNH KIỂM SOÁT VƯỢT NGÂN SÁCH (OVER-BUDGET POLICY)
**Mục tiêu:** Cung cấp cơ chế linh hoạt để xử lý các tờ trình vượt ngân sách khả dụng, tách biệt hoàn toàn Logic Kế toán khỏi Logic của Workflow Engine.
**Quyết định Kiến trúc (Mô hình Kế thừa Cấu hình):**
1. **Cấu hình tại Tầng Dữ liệu (Budget -> BudgetPeriod):**
   - **Bảng `Budget` (Gốc):** Chứa 2 trường mặc định `DefaultBudgetManagerID` và `DefaultOverBudgetPolicy`.
   - **Bảng `BudgetPeriod` (Kỳ thực tế):** Khi tạo mới, tự động copy cấu hình từ gốc xuống thành `BudgetManagerID` và `OverBudgetPolicy`. Cho phép sửa lại để ghi đè (Override) cho từng kỳ cụ thể.
2. **Chi tiết 3 Mức độ Chính sách:**
   - `HARD_BLOCK`: Khóa cứng (Tiêu lố 1 đồng cũng báo lỗi, tờ trình bị chặn đứng).
   - `REQUIRE_MANAGER_APPROVAL`: Cho qua, nhưng tự động bẻ lái luồng duyệt sang cho người `BudgetManagerID` của kỳ đó duyệt.
   - `ALLOW_ALL`: Cho qua luôn (Không chặn luồng), nhưng tự động gửi Email/App Notification cảnh báo đến `BudgetManagerID`.
3. **Cơ chế Thực thi (Dynamic Workflow Script):**
   - Logic kiểm tra và chặn tờ trình KHÔNG code cứng trong Backend, mà được viết bằng Script động lưu tại bảng `WorkflowScriptRegistry`. Khi người dùng ấn "Trình duyệt", Validator Script sẽ đọc cấu hình của Quỹ để quyết định Báo lỗi, Định tuyến, hoặc Gửi thông báo.
