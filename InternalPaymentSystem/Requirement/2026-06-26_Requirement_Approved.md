# Các Mục Đã Duyệt (Approved) - Ngày 2026-06-26

## 4. Giải đáp thắc mắc: Lỗi không hiển thị Giao dịch khi Điều chuyển Ngân sách
**Câu hỏi:** *Trường hợp tôi tạo 1 Chuyển ngân sách mới nhưng không thấy số bên transactiontype nhảy + thêm và ko thấy 1 transaction mới tạo ra ?*

**Phân tích nguyên nhân:**
- Chức năng Điều chuyển ngân sách (`Budget Transfer`) được phát triển ở **Phase 2 (Version 1.0.33)**.
- Trong khi đó, hệ thống Node Giao dịch trung tâm (Transaction DAG & Sinh mã tự động) lại được xây dựng ở **Phase 3 (Version 1.0.34)**.
- Vì Module `Budget Transfer` ra đời trước, nên nó đang được lưu độc lập vào bảng riêng `budget_transfer`, và chưa gọi vào hàm `TransactionService.createNode()` của Phase 3. Đây là nguyên nhân khiến mã giao dịch (TransactionSEQ) không nhảy và hệ thống không nhận diện đó là một "Transaction Node" chính thức trên đồ thị.

**Kế hoạch khắc phục đề xuất:**
Cần thực hiện **Refactoring (Tái cấu trúc)** service `BudgetTransferService` ở các Version kế tiếp:
1. Khi bấm tạo Điều chuyển ngân sách, gọi `TransactionService.createNode()` để khởi tạo 1 Giao dịch gốc (lấy mã SEQ chuẩn và vào luồng đồ thị DAG).
2. Lưu ID của Transaction đó vào bảng `budget_transfer` để liên kết, hoặc chuyển toàn bộ Data vào cơ chế `TransactionProperty`.
3. Thay vì tự quản lý Status, chuyển việc Duyệt/Từ chối ngân sách qua `WorkflowEngineService`.

## 5. Kết nối Hệ thống Động: Mapping Transaction Type và Target Database
**Nhu cầu/Vấn đề:** *Làm sao để cấu hình (Setting) được TransactionType nào sẽ chạy xuống Database (Table) nào? (Ví dụ: Type "Chuyển ngân sách" thì lưu data chi tiết xuống bảng `budget_transfer`).*

**Phân tích Kiến trúc:**
Đúng như chúng ta đã từng trao đổi, để hệ thống thực sự "Động" (Dynamic), core `Transaction` chỉ lưu các thông tin dùng chung (Mã số, Trạng thái, Người tạo). Các thông tin nghiệp vụ chi tiết (Payload) phải được rẽ nhánh lưu vào các bảng nghiệp vụ tương ứng.
Hiện tại bảng cấu hình `TransactionType` **chưa có** trường dữ liệu nào để định tuyến (Routing) việc này.

**Đề xuất Thiết kế (Solution Design):**
Để giải quyết bài toán này, chúng ta cần bổ sung thêm các cấu hình vào bảng `TransactionType` (và giao diện Setting tương ứng):
1. Thêm trường `TargetEntity` (hoặc `TargetTable`): Tên của Bảng/Entity nghiệp vụ sẽ hứng dữ liệu (Ví dụ: `BudgetTransfer`, `PaymentRequest`).
2. Thêm trường `PayloadSchema` (Tùy chọn): JSON Schema định nghĩa cấu trúc dữ liệu để Frontend có thể tự động Render Dynamic Form.
3. **Tại Backend (Transaction Controller/Service):** Khi nhận API tạo giao dịch, hệ thống sẽ:
   - Bước 1: Gọi `createNode` lưu Data chung vào bảng `transaction`.
   - Bước 2: Đọc cấu hình `TargetEntity` từ `TransactionType`.
   - Bước 3: Dùng `EntityManager` (Dynamic Repository) hoặc một Factory Pattern để lưu tiếp phần `payload` vào bảng nghiệp vụ đích, đồng thời gán khóa ngoại `TransactionID` nối về giao dịch gốc.

