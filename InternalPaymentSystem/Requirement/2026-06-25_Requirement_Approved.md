# YÊU CẦU ĐÃ ĐƯỢC PHÊ DUYỆT - 2026-06-25
**Chủ đề:** Thảo luận và lên kế hoạch xử lý 4 Core Services và Budget Transfer (Phase 2)
**Các mục được phê duyệt:** Mục 1 và 2

---

## 1. Yêu cầu nghiệp vụ (Business Analyst)

### 1.1. Bốn Core Services (holdFund, commitFund, cancelFund, adjustFund)
**BA:** Chào DBA, để hoàn thiện Phase 2, chúng ta cần hoàn thiện 4 Service cốt lõi để quản lý trạng thái của Ngân sách (Budget). Các nghiệp vụ cụ thể như sau:
*   **`holdFund` (Giữ tiền):** Khi một Tờ trình (Request) hoặc Giao dịch Điều chuyển (Transfer) được khởi tạo và đang trong luồng Duyệt, hệ thống cần "tạm giữ" số tiền này lại khỏi Ngân sách hiện tại để tránh việc người khác sử dụng, gây vượt ngân sách (`OverBudget`). 
*   **`commitFund` (Chốt tiền):** Khi Tờ trình hoặc Giao dịch được duyệt xong (Approved) và đến bước chi tiền thực tế, số tiền tạm giữ (`holdFund`) sẽ được chuyển thành chi tiêu thực tế.
*   **`cancelFund` (Hủy giữ tiền):** Khi Tờ trình hoặc Giao dịch bị Từ chối (Rejected) hoặc Hủy bỏ, hệ thống phải nhả số tiền đã giữ lại vào Ngân sách để tiếp tục sử dụng.
*   **`adjustFund` (Điều chỉnh ngân sách):** Dùng cho các nghiệp vụ tăng/giảm ngân sách đột xuất ngoài hạn mức ban đầu (Allocated).

### 1.2. Budget Transfer (Điều chuyển ngân sách)
**BA:** Đối với luồng Điều chuyển ngân sách:
*   **Mục đích:** Chuyển ngân sách từ một kỳ (SourceBudgetPeriod) sang kỳ khác (DestinationBudgetPeriod) hoặc giữa các khoản mục chi phí khác nhau.
*   **Luồng hoạt động:** 
    1. Người dùng chọn Nguồn, Đích và số tiền điều chuyển.
    2. Lưu bản nháp (Draft).
    3. Trình duyệt -> Lúc này gọi `holdFund` đối với Nguồn.
    4. Nếu được Duyệt -> Gọi `commitFund` đối với Nguồn, đồng thời gọi `adjustFund` cộng thêm tiền đối với Đích.
    5. Nếu Bị từ chối -> Gọi `cancelFund` để trả lại tiền cho Nguồn.
*   **Giao diện (UI):** Cần thiết kế dạng Dual Panel (2 cột hoặc 2 khu vực rõ ràng Nguồn - Đích) để người dùng dễ chọn và đối chiếu số tiền.

---

## 2. Phân tích kỹ thuật (Database Architect)

### 2.1. Phân tích 4 Core Services
**DBA:** Chào BA, tôi đã check lại cấu trúc DB hiện tại. Cấu trúc DB về cơ bản đã hỗ trợ đủ các nghiệp vụ này, tuy nhiên tôi cần quy định rõ về cơ chế Lock để tránh Race Condition (nhiều giao dịch cùng trừ tiền một lúc).

*   **Bảng `BudgetPeriod`:** Đã có các trường `AllocatedAmount`, `EncumberedAmount` (Đóng vai trò là tiền Hold), `ExpendedAmount` (Tiền đã Commit), `AdjustmentAmount`.
*   **Bảng `BudgetTransaction`:** Sẽ dùng để ghi sổ (Ledger) mỗi khi gọi các service này. Các Status của Transaction gồm: `HOLD`, `COMMITTED`, `CANCELLED`.
*   **Kế hoạch thực thi Service (Pessimistic Locking):**
    *   **`holdFund`:** Bắt buộc mở DB Transaction, thực hiện `SELECT ... FOR UPDATE` row của `BudgetPeriod` tương ứng. Kiểm tra `(AllocatedAmount + AdjustmentAmount) - (EncumberedAmount + ExpendedAmount) >= Amount` (Nếu Policy là HARD_BLOCK). Nếu pass, tăng `EncumberedAmount` và Insert 1 record `BudgetTransaction` (Status: HOLD, Calculation: +).
    *   **`commitFund`:** Dựa vào ReferenceID của giao dịch HOLD cũ. Giảm `EncumberedAmount` và tăng `ExpendedAmount`. Insert 1 record `BudgetTransaction` (Status: COMMITTED, Calculation: +).
    *   **`cancelFund`:** Dựa vào ReferenceID. Giảm `EncumberedAmount`. Update record Transaction cũ thành CANCELLED hoặc Insert 1 record đảo ngược (Calculation: -).
    *   **`adjustFund`:** Update `AdjustmentAmount`.

