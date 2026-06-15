# BẢN ĐẶC TẢ CHI TIẾT MÔ HÌNH HỆ THỐNG (SYSTEM DETAILS)

Tài liệu này là bản mổ xẻ chi tiết (Deep-dive) toàn bộ mô hình dữ liệu dựa trên các Comment trong thiết kế CSDL `Budget_V4.ndm2`. Nó phân tích sâu sát đến từng dòng chảy dữ liệu (data flow) và giao dịch giữa các bảng.

---

## 1. KIẾN TRÚC WORKFLOW & PHÊ DUYỆT (STATE-BOUND APPROVAL ENGINE)

Đây là "Trái tim" điều hướng toàn bộ hệ thống. Mô hình này áp dụng nguyên lý **Decoupling (Tách biệt)** rất thông minh.

### 1.1. Workflow Engine (Cỗ máy Trạng thái)
Bao gồm các bảng: `Workflow`, `WorkflowStatus`, `Transition`, `WorkflowStatusTransition`, `TransitionCondition`, `TransitionValidator`, `TransitionFunction`.
- **Hoạt động giống Jira:** Quy trình được định nghĩa bằng các Node (`WorkflowStatus`) và Cạnh (`Transition`).
- **Condition & Validator:** Trước khi nhảy Status, hệ thống check điều kiện (User có quyền không? Dữ liệu đủ không?).
- **Post-Function (`TransitionFunction`):** Kích hoạt các hành động ngầm sau khi nhảy Status (ví dụ: `SendEmail`, `UpdateField`, hoặc `Hold_Budget`).

### 1.2. Approval Engine (Cỗ máy Quyết định)
Bao gồm các bảng: `ApprovalGroup`, `ApprovalGroupDetail`, `ApprovalTree`, `ApprovalDetail`, `ApprovalTransactionHistory`.
- **Cơ chế gắn kết (State-Bound):** Bảng `WorkflowStatus` có cột `ApprovalGroupID`. Khi một tờ trình rơi vào Status này, nó kích hoạt Nhóm phê duyệt tương ứng.
- **Cơ chế hoạt động bên trong:** Theo comment, `ApprovalGroupDetail` sẽ *"copy mặc định những Cây phê duyệt là luồng phê duyệt mặc định trong bảng ApprovalTree sang"*.
- Mỗi `ApprovalTree` có thể có nhiều người duyệt phân cấp theo `Priority` và `Limit`.
- **Vòng lặp phê duyệt ngầm:** Tờ trình đứng im ở 1 Status duy nhất. Approval Engine sẽ chạy vòng lặp, tạo bản ghi trong `ApprovalTransactionHistory` và lần lượt gọi người duyệt theo `Priority`.
- **Điều kiện lấy người duyệt:** Lấy tuần tự dựa vào `Priority`, so sánh số tiền của Transaction phải lớn hơn `Limit`, và ngày `EndDate` của người duyệt còn hiệu lực.

---

## 2. MÔ HÌNH QUẢN LÝ NGÂN SÁCH (BUDGETING ENGINE)

Khối này đóng vai trò "Sổ cái Kế toán Quản trị", kiểm soát toàn bộ dòng tiền trước khi nó được chi ra thực tế.

### 2.1. Thiết lập Nguồn tiền (Master Data)
- **`Period`**: Khai báo các kỳ (Quý 1, Vụ Hè Thu).
- **`Budget`**: Khai báo danh sách các Quỹ.
- **`BudgetPeriod`**: **BẢNG LÕI**. Sự giao thoa giữa Kỳ và Quỹ. Chứa `BudgetAmount` (Được cấp) và `BudgetAmountRemaining` (Còn lại).
- **`BudgetApprovalTree`**: Mapping Quỹ nào sẽ chạy theo Cây phê duyệt nào.

### 2.2. Kiểm soát Tiêu hao (Encumbrance Accounting)
- **`BudgetTransaction`**: Mọi biến động ngân sách đều ghi vào đây thay vì cộng trừ mù quáng. Bảng này có `Calculation` (+/-) và `Amount`.
- **Trạng thái giữ chỗ (`TransactionStatus`):** Có 3 trạng thái: `Pending` (Đang giữ chỗ chờ duyệt), `Committed` (Đã duyệt, trừ thật), `Cancelled` (Từ chối, hoàn tiền lại).
- **Liên kết:** Cột `ReferenceID` liên kết chặt chẽ dòng tiền này với Tờ trình (Request, Advance, Payment) gây ra biến động.

### 2.3. Điều chỉnh Ngân sách
- **`BudgetTransfer`**: Chuyển tiền giữa các `BudgetPeriod` khác nhau (Ví dụ: Từ Quỹ Marketing Q1 sang Quỹ IT Q1). Có ghi nhận nguồn (`Source`) và đích (`Destination`).
- **`BudgetChange`**: Bơm thêm hoặc giảm bớt tiền trực tiếp vào `BudgetPeriod` (Điều chỉnh kế hoạch).