## 6. Điều chỉnh định dạng mã giao dịch (SEQ)
**Yêu cầu:** Không cần sử dụng phần padding số 0 (ví dụ: `TRANSFER-00001`). Thay vào đó, mã giao dịch chỉ cần nối trực tiếp với số thứ tự tăng dần. Ví dụ: `TRANSFER-1`, `TRANSFER-2`.
**Phân tích & Hướng xử lý:**
- Cần điều chỉnh logic hàm sinh mã trong `SeqGeneratorService` của Backend.
- Sửa lại bước padding `.padStart(5, '0')` thành nối chuỗi trực tiếp.

## 7. Tích hợp Giao diện (UI) giữa Budget Transfer và Transaction Node
**Yêu cầu:** 
- Trên giao diện danh sách Điều chuyển ngân sách (Budget Transfer List), cần hiển thị thêm cột "Trạng thái" (Status) lấy từ Giao dịch tổng thể (Transaction Node) thay vì trạng thái cũ của Budget.
- Trong phần chi tiết của đơn Điều chuyển, người dùng có thể ấn xem luồng duyệt (Workflow) và Lịch sử thao tác (History) tương tự như ở các module/chức năng giao dịch chung khác.
**Phân tích & Hướng xử lý:**
- API Danh sách Budget Transfer cần fetch hoặc populate dữ liệu từ Node Giao dịch (`TransactionNodeID`) liên kết.
- Frontend cần tích hợp các component `TransactionGraph` / `TransactionWorkflow` / `AuditLog` vào trong trang chi tiết Điều chuyển ngân sách (`/budget/transfers/[id]`).

## 8. Nâng cấp Giao diện Workflow Engine (Designer) sử dụng dữ liệu thực
**Nhu cầu/Vấn đề:** Người dùng phản ánh Giao diện Workflow Engine (màn hình kéo thả đồ thị Designer) hiện tại vẫn đang sử dụng dữ liệu giả (mockup data) như `MOCK_RULES`, `initialNodes`, `initialEdges` thay vì đọc cấu hình thực tế từ Database.
**Phân tích & Hướng xử lý:**
- **Backend:** Cung cấp đầy đủ cụm API (`GET`, `POST`, `PUT`) để lấy cấu hình Workflow chi tiết (gồm danh sách Status, danh sách Transition, chi tiết Properties/Conditions) và lưu cấu hình từ Frontend đẩy xuống.
- **Frontend:** Tại màn hình `DesignerClient.tsx`, gỡ bỏ các biến tĩnh (mock), bổ sung `useEffect` gọi API để load sơ đồ ban đầu. Đồng thời kết nối nút "Lưu (Save)" để đẩy mảng Nodes/Edges về lại cấu trúc JSON lưu vào bảng `Workflow` hoặc `WorkflowStatusTransition`.

## 10. Liên kết Dữ liệu Status và Script vào Workflow Designer
**Nhu cầu/Vấn đề:** 
1. Danh sách Trạng thái (Status) ở Sidebar bên trái của Workflow Designer vẫn đang hiển thị dữ liệu cứng thay vì load từ Database (bảng `Status`). 
2. Nút `+ Add status` ở góc trên của Designer chưa có chức năng.
3. Phần thuộc tính của các luồng chuyển (Transition/Edge) đang hiển thị các Rules (Conditions, Validators) dạng mockup tĩnh. Người dùng chưa thể chọn và gán các Script thực tế từ `WorkflowScriptRegistry` vào Transition.

**Phân tích & Hướng xử lý:**
- **Frontend (`DesignerClient.tsx`):**
  - Bổ sung `useEffect` để fetch danh sách các Status từ API (`GET /v1/workflows-crud/status`) và hiển thị ở Sidebar. Tích hợp form tạo nhanh cho nút `+ Add status`.
  - Fetch danh sách Script từ API (`GET /v1/workflows-crud/scripts`).
  - Tại bảng cấu hình Transition (khi click vào một đường nối - Edge), thay thế các dòng text tĩnh bằng giao diện cho phép:
    - Chọn thêm một `Condition` mới từ danh sách Script (lọc các script có Type là `CONDITION`).
    - Chọn thêm một `Validator` mới (lọc các script Type `VALIDATOR`).
    - Chọn thêm một `Post-function` mới (lọc các script Type `POST_FUNCTION`).
  - Dữ liệu gán vào Transition sẽ được lưu vào thuộc tính của Edge (ví dụ: `edge.data.conditions`, `edge.data.validators`) và sau đó lưu xuống DB khi bấm "Save Workflow".