### 2.2. Phân tích Budget Transfer
**DBA:** Về thiết kế DB cho Điều chuyển, chúng ta đã có sẵn:
*   **`BudgetTransfer`:** Chứa `SourceBudgetPeriodID`, `DestinationBudgetPeriodID`, `SourceAmount`, `DestinationAmount`, `Status`.
*   **`BudgetTransferDetail`:** Chứa dòng chi tiết (chuyển từ ExpenseID nào sang ExpenseID nào).

**Cần lưu ý:** 
*   Khi submit Điều chuyển, Transaction sẽ bọc tất cả quá trình `holdFund` lại để đảm bảo tính toàn vẹn dữ liệu (ACID).
*   Vì có Approval Workflow, việc Transfer sẽ kết hợp chặt chẽ với Phase 4 (Workflow Engine). Tuy nhiên ở Phase 2 này, ta có thể giả lập luồng Submit -> Approve/Reject thông qua API trực tiếp trước.

---

## 4. Yêu cầu nghiệp vụ Phase 3 - Transaction (Business Analyst)

**BA:** Chào DBA, tiếp nối Phase 2, chúng ta sẽ bắt đầu thiết kế cho Phase 3: Transaction (Quản lý giao dịch). Ở phase này, mục tiêu là biến mọi chứng từ (Tờ trình, Tạm ứng, Thanh toán, Điều chuyển) thành các **Node** trên một đồ thị (DAG) để dễ dàng truy vết dòng tiền.
*   **Transaction Node & Link:** Cần có cơ chế liên kết các giao dịch với nhau (Ví dụ: Request sinh ra Advance, Advance sinh ra Payment). Người dùng có thể xem được "Sơ đồ dòng tiền" (Transaction Graph).
*   **Centralized Status & SEQ:** Quản lý trạng thái tập trung và một hệ thống tự động sinh mã chứng từ (SEQ Generator) đảm bảo không bị trùng lặp (ví dụ: `ADV-2026-0001`, `PAY-2026-0002`) dù có nhiều người cùng bấm tạo cùng lúc.
*   **Unified Search:** Một thanh tìm kiếm Global (như Spotlight) trên Header để gõ mã hoặc nội dung là ra ngay chứng từ tương ứng, bất kể nó là Tạm ứng hay Thanh toán.

## 5. Phân tích kỹ thuật Phase 3 (Database Architect)

**DBA:** Yêu cầu này đòi hỏi thiết kế kiến trúc dạng Graph và Search Engine. Cụ thể:
*   **`Transaction` (Abstract/Unified) & `TransactionLink`:**
    *   Tạo bảng `TransactionLink` (SourceID, TargetID, RelationType) để tạo cấu trúc Directed Acyclic Graph (DAG).
    *   Tạo bảng/view `UnifiedTransaction` chứa thông tin chung (ID, Type, Status, TotalAmount, CreatedBy) để phục vụ cho Global Search nhanh.
*   **SEQ Generator (Race-safe):**
    *   Tạo bảng `SequenceRegistry` (Prefix, CurrentValue).
    *   Sử dụng hàm bọc trong TypeORM Transaction với Pessimistic Lock (`FOR UPDATE`) để đảm bảo cấp số tuần tự không bao giờ bị trùng.
*   **Unified Search Engine:**
    *   Tạm thời dùng `ILIKE` hoặc Full-Text Search trên bảng `UnifiedTransaction`.

---

## 6. Yêu cầu rà soát mã định danh duy nhất (Business Analyst)

