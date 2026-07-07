# YÊU CẦU CHI TIẾT PHASE 3: MODULE WORKFLOW & APPROVAL ENGINE
*Author: Business Analyst Persona*
*Dự án: Internal Payment System (New Version)*
*Cập nhật: Dựa trên Database Schema v2.1 và Thiết kế Jira-style Workflow*

## 1. TỔNG QUAN MODULE
Module cốt lõi và phức tạp nhất của dự án. Hệ thống Thanh toán Nội bộ sử dụng kiến trúc **Hybrid Approval Engine (Động cơ phê duyệt lai)** kết hợp sức mạnh của:
1. **State Machine Workflow (Máy trạng thái luồng):** Quản lý vòng đời tờ trình (Draft -> Pending -> Approved -> Paid) thông qua các Trạng thái (Status) và Đường nối (Transition).
2. **Approval Tree (Cây phê duyệt cấu trúc bậc thang):** Tự động rẽ nhánh người duyệt dựa trên Số tiền (Limit) và Chức vụ (Position), được móc nối thông qua Trạng thái của Quy trình.
3. **Từ Điển Properties & Script Registry (Mới bổ sung):** Cung cấp khả năng khai báo mã động (Post-functions, Validators) dạng Jira-style gắn trực tiếp vào Workflow.

---

## 2. PHÂN TÍCH YÊU CẦU CHỨC NĂNG (FUNCTIONAL REQUIREMENTS)

### 2.1. Trạng thái Quy trình (Workflow State Machine)
**1. Mô tả:**
Vòng đời của một giao dịch (`Transaction`) được điều khiển bởi bảng `Workflow`.
- Bảng `Status`: Quản lý danh mục các trạng thái tổng quát (Điểm dừng).
- Bảng `WorkflowStatus` & `WorkflowStatusTransition`: Vẽ ra bản đồ State Machine cho một Workflow cụ thể (Định nghĩa các Điểm dừng và Các mũi tên nối).

**2. Từ điển Properties (SystemPropertyDictionary):**
Cung cấp khả năng cấu hình siêu linh hoạt (Jira-style) thông qua JSON. Hệ thống chia làm 2 loại Properties:
- **`WorkflowStatus.PropertiesJSON` (Thuộc tính Trạng thái):** Quản lý hành vi khi tờ trình đang đứng im tại trạng thái đó. 
  - *Ví dụ:* `{"ui.editable": false}` (Khóa form không cho sửa). `{"routing.mode": "ACCOUNTING_DISPATCH"}` (Kích hoạt bộ chia bài Kế toán).
- **`WorkflowStatusTransition.PropertiesJSON` (Thuộc tính Nút bấm / Đường đi):** Quản lý hành vi khi User bấm nút chuyển trạng thái. Hỗ trợ cấu trúc lồng nhau (Nested JSON) để kết hợp các điều kiện Logic (AND / OR).

**3. Động cơ Script Động (WorkflowScriptRegistry):**
Cho phép Kỹ sư lập trình các đoạn mã JS/TS lưu vào CSDL dưới dạng string. Các đoạn mã này được khai báo vào `PropertiesJSON` của `WorkflowStatusTransition` và kích hoạt khi Tờ trình chuyển trạng thái:
- **Conditions (Điều kiện):** Trả về True/False (VD: Ngân sách còn dư mới cho hiện nút Trình duyệt).
- **Validators (Xác thực):** Nếu False thì throw Exception, chặn chuyển trạng thái (VD: Thiếu hóa đơn đính kèm).
- **Post-functions (Hậu kiểm):** Chạy ngầm sau khi chuyển trạng thái thành công (VD: `RESERVE_BUDGET` - tự động giữ chỗ ngân sách).

### 2.2. Cơ chế Định tuyến Property-Driven (Property-Driven Routing)
Hệ thống KHÔNG dùng các cột đóng cứng (Hardcode) hay các bảng trung gian lằng nhằng (`ApprovalGroup`, `ApprovalMapping`). Mọi hướng đi của Cây phê duyệt được điều khiển bởi **Property-Driven Architecture** (Kiến trúc theo Thuộc tính).

**1. Định tuyến bằng Properties:**
Bảng `WorkflowStatus` chỉ lưu Tên trạng thái và một cột `PropertiesJSON`.
- Nếu `PropertiesJSON` chứa `{"routing.mode": "APPROVAL_TREE"}`: Engine sẽ kích hoạt Cây phê duyệt phân cấp. Nó lôi `ApprovalTreeId` có sẵn trong Tờ trình (từ lúc tạo) để chạy.
- Nếu `PropertiesJSON` chứa `{"routing.mode": "ACCOUNTING_DISPATCH"}`: Engine kích hoạt luồng Kế toán. Bỏ qua Cây phê duyệt, nhắm thẳng vào bảng `AccountingApprovalCategory` để bốc người duyệt.

**2. Cơ chế Thứ tự duyệt & Duyệt song song (Priority & ApprovalType):**
- Bảng `ApprovalDetail` định nghĩa các nhánh (steps) của cây. Gồm ai duyệt (`ApproverID`/`PositionID`), ưu tiên duyệt trước hay sau (`Priority`), hạn mức (`Limit`), và cơ chế duyệt (`ApprovalType`).
- **ApprovalType (ANY vs ALL):**
  - `ANY`: Tại cùng một Priority, nếu có nhiều người, chỉ cần 1 người ký là luồng chạy tiếp.
  - `ALL`: Tại cùng một Priority, tất cả mọi người đều phải ký thì mới qua bước tiếp theo (Giải quyết triệt để bài toán **Duyệt song song - Parallel Approval**).