## 12. Tính năng Nối lại đường nối (Reconnect Edge / Dời Transition)
**Nhu cầu/Vấn đề:** 
Người dùng muốn có thể "cầm" một đầu của đường nối (Transition) đang kết nối giữa 2 trạng thái (VD: Open -> Done) và kéo sang kết nối với một trạng thái khác (VD: Approved -> Done) mà không cần phải xóa đường nối cũ đi vẽ lại đường mới.

**Phân tích & Hướng xử lý:**
- **Thực trạng hiện tại:** Thư viện `React Flow` đang sử dụng (phiên bản `@xyflow/react` v12.11) có hỗ trợ sẵn tính năng **Reconnect Edge** (cho phép kéo đầu nối thả vào Node khác). Tuy nhiên, trên màn hình `DesignerClient.tsx` hiện tại chưa cấu hình bật tính năng này lên.
- **Giải pháp đề xuất:**
  - Import hàm `reconnectEdge` từ `@xyflow/react`.
  - Bổ sung hàm `onReconnect` vào cấu hình `<ReactFlow>` để bắt sự kiện khi người dùng kéo thả đầu nối.
  - Sau khi người dùng thả chuột ở Node mới, Transition sẽ tự động cập nhật lại `source` hoặc `target` tương ứng, giữ nguyên được ID và các điều kiện/validators bên trong (không bị sinh ID mới, giúp không bị mất lịch sử hay lỗi dữ liệu).

*(Vui lòng phản hồi `[APPROVE] mục 12` để tôi tiến hành lập bản kế hoạch [PLAN] và Code bật tính năng dời Transition này lên nhé)*

## 13. Cải tiến Modal "Add Status" (Thêm trạng thái) giống Jira
**Nhu cầu/Vấn đề:** 
Hiện tại nút "Add Status" chỉ dùng để tạo Trạng thái mới lưu vào CSDL (rồi nó hiện ra ở sidebar để kéo thả). Người dùng muốn modal này tiện lợi hơn, y hệt Jira:
1. **Add existing status:** Chọn 1 trạng thái đã có sẵn từ danh sách và đưa thẳng lên lưới vẽ (Canvas) mà không cần thao tác kéo thả.
2. **Create new status:** Nhập tên trạng thái mới, hệ thống sẽ vừa tạo mới vào danh sách, vừa tự động đưa luôn lên lưới vẽ (Canvas).

**Phân tích & Hướng xử lý:**
- Sửa lại giao diện Modal "Create Status" hiện tại trong `DesignerClient.tsx` thành dạng Tabs (hoặc Select Option 2 chế độ).
- Chế độ 1 (Add existing): Hiển thị `Select` list gồm các `statusList` hiện có. Khi ấn Add, gọi hàm `setNodes` để thả Node đó vào giữa màn hình.
- Chế độ 2 (Create new): Giữ nguyên form nhập Tên trạng thái. Khi ấn Add, sau khi gọi API POST tạo Status thành công, lấy thông tin trả về và gọi `setNodes` để thả Node mới vào giữa màn hình.

*(Vui lòng phản hồi `[APPROVE] mục 13` để tôi gộp chung vào kế hoạch [PLAN] và xử lý đồng loạt luôn nhé)*

## 14. Cải tiến Panel thuộc tính của Transition: Thay đổi Nguồn/Đích (Path) & "Dùng chung" Transition
**Nhu cầu/Vấn đề:** 
Người dùng muốn trong cửa sổ thuộc tính của Transition (bên phải) có thêm mục **Path** giống Jira, bao gồm:
- **From statuses (Nhiều lựa chọn - Multi-select):** Cho phép một Transition có thể xuất phát từ nhiều Trạng thái khác nhau nhưng đi về cùng một đích (To Status). Đây gọi là tính năng "Shared Transition" (Dùng chung bộ quy tắc).
- **To status (Một lựa chọn - Single-select):** Cho phép đổi đích đến của Transition ngay trong panel thay vì chỉ kéo thả.