**BA:** Chào DBA, tôi nhận thấy vừa qua có lỗi trùng lặp mã khi tạo `TransactionType`. Để đảm bảo dữ liệu hệ thống chuẩn xác, không xảy ra xung đột khi tra cứu hay liên kết khóa, chúng ta cần rà soát lại **tất cả các bảng loại danh mục (Master Data)** trong hệ thống.
*   **Yêu cầu:** Mỗi bản ghi trong các bảng danh mục (Organization, Expense, Product, Budget, v.v) đều phải có mã định danh (Code) là duy nhất. Khi người dùng cố tình hoặc vô ý tạo mới (POST) hoặc cập nhật (PATCH) bằng một mã đã tồn tại, hệ thống phải chặn lại ngay tại Backend và ném lỗi rõ ràng về Frontend (ví dụ: `BadRequestException` "Mã XYZ đã tồn tại").

## 7. Phương án kỹ thuật rà soát và xử lý (Database Architect)

**DBA:** Chào BA, tôi hoàn toàn đồng ý. Việc đảm bảo Unique Code là bắt buộc đối với Master Data. Dưới đây là danh sách các Controller và bảng dữ liệu cần rà soát và cập nhật logic bắt trùng mã:

*   **Module Organization:**
    *   `DepartmentController`: Bảng `Department` (Trường `DepartmentCode`)
    *   `EmployeeController`: Bảng `Employee` (Trường `EmployeeCode`)
*   **Module Expense:**
    *   `ExpenseCategoryController` / Controller chung: Bảng `ExpenseCategory` (Trường `CategoryCode`)
    *   `ExpenseSubCategoryController`: Bảng `ExpenseSubCategory` (Trường `SubCategoryCode`)
    *   `ExpenseItemController`: Bảng `ExpenseItem` (Trường `ItemCode`)
*   **Module Product:**
    *   Các bảng: `ProductCategory` (`CategoryCode`), `ProductSubCategory` (`SubCategoryCode`), `ProductItem` (`ItemCode`), `Unit` (`UnitCode`)
*   **Module Budget:**
    *   Bảng `BudgetMasterPeriod` (`PeriodCode`)
    *   Bảng `BudgetPeriod` (`PeriodCode` - cần unique trên từng MasterPeriod hoặc toàn hệ thống tùy thiết kế hiện tại)

**Kế hoạch thực hiện:**
1. Rà soát lần lượt các API `POST` và `PATCH` của các Controller trên.
2. Tại mỗi hàm tạo/sửa, thêm đoạn code truy vấn kiểm tra sự tồn tại của `Code` tương ứng.
3. Nếu tồn tại, ném `BadRequestException('Mã XYZ đã tồn tại trong hệ thống')`.
4. Cập nhật các giao diện CRUD tương ứng ở Frontend (nếu cần) để catch lỗi và hiển thị thân thiện như đã làm với `TransactionType`.
*   **Giao diện (FE):**
    *   Sử dụng thư viện `react-flow` hoặc `ant-design-charts` (Organization/Flow chart) để vẽ Sơ đồ dòng tiền.

---

## 8. Yêu cầu cập nhật trải nghiệm & giao diện Workflow (Business Analyst)

**BA:** Chào System Architect, qua quá trình trải nghiệm và rà soát lại tài liệu `Workflow_System.md`, tôi nhận thấy luồng giao diện quản lý Workflow hiện tại chưa hoàn chỉnh và đang thiếu tính liên kết, cụ thể như sau:
1. **Bảng Workflow:** Cần một giao diện danh sách các Workflow (`/workflow/list`). Từ màn hình danh sách này, người dùng ấn "Tạo mới" hoặc "Edit" mới chuyển sang màn hình thiết kế Designer.
2. **Workflow Designer (`/workflow/[id]/designer`):** 
   - Phần click nút "Thêm trạng thái" (Add Node) hiện tại không có tác dụng. Cần làm cho nó hoạt động để thêm một Node trạng thái mới vào sơ đồ.
   - Khi chọn một Transition (cạnh nối giữa 2 Node), thuộc tính của Transition chưa hiển thị phần cấu hình Conditions, Validators và Post Functions. Cần bổ sung UI Properties cho Transition.