---

## 3. CÁC GIAO DỊCH VẬN HÀNH (CORE TRANSACTIONS)

Hệ thống có 3 loại Giao dịch chính, tất cả đều kết nối với Workflow và Budget.

### 3.1. Mua sắm (Request & Purchase)
Bao gồm: `Request`, `RequestDetail`, `Purchase`, `PurchaseDetail`, `RequestTemplate`.
- Người dùng tạo `Request` từ đầu hoặc dùng `RequestTemplate`.
- Trong `RequestDetail`, người dùng chọn `Product` hoặc `Expense`. Mỗi dòng đều có Số tiền (`Amount`).
- `TotalAmount` của `Request` sẽ được kiểm tra với `BudgetAmountRemaining` của `BudgetPeriod` đã chọn.
- Khi được duyệt, nó có thể chuyển hóa thành Đơn đặt hàng (`Purchase`), có bảng trung gian `RequestDetailPurchase` để đối soát xem Request nào đẻ ra Purchase nào, số lượng còn lại (`QuantityRemaining`) là bao nhiêu.

### 3.2. Tạm ứng (Advance)
Bao gồm: `Advance`.
- Dùng khi nhân viên cần tiền trước. Chọn `BudgetPeriod` và `Department`.
- **Fields quan trọng:** `AdvanceAmount` (Số tiền xin ứng), `ClearingAmount` (Số tiền đã hoàn), `RemainingAmount` (Số dư chưa hoàn).
- **`ClearanceStatus`**: `Uncleared` / `Partially Cleared` / `Cleared`.
- Khi Advance được duyệt (`Committed`), tiền ngân sách bị trừ thật, và Nhân viên cầm tiền thật đi làm việc.

### 3.3. Thanh toán & Hoàn ứng (Payment & Advance Clearing)
Bao gồm: `Payment`, `PaymentDetail`, `AdvancePayment`.
- Chức năng Thanh toán thông thường (cho NCC hoặc thanh toán sau) hoạt động giống `Request`. Kế toán có quyền sửa lại số tiền qua cột `AccountantAmount` (so với `EmployeeAmount` ban đầu) trong `PaymentDetail`.
- **Nghiệp vụ Hoàn Ứng (Cực kỳ chặt chẽ):**
  - Trong `Payment`, nếu cờ `AdvanceClearingTransaction = 1` hoặc `IsAdvanceClearance = 1`, hệ thống hiểu đây là tờ phiếu dùng để trả lại / cấn trừ tiền đã tạm ứng.
  - Bảng **`AdvancePayment`** đóng vai trò giao cắt. Nó ghi nhận `AdvanceID` và `PaymentID`. 
  - Nó lưu lại `ClearingAmount` (Số tiền cấn trừ). Hệ thống sẽ tự động tính `CurrentRemainingAmount` (Số còn nợ trước khi cấn) và `NewRemainingAmount` (Số còn nợ sau khi cấn).
  - Quá trình này giúp Audit Trail (Sổ cái) cực kỳ minh bạch. Không bao giờ mất dấu dòng tiền ứng.

---

## 4. TỔNG KẾT VÒNG ĐỜI GIAO DỊCH 

Bất kỳ 1 Ticket nào (Advance/Payment/Request) khi khởi tạo đều chạy chung 1 vòng đời:

1. **Khởi tạo:** User nhập form, chọn Budget, Department. Hệ thống tự động lookup `BudgetApprovalTree` để tìm Cây phê duyệt.
2. **Submit:** Ticket đổi Status sang `Pending`. TransitionFunction kích hoạt Approval Engine và bắn ra 1 `BudgetTransaction` trạng thái `Pending` (Giữ tiền quỹ).
3. **Phê duyệt:** Approval Engine tự gọi vòng lặp ngầm ưu tiên theo `Priority` và `Limit`.
4. **Kế toán can thiệp:** (Với Payment) Kế toán check hóa đơn chứng từ (`AttachmentUrls`), sửa lại `AccountantAmount` nếu cần.
5. **Hoàn thành:** Trạng thái nhảy sang `Approved`. 
   - `BudgetTransaction` đổi sang `Committed` (Tiền chính thức ra khỏi quỹ).
   - Dữ liệu đẩy vào bảng `Transaction` tổng để sinh mã chứng từ.
   - Nếu là Hoàn ứng, bảng `AdvancePayment` được update.

Toàn bộ mô hình CSDL này tuân thủ khắt khe chuẩn mực **Kế toán Kép (Double-entry)** và **Tách biệt Trách nhiệm (Segregation of Duties)** của các ERP quốc tế.