**Phân tích & Hướng xử lý:**
- **Về mặt UI (React Flow):** Thêm 2 dropdown `From statuses` và `To status` vào Panel Properties của Transition.
- **Về tính năng Đổi Đích (To status):** Khi người dùng đổi `To status` trong dropdown, hệ thống sẽ chạy hàm `updateEdge` của React Flow để nối lại đầu đích của mũi tên (tương đương với việc kéo thả Reconnect Edge ở mục 12).
- **Về tính năng Dùng chung Transition (Multiple From statuses):** 
  - Do cấu trúc DB hiện tại mỗi Transition chỉ lưu 1 cặp `FromStatusID` -> `ToStatusID`.
  - Khi người dùng chọn nhiều `From statuses` trong dropdown, trên giao diện bản vẽ (Canvas) sẽ tự động sinh ra **nhiều đường nối (Edges)** đi từ các Nguồn đó hội tụ về cùng 1 Đích. 
  - Các đường nối này sẽ **chia sẻ chung** Tên (Name), Conditions, Validators, Post-functions. Nếu người dùng sửa Rule của 1 đường, các đường "anh em" dùng chung tên & đích đến cũng sẽ được cập nhật theo để đảm bảo tính đồng nhất của "Shared Transition".

*(Vui lòng phản hồi `[APPROVE] mục 14` để tôi đưa thiết kế này vào kế hoạch [PLAN] triển khai)*

## 15. Đổi giá trị mặc định của thuộc tính "Cho phép chỉnh sửa" (Editable) trong Status
**Nhu cầu/Vấn đề:** 
Hiện tại khi kéo thả một Trạng thái mới (Node) vào sơ đồ, tùy chọn "Cho phép chỉnh sửa" (mở khoá sửa chứng từ) đang được bật mặc định (`true`). Người dùng mong muốn tắt mặc định chức năng này (`false`), chỉ khi nào người thiết kế chủ động bật lên thì mới cho phép chỉnh sửa.

**Phân tích & Hướng xử lý:**
- Tìm hàm `onDrop` và hàm sinh Node mới trong UI Designer.
- Đổi giá trị khởi tạo `editable: true` thành `editable: false`.
- Kiểm tra lại logic map dữ liệu khi render properties panel để chắc chắn nút switch (toggle) sẽ hiển thị trạng thái tắt lúc ban đầu.

*(Vui lòng phản hồi `[APPROVE] mục 15` để tôi gộp chung vào kế hoạch [PLAN] triển khai)*

## 16. Bổ sung cấu hình "Approval" (Người phê duyệt) vào thuộc tính của Status dựa theo Property-Driven Architecture
**Nhu cầu/Vấn đề:** 
Người dùng muốn trong cửa sổ thuộc tính của Status (bên phải) có mục "Approval" giống Jira để gán luồng phê duyệt khi giao dịch lọt vào trạng thái này. Theo tài liệu Master Requirements (`Phase3_Workflow_Approval.md`), hệ thống của chúng ta không gán chết người duyệt vào Status, mà chạy theo **Kiến trúc Property-Driven (Thuộc tính định hướng)** để đảm bảo tính linh hoạt cho từng phòng ban.

**Phân tích & Hướng xử lý:**
- **Về mặt UI:** Bổ sung thêm một mục "Approval Routing" trong Panel Properties của Status (bên dưới mục Category). 
- **Lựa chọn cấu hình:** Giao diện sẽ hiển thị một Dropdown (Select) với 3 chế độ (Routing Mode):
  1. **Không có (None):** Trạng thái bình thường, không sinh Task duyệt.
  2. **Theo Cây phê duyệt bộ phận (APPROVAL_TREE):** Trạng thái này yêu cầu các cấp Quản lý/Trưởng phòng duyệt. (Hệ thống sẽ lấy Cây phê duyệt tương ứng với phòng ban/ngân sách của người tạo tờ trình để sinh Task).
  3. **Kế toán tiếp nhận (ACCOUNTING_DISPATCH):** Luồng duyệt đặc thù của Kế toán. Hệ thống sẽ bốc người duyệt trong bảng Danh mục Kế toán để sinh Task.