3. **Danh mục Status (Trạng thái):** Bảng quản lý danh mục trạng thái tổng quát (`WorkflowStatus` hoặc `Status` model gốc) hiện không có trên sidebar menu. Cần bổ sung màn hình `/workflow/status` (dạng List/CRUD) để quản lý bộ danh mục trạng thái trước khi kéo thả vào Workflow.
4. **Script Editor (`/workflow/scripts`):** Màn hình Script Editor hiện tại vào thẳng giao diện Code Editor. Cần thiết kế lại thành màn hình danh sách (`List`), quản lý các script, khi ấn Tạo mới hoặc Sửa một script cụ thể thì mới điều hướng vào màn Code Editor cho script đó.

## 9. Phân tích kỹ thuật cập nhật Workflow (Systems Architect)

**SA:** Chào BA, tôi đã nắm được các điểm bất cập trên và đồng ý rằng chúng ta cần hoàn thiện các điểm chạm UI này để trải nghiệm người dùng liền mạch hơn. Phương án kỹ thuật như sau:

*   **Danh sách Workflow (`/workflow/list`):**
    *   Tạo mới màn hình `frontend/src/app/(modules)/workflow/list/page.tsx` sử dụng Ant Design Table.
    *   Bổ sung API GET `/workflow` và POST `/workflow` (cơ bản) nếu backend chưa có. Tích hợp nút tạo mới -> chuyển hướng sang `designer`.
*   **Designer (`/workflow/[id]/designer`):**
    *   **Thêm Status:** Bắt sự kiện nút "Thêm trạng thái", tạo một Node mới (cập nhật state `nodes`) với tọa độ x, y phù hợp vào `react-flow`.
    *   **Transition Properties:** Nâng cấp Properties Panel bên phải. Nếu user click vào 1 Node -> Hiển thị Status Properties. Nếu user click vào 1 Edge (Transition) -> Hiển thị Transition Properties (sử dụng component `QueryBuilder` cho Conditions, Form cho Validators và PostFunctions).
*   **Danh mục Status (`/workflow/status`):**
    *   Tạo màn hình `frontend/src/app/(modules)/workflow/status/page.tsx` quản lý CRUD bảng `Status`.
    *   Cập nhật layout sidebar menu để đưa chức năng này vào nhóm Workflow.
*   **Script Registry (`/workflow/scripts`):**
    *   Sửa đổi route `/workflow/scripts` thành trang danh sách (Table).
    *   Chuyển giao diện Code Editor hiện tại sang `/workflow/scripts/[id]` hoặc hiển thị dưới dạng một Full-screen Modal/Drawer khi ấn Edit.

---

## 10. Bàn luận về Giao diện Thiết kế Workflow chuẩn Jira (Business Analyst)

**BA:** Chào System Architect, tôi (người dùng) vừa hỏi liệu hệ thống có hiểu cấu trúc giao diện thiết kế Workflow của Jira hay không. Để đảm bảo ứng dụng đạt chuẩn mực Enterprise, chúng ta cần đối chiếu lại thiết kế hiện tại với mô hình của Jira.
Đặc trưng của Jira Workflow Designer bao gồm:
1. **Sơ đồ trực quan (Canvas):** Các khối hình chữ nhật đại diện cho Trạng thái (Status/Node). Các đường mũi tên có hướng đại diện cho Hành động chuyển trạng thái (Transition/Edge).
2. **Global Transitions (Allow all statuses):** Jira có khái niệm "All" - cho phép một trạng thái được chuyển đến từ bất kỳ trạng thái nào khác (Rất tiện cho việc Hủy bỏ hoặc Reject).
3. **Transition Properties:** Khi click vào một đường nối (Transition), Jira cung cấp các cấu hình rất mạnh mẽ:
   - **Conditions:** Ai được quyền thực hiện? Tờ trình phải thỏa mãn điều kiện gì?
   - **Validators:** Kiểm tra dữ liệu đầu vào (Ví dụ: Bắt buộc đính kèm file) TRƯỚC KHI cho qua.
   - **Post-Functions:** Các hành động tự động SAU KHI chuyển (Ví dụ: Trừ tiền ngân sách, Gửi Email thông báo, Tự động gán người duyệt).
   - **Screens:** Gắn một màn hình (Form popup) hiện lên khi user bấm nút chuyển trạng thái để điền thêm lý do.