- **Thuật toán tìm người duyệt:**
  - Bước 1: Lôi `ApprovalTree` dựa vào Workflow Status.
  - Bước 2: Tìm các `ApprovalDetail` thỏa mãn `Limit > TotalAmount` ở mức `Priority` thấp nhất tiếp theo.
  - Bước 3: Gán danh sách Approvers này vào Tờ trình. (Nếu `ApprovalType = ALL`, tất cả đều nhận được thông báo duyệt).

**3. Ủy Quyền Phê Duyệt (Delegation / Out of Office):**
Đây là tính năng sinh tồn của hệ thống. Quản lý bởi bảng `ApprovalDelegation`.
- Khi sếp đi vắng, sếp tạo record ủy quyền cho nhân viên cấp dưới (từ ngày A đến ngày B).
- Thuật toán ở Bước 3 sẽ tự động rà soát bảng `ApprovalDelegation`. Nếu thấy `ApproverID` đang có lệnh ủy quyền hợp lệ, hệ thống tự động đổi người nhận thông báo thành `DelegateeID`.
- Trên Audit Log vẫn lưu vết: "Người duyệt thực tế: Nguyễn Văn B (Duyệt thay cho Trần Văn A)".

**4. Vượt hạn mức (Limit Bypass) trên Cây Phê Duyệt:**
Nếu Tờ trình là 5 triệu. Trưởng phòng có Limit 2 triệu. Giám đốc có Limit 10 triệu.
- Bước 1: Trưởng phòng phải duyệt trước (Vì Priority nhỏ hơn, dù Limit 2M < 5M không đủ quyền chốt phiếu).
- Bước 2: Trưởng phòng duyệt xong. Hệ thống tự nhảy lên Giám đốc (Limit 10M > 5M). Giám đốc duyệt -> Luồng hoàn thành.

**5. Quyền Bypass Vượt Cấp (Super Approvers):**
Giải quyết bài toán Project Manager hoặc Kế toán trưởng muốn nhảy vào duyệt ngay lập tức mà không cần chờ luồng Kế toán viên.
- Hệ thống duy trì một danh sách `Super Approvers` (Quản lý tại Config của Module Payment).
- Khi User truy cập Tờ trình, hệ thống kiểm tra ngầm: Nếu User thuộc danh sách Super Approvers -> Tự động hiển thị nút **[Duyệt Nhanh - Bypass]**. Bấm nút này sẽ chốt phiếu và bỏ qua tất cả các bước chờ duyệt khác.

### 2.3. Transition Screens (Màn hình chuyển tiếp)
**1. Mô tả nghiệp vụ:**
Trong quá trình xử lý, hệ thống cần thu thập thêm dữ liệu chuyên biệt khi chuyển trạng thái (Ví dụ: Nhập lý do từ chối, nhập mã số thuế).
Hệ thống sử dụng cơ chế **Transition Screens tĩnh** để thay thế cho Dynamic Form phức tạp.

**2. Giải pháp Kỹ thuật:**
- **Dưới Database:** Bảng `WorkflowStatusTransition` có chứa cột `ScreenCode` (Mã màn hình). Admin trên giao diện chỉ cấu hình mapping nút bấm Transition với `ScreenCode` nào (VD: `REJECT_SCREEN`, `TAX_SCREEN`).
- **Trên Frontend:** Khi Enduser bấm vào Transition có `ScreenCode`, Next.js sẽ bật Component Modal tương ứng đã được Dev code cứng và kiểm soát dữ liệu bằng TypeScript.
- **Dưới Backend:** Các mã Script trong `WorkflowScriptRegistry` (Validators, Post-functions) sẽ bắt Payload từ Modal này, kiểm tra và xử lý nghiệp vụ.

### 2.4. Lịch sử Duyệt (Audit Log & Transaction History)
- Mọi hành vi Approve, Reject, Delegate (Ủy quyền), Comment đều phải ghi lại vào `ApprovalTransactionHistory` và `WorkflowHistory`.
- Dữ liệu này không bao giờ được xóa (Immutable), phục vụ kiểm toán.

---

## 3. THIẾT KẾ UX/UI

**1. Màn hình Cấu hình Workflow (Admin):**
- Giao diện dạng Flowchart/Bảng để nối các Node (Status) và Edge (Transition).
- Cửa sổ Pop-up khi click vào Status/Transition để cấu hình `Properties` (chọn từ list có sẵn trong `SystemPropertyDictionary`) và gắn `Scripts` (chọn từ `WorkflowScriptRegistry`).

**2. Màn hình Cấu hình Cây Phê Duyệt:**
- Sử dụng UI kéo thả (Drag and Drop). Cấp duyệt số 1 (Priority nhỏ) nằm trên cùng.
- Tại mỗi cấp duyệt, Form cho phép chọn Nhân viên hoặc Chức vụ, nhập Hạn mức tối đa (`Limit`).

**3. Màn hình Inbox (Việc cần duyệt của tôi):**
- Dạng Kanban Board hoặc List hiển thị toàn bộ Tờ trình (Request, Advance, Payment) đang chờ tài khoản hiện tại phê duyệt.
- Tích hợp tính năng "Duyệt nhanh hàng loạt" (Bulk Approve).

## 4. API ENDPOINTS CHÍNH
- `GET /api/v1/approval/inbox` -> Trả về danh sách việc cần duyệt cho Current User.
- `POST /api/v1/approval/:transactionId/approve` -> Payload `{ comment }`. Kích hoạt luồng chạy script Post-function và tính toán người duyệt tiếp theo.
- `POST /api/v1/approval/:transactionId/reject` -> Payload `{ reason }`. Từ chối phiếu.
- `POST /api/v1/workflow/registry/execute-test` -> API ẩn cho Admin test sandbox mã JS trước khi lưu vào DB.