- **Về mặt Data:**
  - Khi người dùng chọn chế độ nào, giá trị đó sẽ được tự động ghi vào thuộc tính `routing.mode` trong `PropertiesJSON` của bảng `WorkflowStatus`. (Ví dụ: `{"routing.mode": "APPROVAL_TREE"}` hoặc `{"routing.mode": "ACCOUNTING_DISPATCH"}`).
  - Lõi `ApprovalRouterService` (Approval Engine) sẽ đọc thuộc tính này và tự động vận hành luồng duyệt cực kỳ gọn gàng.

*(Vui lòng phản hồi `[APPROVE] toàn bộ các mục 12, 13, 14, 15, 16` để tôi lập bản kế hoạch tổng thể [PLAN] và triển khai toàn bộ các UX/UI này luôn nhé!)*

## 17. Hiển thị danh sách các Transition (Đến và Đi) trong thuộc tính của Status
**Nhu cầu/Vấn đề:** 
Người dùng muốn trong cửa sổ thuộc tính của Status (bên phải) có thêm một danh sách liệt kê tất cả các Transition (Đường nối) đang đi đến (Incoming) và đi ra (Outgoing) khỏi Status này giống như giao diện của Jira. Điều này giúp người dùng có cái nhìn tổng quan ngay lập tức về các luồng di chuyển mà không cần phải dò tìm trên bản vẽ.

**Phân tích & Hướng xử lý:**
- **Về mặt UI:** Bổ sung thêm thẻ **"Transitions"** trong Panel Properties của Status (Nằm dưới phần Approval và chung cụm với Global Transition).
- **Về mặt Data & Logic:**
  - Lọc trong danh sách `edges` hiện tại của React Flow: những `edge` nào có `source === selectedElement.id` là Outgoing Transition (Đi ra).
  - Những `edge` nào có `target === selectedElement.id` là Incoming Transition (Đi đến).
  - Hiển thị danh sách này dưới dạng các thẻ (card) nhỏ, bao gồm: Tên Transition, Tên Trạng thái nguồn -> Tên Trạng thái đích. (Giống hệt cách Jira hiển thị `IN PROGRESS -> MANAGER REVIEW`).
  - Gắn kèm dấu `+` để thêm nhanh Transition mới xuất phát từ Status này.

*(Vui lòng phản hồi `[APPROVE] từ mục 12 đến 17` để tôi lập bản kế hoạch [PLAN] và bắt tay vào code ngay lập tức nhé!)*

## 18. Bổ sung chức năng cấu hình Màn hình (Screen) cho Transition
**Nhu cầu/Vấn đề:** 
Trong luồng quy trình (đặc biệt giống Jira), khi người dùng bấm vào một Transition (Ví dụ: "Hủy bỏ"), đôi khi hệ thống không chuyển trạng thái ngay lập tức mà cần pop-up lên một Màn hình (Screen) để yêu cầu nhập thêm thông tin (Ví dụ: Nhập lý do hủy). Hiện tại giao diện Transition Properties của chúng ta chưa có chỗ để chọn Screen này dù Database đã hỗ trợ.

**Phân tích & Hướng xử lý:**
- Cấu trúc Database của bảng `WorkflowStatusTransition` hiện đã có sẵn cột `ScreenCode`.
- **Về mặt UI:** Bổ sung thêm một mục **"Screen"** (Màn hình đính kèm) vào Panel Properties của Transition (có thể đặt bên dưới mục Name và mục Path).
- **Lựa chọn cấu hình:** Hiển thị một Dropdown (Select) danh sách các Màn hình (Screens) có sẵn trong hệ thống (ví dụ: `CANCEL_REASON_SCREEN`, `APPROVAL_COMMENT_SCREEN`). Mặc định là Không có (None).
- Khi người dùng thiết kế chọn Screen tại đây, khi chạy thực tế (Runtime), lúc bấm nút chuyển trạng thái, hệ thống sẽ mở pop-up đúng cái Form màn hình đó ra bắt buộc nhập dữ liệu rồi mới cho chạy Post-function.