4. **Status Properties:** Gắn thêm biến môi trường (Properties JSON) vào trạng thái để điều khiển quyền (Ví dụ: `jira.issue.editable = false`).

## 11. Đánh giá mức độ đáp ứng của hệ thống (Systems Architect)

**SA:** Chào BA, tôi hoàn toàn nắm rõ cấu trúc của Jira Workflow. Thực tế, kiến trúc Workflow Engine của chúng ta (thiết kế ở Phase 3 và 4) **đã được thiết kế dựa trên chính mô hình của Jira** để mang lại sự linh hoạt tối đa.
- **Về UI (Giao diện):** Chúng ta đang dùng thư viện `react-flow` kết hợp `react-resizable-panels`, đáp ứng hoàn hảo việc vẽ Node/Edge giống hệt Jira. Bảng Panel bên phải chính là bản sao của Jira Properties.
- **Về Cấu trúc dữ liệu:** Các khái niệm `Conditions` (dùng Query Builder logic AND/OR), `Validators` (chạy script JS kiểm tra), `Post-Functions` (chạy mã động trừ ngân sách, ghi log), và `ScreenCode` (hiển thị popup màn hình động) đều đã có sẵn trong bảng `WorkflowStatusTransition` và cấu trúc JSON properties của chúng ta.
- **Về Global Transition:** Đây là điểm chúng ta có thể cải tiến thêm trên sơ đồ để tạo ra các nút "All" trỏ đến một Status cụ thể giống Jira.

---

## 12. Góp ý và Feedback về UI Designer Workflow (Business Analyst)

**BA:** Dựa trên quá trình thử nghiệm giao diện Designer (Phase 4.1 & 4.2), người dùng đã phát hiện một số điểm chưa hợp lý về mặt nghiệp vụ và trải nghiệm:
1. **Transition (Edge):** Hiện tại không có cách nào xóa một Transition (đường nối) nếu bị vẽ sai.
2. **Thêm Status:** Nút "Thêm trạng thái" đang tạo ra một node cứng (mockup) thay vì cho phép chọn từ Danh mục Status (`Status Dictionary`) đã tạo.
3. **Mockup Data:** Dữ liệu trên biểu đồ hiện tại toàn là mockup, cần lưu ý việc load/lưu dữ liệu thực.
4. **Vị trí của ScreenCode:** Màn hình (Screen) trong Jira dùng để thu thập thêm thông tin khi người dùng thực hiện một hành động. Do đó, `Screen Code` phải nằm ở thuộc tính của **Transition** thay vì nằm ở **Status**.
5. **Liên kết Workflow & TransactionType:** Khi đã có Workflow, cần bổ sung trường dữ liệu để `TransactionType` (Loại giao dịch) có thể chọn được 1 Workflow áp dụng cho nó.
6. **Thuộc tính Transition (Giao diện Properties):** 
   - Số lượng Tab đang rườm rà. Chỉ cần 2 Tab: **Conditions** và **Scripts**.
   - Tab Scripts sẽ gom chung cả `Validator` và `Post-Function` lại.
   - Hiện tại chưa có giao diện cho phép chọn từ danh sách các Script đã định nghĩa trong Script Registry.

## 13. Phương án khắc phục & Tái cấu trúc Designer (Systems Architect)

**SA:** Chào BA, cảm ơn những phản hồi rất sát sao. Tôi xin đề xuất giải pháp kỹ thuật:
1. **Xóa Transition/Node:** Sẽ cấu hình `react-flow` bắt phím Backspace/Delete (tính năng mặc định) và nút xóa trên UI Properties Panel.
2. **Chọn Status từ Dictionary:** Sửa lại nút "Thêm trạng thái" thành một Dropdown hoặc Modal để fetch từ API/Danh sách Status gốc.
3. **Screen Code:** Chuyển input "Screen Code" sang Tab Properties của Transition. Xóa khỏi Node Properties.
4. **Gom Tab & Chọn Script:**
   - Panel Properties của Transition sẽ chỉ còn 2 tab.
   - Ở tab "Scripts", thay vì chỉ có nút "Thêm Validator", sẽ có một Select/Dropdown load danh sách các Script (phân loại theo Validator hoặc Post-function).
5. **Cập nhật TransactionType:** Sẽ sửa file giao diện tạo `TransactionType` (Phase 3) để bổ sung trường `WorkflowID` vào DB và UI.

## 14. Góp ý bổ sung về Status Properties (Business Analyst)

**BA:** Bổ sung thêm một điểm nữa vào kế hoạch thiết kế: Trong tài liệu kiến trúc, phần **Status Properties** đóng vai trò rất quan trọng để điều khiển quyền. Ví dụ như tính năng `Edit Lock Rule` (Khoá sửa chứng từ khi đang ở trạng thái Chờ duyệt). 
Giao diện Panel thuộc tính của Status hiện tại mới chỉ có trường `Routing Mode`, chưa có phần cấu hình cờ `editable` hoặc các properties JSON mở rộng khác. Cần bổ sung ngay phần setup này.

## 15. Kế hoạch bổ sung cho Status Panel (Systems Architect)

**SA:** Đã rõ. Ở Panel thuộc tính của Node (Status), tôi sẽ bổ sung thêm:
- Cờ **Cho phép chỉnh sửa (Editable):** Dạng Switch (Toggle) on/off. Khi tắt, `PropertiesJSON` của trạng thái này sẽ có cờ `editable: false`. 
- **Danh sách Properties tùy biến (Key-Value):** Để nhập thêm các cấu hình tuỳ biến khác nếu cần.

## 16. Bổ sung các cấu hình còn thiếu từ Tài liệu Kiến trúc (Business Analyst)

**BA:** Tôi vừa rà soát lại toàn bộ tài liệu trong `~/InternalPaymentSystem/Workflow/` (bao gồm `Workflow_UXUI.md`, `Workflow_Frontend.md`, `Workflow_Databaseschema.md`) và phát hiện chúng ta vẫn còn thiếu một số điểm quan trọng sau đây đối với màn hình Designer:
1. **Thuộc tính IsInitial / IsFinal:** Bảng `WorkflowStatus` có hai cờ rất quan trọng là `IsInitial` (Trạng thái bắt đầu - nơi quy trình khởi động) và `IsFinal` (Trạng thái kết thúc - hoàn thành quy trình). Panel của Node hiện tại chưa có 2 cờ này.
2. **Từ điển Properties (Property Dictionary):** UX/UI yêu cầu "PropertiesJSON dạng Checkbox (Lấy từ PropertyDictionary)". Chúng ta cần có một màn hình quản lý `WorkflowPropertyDictionary` (theo `Workflow_Frontend.md` thì đó là màn hình `/workflow/properties/page.tsx`) hoặc ít nhất phải cho phép định nghĩa các properties này một cách động trên Designer.
3. **Kéo thả Status (Drag & Drop Palette):** Tài liệu UI gốc yêu cầu một "Palette bên trái chứa các Status có thể kéo vào Canvas". Hiện tại chúng ta mới dùng nút bấm "Thêm trạng thái". Việc đổi sang chọn Status từ danh sách (ở mục 13) là tốt, nhưng nếu làm thành một Sidebar bên trái kéo thả (như React Flow hỗ trợ) thì sẽ đúng thiết kế gốc và trực quan hơn.

## 17. Kế hoạch hoàn thiện toàn diện Designer (Systems Architect)

**SA:** Rất chính xác. Tôi xin bổ sung ngay vào kế hoạch sửa đổi UI Designer:
- **Node Properties:** Thêm 2 Switch/Checkbox cho cờ `IsInitial` (Bắt đầu) và `IsFinal` (Kết thúc). Node nào là Initial sẽ tự động có màu xanh lá, Final sẽ có màu khác biệt để dễ nhìn trên Canvas.
- **Quản lý Property Dictionary:** Sẽ tạo thêm màn hình `/workflow/properties` (CRUD) để Admin tự định nghĩa các Key như `editable`, `require_attachment`... Sau đó Designer sẽ load danh sách này vào Status Panel dưới dạng Checkbox.
- **Sidebar Kéo thả (Drag and Drop Palette):** Sẽ chia layout màn hình Designer ra làm 3 phần: `[Sidebar Status Palette] - [Canvas] - [Properties Panel]`. Người dùng chỉ cần kéo thả một Status từ danh sách bên trái thả vào Canvas để tạo Node mới, chuẩn chỉnh UX/UI gốc!
