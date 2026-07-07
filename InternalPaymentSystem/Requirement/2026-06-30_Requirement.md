# Nhật ký Yêu cầu hệ thống - Ngày 2026-06-30

## Thảo luận: Cách Jira quản lý việc Transition đến Status

### 1. Mô hình quản lý Transition của Jira
Trong Jira, luồng công việc (Workflow) được cấu thành bởi hai thực thể chính:
* **Statuses (Trạng thái):** Thể hiện vị trí của công việc (ví dụ: `To Do`, `In Progress`, `Done`).
* **Transitions (Bước chuyển):** Thể hiện hành động chuyển đổi từ Trạng thái này sang Trạng thái khác (ví dụ: `Start Progress`, `Resolve Issue`).

### 2. Các cơ chế chuyển đổi trạng thái của Jira
Jira quản lý cách các transition đi tới các status thông qua 3 cơ chế chính:

#### a. Transition 1-1 (Direct Transition)
* Chỉ cho phép đi từ một trạng thái cụ thể (`FromStatus`) sang một trạng thái cụ thể khác (`ToStatus`).
* **Ví dụ:** Chỉ khi ở trạng thái `Chờ Trưởng phòng duyệt` thì mới có hành động `Duyệt thông qua` để chuyển sang `Đã duyệt hoàn thành`.

#### b. Transition To-Any (Global Transition)
* Cho phép di chuyển đến một trạng thái đích từ **bất kỳ trạng thái nào khác** trong luồng.
* **Ví dụ:** Trạng thái `Hủy bỏ` hoặc `Từ chối` có thể kích hoạt từ bất kỳ bước nào trong quy trình. Người dùng ở bất kỳ trạng thái nào cũng thấy nút `Hủy tờ trình`.
* Trong hệ thống của chúng ta, điều này có thể biểu diễn bằng một Transition có `FromStatusID = null` hoặc gắn cờ `AllowGlobal = true` tại Trạng thái đích.

#### c. Transition tự liên kết (Self Transition)
* Cho phép kích hoạt hành động nhưng trạng thái đích **giữ nguyên như trạng thái ban đầu** (FromStatus = ToStatus).
* Thường dùng khi muốn thực hiện các Post-functions (như update dữ liệu, gửi email thông báo, log comment) mà không làm thay đổi bước duyệt hiện tại.

### 3. Kiểm soát quyền và hành vi khi thực hiện Transition
Khi một transition được kích hoạt, Jira quản lý nó qua 4 lớp kiểm soát (tương đương cấu trúc chúng ta đang xây dựng):
1. **Conditions (Điều kiện hiển thị):** Quyết định xem nút bấm Transition đó **có hiện ra cho người dùng thấy hay không** (ví dụ: Chỉ người tạo tờ trình mới thấy nút "Hủy", chỉ Trưởng phòng IT mới thấy nút "Phê duyệt").
2. **Validators (Kiểm tra dữ liệu đầu vào):** Được chạy sau khi nhấn nút. Nếu kiểm tra không khớp sẽ **chặn lại và báo lỗi** (ví dụ: Số tiền thanh toán thực tế không được vượt quá số tiền tạm ứng, buộc phải điền Lý do từ chối).
3. **Screens (Màn hình nhập liệu):** Hiển thị form thu thập thông tin bổ sung trước khi chuyển đổi (ví dụ: Mở popup bắt nhập Lý do hủy).
4. **Post Functions (Hành động sau bước chuyển):** Được chạy ngầm **sau khi chuyển trạng thái thành công** để thực thi các tác vụ hệ thống (ví dụ: Trừ tiền dự toán ngân sách `BUDGET_HOLD`, cập nhật trường Người xử lý tiếp theo).

---

## 4. Cấu trúc lưu trữ dữ liệu trong Database hiện tại

Hệ thống của chúng ta tổ chức lưu trữ các luồng công việc thông qua 3 bảng chính:

### a. Bảng `WorkflowStatus` (Trạng thái)
* Lưu trữ các trạng thái thuộc một quy trình cụ thể:
  * `id`: Khóa chính.
  * `WorkflowID`: Liên kết khóa ngoại tới bảng `Workflow`.
  * `StatusCode` (ví dụ `WAIT_DEPT_APPROVE`): Dùng cho logic so sánh code.
  * `StatusName` (ví dụ `Chờ Trưởng phòng duyệt`): Hiển thị trên UI.
  * `IsInitial`: Đánh dấu trạng thái bắt đầu của tờ trình (Draft).
  * `PropertiesJSON`: Lưu trữ thông tin tọa độ vẽ trên canvas (`ui.position`) và cấu hình thuộc tính bổ sung.

### b. Bảng `WorkflowStatusTransition` (Bước chuyển trạng thái)
* Định nghĩa đường đi giữa các trạng thái và chứa các quy tắc nghiệp vụ:
  * `id`: Khóa chính.
  * `WorkflowID`: Khóa ngoại liên kết `Workflow`.
  * `FromStatusID`: Trạng thái bắt đầu.
  * `ToStatusID`: Trạng thái kết thúc.
  * `TransitionName`: Tên nút bấm hành động (ví dụ `Duyệt thông qua`, `Từ chối`).
  * `ScreenCode`: Cấu hình popup thu thập dữ liệu (ví dụ `REJECT_REASON_SCREEN`).
  * `PropertiesJSON`: Nơi lưu trữ cấu trúc các quy tắc:
    ```json
    {
      "conditions": [
        { "id": "cond-1", "name": "Only Creator", "type": "SYSTEM", "script": "..." }
      ],
      "validators": [
        { "id": "val-1", "name": "Check Balance", "type": "SYSTEM", "script": "..." }
      ],
      "postFunctions": [
        { "id": "pf-1", "name": "Budget Hold", "type": "BUDGET_HOLD", "script": "..." }
      ]
    }
    ```

### c. Bảng `WorkflowHistory` (Nhật ký hành trình)
* Ghi lại chi tiết mọi bước chuyển trạng thái của hồ sơ (Immutable Audit Log):
  * `id`: Khóa chính.
  * `TransactionID`: Liên kết tới hồ sơ giao dịch (`Request`, `Advance`, `Payment`).
  * `TransitionID`: Lưu vết bước chuyển đã thực hiện.
  * `FromStatusID` & `ToStatusID`: Vết trạng thái trước và sau khi thực hiện hành động.
  * `Comment`: Ý kiến phê duyệt / Lý do từ chối.
  * `CreatedBy` & `CreatedAt`: Người thực hiện và thời gian thực thi.

---

## 5. Cơ chế xử lý logic của Workflow Engine

Hàm xử lý cốt lõi `executeTransition` trong `WorkflowEngineService` vận hành theo một DB Transaction khép kín với các bước sau:

```mermaid
sequenceDiagram
    participant Client as Client / Services
    participant Engine as WorkflowEngineService
    participant DB as Database (Pessimistic Lock)
    participant VM as ScriptExecutor (isolated-vm)

    Client->>Engine: Gọi executeTransition(transactionId, transitionId, payload)
    Engine->>DB: Start Transaction & Pessimistic Write Lock Transaction Record
    Note over Engine,DB: Khóa bản ghi để tránh tranh chấp trạng thái (Race Conditions)
    
    Engine->>Engine: 1. Evaluate Conditions (Điều kiện hiển thị)
    alt Điều kiện không thỏa mãn
        Engine-->>Client: Throw ForbiddenException
    end

    Engine->>VM: 2. Run Validators (Kiểm tra nghiệp vụ qua JS Sandbox)
    VM-->>Engine: Trả về kết quả Validate
    alt Validate Thất bại
        Engine-->>Client: Throw BadRequestException (Hủy Transaction)
    end

    Engine->>DB: 3. Chuyển đổi trạng thái Transaction (StatusID = ToStatusID)
    
    Engine->>Engine: 4. Chạy các Post Functions (Budget Hold, Commit...)
    Note over Engine: Thực thi cập nhật ngân sách hoặc chạy script tùy biến
    
    Engine->>DB: 5. Ghi nhật ký vào WorkflowHistory
    Engine->>DB: Commit Transaction
    Engine-->>Client: Trả về kết quả thành công
```

---

## 6. So sánh cơ chế vận hành: Jira (State Machine) vs n8n (DAG/Dataflow)

Cách vận hành luồng công việc của Jira và n8n đại diện cho hai trường phái thiết kế kiến trúc Workflow Engine hoàn toàn khác nhau:

### a. Mô hình của Jira: State Machine (Lấy Trạng thái làm Trung tâm)
Jira hoạt động dựa trên lý thuyết **Máy trạng thái hữu hạn (Finite State Machine - FSM)**.

* **Cơ chế cốt lõi:**
  * Thực thể (Issue/Ticket/Tờ trình) **luôn luôn nằm ở một trạng thái tĩnh duy nhất** tại một thời điểm (ví dụ: `Chờ duyệt`).
  * Thực thể **không tự động chạy**, nó chỉ dịch chuyển sang trạng thái mới khi có một **Sự kiện ngoại quan kích hoạt** (User nhấn nút, API trigger bước chuyển).
  * **Trọng tâm nằm ở Cạnh nối (Transition):** Các logic kiểm tra (Conditions, Validators) và các tác vụ nghiệp vụ (Post Functions) đều được khai báo trực tiếp **trên cạnh nối (Transition)** chứ không nằm ở nút Trạng thái (Status).
* **Ứng dụng tốt nhất:** Quản lý vòng đời (Lifecycle) của các đối tượng nghiệp vụ cần sự tương tác của con người (Phê duyệt tờ trình, quy trình sửa lỗi phần mềm, quy trình mua sắm).

---

### b. Mô hình của n8n: Directed Acyclic Graph - DAG (Lấy Hành động & Dữ liệu làm Trung tâm)
n8n hoạt động dựa trên mô hình **Dataflow Engine (Luồng dữ liệu)** cấu thành bởi đồ thị có hướng không chu trình.

* **Cơ chế cốt lõi:**
  * Không có khái niệm thực thể đứng yên tại một trạng thái. Thay vào đó, **Dữ liệu (JSON payload) chảy liên tục qua các Nút (Nodes)**.
  * Mỗi Node là một **Bộ xử lý hành động (Action Processor)**: Nhận dữ liệu đầu vào $\rightarrow$ Thực thi logic (gọi API, IF-ELSE, truy vấn DB) $\rightarrow$ Trả dữ liệu đầu ra cho Node tiếp theo.
  * **Trigger-driven:** Luồng tự động chạy từ đầu đến cuối ngay khi có một Node kích hoạt (Webhook nhận dữ liệu, Cron đến giờ, Email gửi tới) mà không cần con người bấm nút chuyển tiếp ở từng bước.
* **Ứng dụng tốt nhất:** Tự động hóa tích hợp hệ thống (Integration & Automation), xử lý dữ liệu ETL, đồng bộ dữ liệu giữa các nền tảng (ví dụ: Tự động gửi tin nhắn Telegram khi có Tờ trình mới được duyệt).

---

### Bảng so sánh tổng quan giữa hai mô hình:

| Đặc điểm | Mô hình Jira (Hệ thống chúng ta đang dùng) | Mô hình n8n (Workflow Automation) |
| :--- | :--- | :--- |
| **Đơn vị trung tâm** | **Status & Transition** (Thực thể nằm chờ duyệt) | **Node & Dataflow** (Dữ liệu chảy liên tục qua các nút) |
| **Điều kiện kích hoạt** | Do **con người tác động** (Bấm nút phê duyệt/từ chối). | Do **sự kiện hệ thống** (Webhook, Schedule, Event Trigger). |
| **Trạng thái lưu trữ** | **Trạng thái tĩnh** của bản ghi được lưu cố định trong DB (`StatusID`). | **Không lưu trạng thái tĩnh**, chỉ lưu log lượt chạy (Execution logs). |
| **Độ phức tạp dữ liệu** | Tập trung vào việc **thay đổi thuộc tính** của 1 đối tượng duy nhất. | Tập trung vào **biến đổi (transform) cấu trúc JSON** từ API này sang API khác. |
| **Kiến trúc Engine** | OSWorkflow Engine (State Transition rules). | DAG Execution Engine (Node Runner). |

---

## 7. Giải quyết bài toán Xóa Transition khi Workflow đang chạy: So sánh Jira và Hệ thống hiện tại

Đúng như bạn đã lưu ý, trong Jira, người quản trị (Jira Admin) hoàn toàn có thể xóa các Transition (bước chuyển) bình thường ngay cả khi dự án đang có các Issue (giao dịch) đang chạy trong luồng đó. 

Dưới đây là cách Jira giải quyết bài toán này và giải pháp cho hệ thống của chúng ta:

### a. Cách Jira vận hành khi sửa đổi/xóa Transition
1. **Sử dụng cơ chế Draft Workflow (Luồng nháp):**
   * Jira không cho phép bạn sửa trực tiếp một Workflow đang hoạt động (Active). 
   * Bạn bắt buộc phải tạo một bản nháp (Draft Workflow). Bạn có thể xóa bất kỳ Transition nào trên bản nháp này mà không làm ảnh hưởng đến các Issue đang chạy thực tế.
2. **Xuất bản (Publishing) và đồng bộ dữ liệu:**
   * Khi bạn lưu và Publish bản nháp để thay thế Workflow cũ, Jira sẽ chạy tiến trình đồng bộ dữ liệu (Workflow Migration).
   * Nếu bạn xóa một **Trạng thái (Status)**, Jira sẽ bắt bạn cấu hình chuyển hướng (Map) các Issue đang nằm ở trạng thái cũ sang một trạng thái mới có sẵn trong workflow mới.
   * Nếu bạn xóa một **Transition**, các Issue đang chạy không bị ảnh hưởng trực tiếp, vì chúng chỉ đứng im tại các Status. Tuy nhiên, khi người dùng mở Issue đó lên, nút bấm tương ứng với Transition đã xóa sẽ không còn hiển thị nữa.
3. **Thiết kế Cơ sở dữ liệu của Jira (Không ràng buộc khóa ngoại cứng):**
   * Jira **không sử dụng** các ràng buộc khóa ngoại vật lý (Physical Foreign Key Constraints) trên DB đối với các bảng lưu vết lịch sử (Audit Log/Transition History).
   * Lịch sử chuyển đổi trạng thái của Jira chỉ lưu dạng chuỗi văn bản (String) hoặc ID tĩnh của transition. Nên khi bạn xóa hẳn dòng Transition đó trong bảng định nghĩa luồng, các dòng lịch sử cũ vẫn tồn tại nguyên vẹn mà không gây ra lỗi vi phạm toàn vẹn dữ liệu DB (`FOREIGN KEY constraint failed`).

---

### b. Đánh giá hệ thống hiện tại của chúng ta
Trong hệ thống Thanh toán Nội bộ của chúng ta, chúng ta đang gặp lỗi chặn xóa vì:
* Bảng `WorkflowHistory` đang có khóa ngoại cứng trỏ tới bảng `WorkflowStatusTransition` (`TransitionID` $\rightarrow$ `WorkflowStatusTransition.id`).
* Do đó, khi bạn xóa cứng một Transition trên Canvas, TypeORM chạy câu lệnh `DELETE` trên DB và bị cơ sở dữ liệu (SQLite/MSSQL) từ chối vì lỗi khóa ngoại.

### c. Đề xuất cải tiến hệ thống để vận hành linh hoạt như Jira
Để giúp hệ thống có thể chỉnh sửa/xóa Transition dễ dàng như Jira mà không làm hỏng dữ liệu lịch sử, chúng ta có hai hướng tiếp cận:

#### Phương án 1: Loại bỏ khóa ngoại cứng ở bảng Lịch sử (Khuyên dùng - Đúng chuẩn Jira)
* **Ý tưởng:** Bảng `WorkflowHistory` là bảng ghi log (Audit Log) - nguyên tắc thiết kế log là dữ liệu phải bất biến và không cần ràng buộc vòng đời cứng với thực thể cấu hình.
* **Cách làm:** Loại bỏ ràng buộc khóa ngoại (`@ManyToOne` kèm `@JoinColumn` ở mức database) từ `WorkflowHistory.TransitionID` sang `WorkflowStatusTransition`. Trường `TransitionID` sẽ chỉ lưu chuỗi UUID tĩnh.
* **Kết quả:** Bạn xóa Transition thoải mái, lịch sử cũ vẫn giữ nguyên ID đó và không bị lỗi DB.

#### Phương án 2: Sử dụng Soft Delete (Xóa mềm)
* **Ý tưởng:** Không bao giờ xóa thực tế bản ghi transition khỏi database.
* **Cách làm:** Thêm cột `IsDeleted: boolean` hoặc `DeletedAt` vào bảng `WorkflowStatusTransition`. Khi người dùng xóa trên UI, hệ thống chỉ đánh dấu là đã xóa. 
* **Kết quả:** Các giao dịch cũ vẫn liên kết được với bản ghi cũ (qua khóa ngoại), còn trên UI thiết kế và lúc chạy sẽ tự động lọc bỏ các transition đã xóa mềm này.

---

## 8. Bài toán tra cứu thông tin (Tên hành động) trong Lịch sử sau khi Xóa/Sửa đổi

Khi một Transition bị xóa hoặc thay đổi, làm thế nào để bảng lịch sử phê duyệt (`WorkflowHistory`) hiển thị đúng tên hành động đã xảy ra trong quá khứ (ví dụ: hiển thị chữ "Trưởng phòng duyệt")?

### Cách giải quyết theo từng phương án:

#### 1. Nếu áp dụng Phương án 2 (Xóa mềm - Soft Delete):
* **Cơ chế:** Bản ghi transition vẫn tồn tại trong database (chỉ đánh dấu ẩn `IsDeleted = true`).
* **Tra cứu:** Ứng dụng thực hiện câu lệnh `JOIN` thông thường giữa bảng `WorkflowHistory` và `WorkflowStatusTransition` thông qua `TransitionID` để lấy cột `TransitionName`.
* **Đánh giá:** Dễ triển khai nhất, không cần thay đổi cấu trúc bảng Log hiện tại.

#### 2. Nếu áp dụng Phương án 1 (Xóa cứng + Gỡ khóa ngoại):
* **Cơ chế:** Bản ghi transition bị xóa vĩnh viễn khỏi database. Khi này, việc `JOIN` qua `TransitionID` sẽ không còn kết quả.
* **Tra cứu (Kỹ thuật Phi chuẩn hóa / Snapshot):**
  * Thiết kế lại bảng `WorkflowHistory` để lưu trực tiếp các trường thông tin tĩnh tại thời điểm thực hiện hành động: `TransitionName` (nvarchar), `FromStatusName` (nvarchar), `ToStatusName` (nvarchar).
  * Khi người dùng thực hiện duyệt, hệ thống chụp ảnh (Snapshot) và lưu thẳng các giá trị tên chữ vào dòng Log.
* **Đánh giá:** Rất tối ưu cho hệ thống lớn vì bảng Log hoạt động độc lập và bất biến (bản ghi cấu hình có bị xóa hay đổi tên thì vết lịch sử cũ vẫn hiển thị chính xác tên hành động tại thời điểm đó). Tuy nhiên cần sửa đổi cấu trúc bảng và code ghi nhận log.

---

## 9. Đánh giá và Lựa chọn giải pháp tối ưu cho Hệ thống

Dựa trên phân tích sâu về nghiệp vụ và khả năng mở rộng (Scalability), chúng tôi đánh giá mức độ phù hợp của từng phương án như sau:

### a. So sánh chi tiết kỹ thuật:

| Tiêu chí | Phương án 1: Gỡ khóa ngoại cứng + Snapshot tên | Phương án 2: Xóa mềm (Soft Delete) |
| :--- | :--- | :--- |
| **Độ độc lập của Log** | **Tuyệt đối:** Dữ liệu lịch sử độc lập hoàn toàn với dữ liệu cấu hình. | **Phụ thuộc:** Vẫn phải phụ thuộc vào bản ghi cấu hình cũ trong DB. |
| **Tốc độ truy vấn (Performance)** | **Nhanh hơn:** Chỉ cần SELECT từ bảng `WorkflowHistory` là có đủ tên hiển thị, không cần JOIN nhiều bảng. | **Chậm hơn:** Phải dùng SQL JOIN liên kết sang bảng cấu hình để lấy tên hiển thị. |
| **Bảo trì DB lâu dài** | **Tốt:** Bản ghi cấu hình cũ bị xóa hẳn giúp DB gọn nhẹ, tránh phình to do các cấu hình lỗi thời tích tụ. | **Kém hơn:** Các transition cũ bị xóa mềm sẽ tích tụ mãi mãi trong bảng cấu hình làm bảng này ngày càng phình to. |
| **Công sức triển khai** | Cần cập nhật lại cấu trúc bảng `WorkflowHistory` và sửa code khi ghi nhận log. | Chỉ cần thêm cột IsDeleted và sửa điều kiện filter khi query. |

### b. Đề xuất lựa chọn tối ưu nhất:

* **Cho hệ thống hiện tại:** **Phương án 2 (Soft Delete)** có thể làm rất nhanh để sửa lỗi tức thời cho người dùng.
* **Cho hệ thống lâu dài & Quy mô lớn (Khuyên dùng):** **Phương án 1 (Gỡ khóa ngoại cứng + Snapshot tên)** là phương án tốt nhất, đúng chuẩn thiết kế của các hệ thống workflow lớn như Jira, Salesforce.
  * *Lý do:* Một bảng Log/Audit lịch sử tuyệt đối không nên bị ràng buộc vòng đời vật lý với các bảng cấu hình (Configuration Tables). Việc chụp lại ảnh trạng thái (Snapshot) tên bước chuyển và tên trạng thái tại thời điểm bấm nút giúp bảo toàn dữ liệu lịch sử một cách chính xác, bất biến, và giảm tải tối đa cho hệ thống khi truy vấn hiển thị lịch sử duyệt hồ sơ.

---

## Thảo luận: Quy hoạch nơi chứa các Script Backend cho Workflow (BA & DBA)

### 1. Góc nhìn Nghiệp vụ (BA - Business Analyst)
* **Khả thi:** **Rất khả thi và cực kỳ khuyến khích.**
* **Tính dễ quản lý & bảo trì:**
  * **Tái sử dụng cao (Reusability):** Thay vì viết các script lặp đi lặp lại trên từng bước chuyển (Transition), các script nghiệp vụ cốt lõi (như Kiểm tra hạn mức ngân sách, Kiểm tra quyền duyệt, Khóa/Mở dữ liệu) sẽ được đóng gói thành các thư viện chuẩn.
  * **Thân thiện với người dùng thiết kế (No-Code/Low-Code):** Người thiết kế quy trình (Admin) chỉ cần chọn tên Script có sẵn từ dropdown trên Canvas và điền các tham số đầu vào (ví dụ: hạn mức tiền, phòng ban liên quan) thay vì phải tự viết code thô, tránh tối đa sai sót của con người.
  * **Chuẩn hóa nghiệp vụ:** Đảm bảo toàn bộ hệ thống áp dụng chung một tập hợp quy tắc kiểm thử và hành động thống nhất.

### 2. Góc nhìn Kỹ thuật & Cơ sở dữ liệu (DBA - Database Architect)
* **Khả thi:** **Hoàn toàn khả thi và giúp tối ưu hóa cấu trúc dữ liệu.**
* **Ưu điểm thiết kế Database:**
  * **Chuẩn hóa dữ liệu (Normalization):** Dữ liệu cấu hình của các transition trong `WorkflowStatusTransition.PropertiesJSON` sẽ chỉ lưu tham chiếu ngoại (ví dụ: `ScriptCode` hoặc `ScriptID`) và các tham số đầu vào dạng JSON ngắn gọn, thay vì lưu toàn bộ mã nguồn lớn. Điều này giúp database gọn nhẹ hơn.
  * **Kiểm soát và Bảo mật (Security & Auditability):** Toàn bộ scripts được lưu tập trung trong bảng `WorkflowScriptRegistry`. Việc cập nhật logic code chỉ cần thực hiện tại 1 dòng của bảng Registry (hoặc viết cứng tĩnh tại code Backend), giúp dễ dàng theo dõi lịch sử thay đổi (Audit trail) và ngăn ngừa lỗi SQL Injection hoặc khai thác bảo mật qua script tự do.
  * **Tối ưu hóa hiệu năng (Performance):** Dễ dàng thực hiện truy vấn `JOIN` để thống kê các bước chuyển nào đang sử dụng những script nào.

### 3. Phương án đề xuất triển khai (Hybrid Model)
Để đạt hiệu quả tối ưu nhất, hệ thống nên tổ chức theo mô hình lai (Hybrid):
1. **Built-in Scripts (Post-functions/Validators gốc):** Viết cứng (Hard-coded) dưới NestJS (như nghiệp vụ `BUDGET_HOLD`, `BUDGET_COMMIT`...) và đăng ký vào bảng `WorkflowScriptRegistry` dưới cờ cấm sửa xóa `IsSystem = true`. Phương án này giúp DBA kiểm soát hiệu năng truy vấn database tốt nhất.
   * *Lưu ý làm rõ:* Tất cả các Code viết cứng (Hard-coded) dưới NestJS này sẽ được tổ chức và quản lý chung trong một thư mục chuyên biệt dưới backend (ví dụ: `backend/src/modules/workflow/executors/` hoặc tương đương) để đảm bảo tính module hóa và dễ bảo trì code, sau đó đăng ký vào bảng `WorkflowScriptRegistry` kèm cờ `IsSystem = true`.
2. **Custom Scripts (Sandbox):** Đối với các quy tắc kiểm tra logic đơn giản của từng đơn vị, cho phép Admin nhập JavaScript thô vào bảng Registry và thực thi thông qua Sandbox `isolated-vm` cách ly an toàn như hiện tại.

---

## Thảo luận: Có nên tách các function built-in ra từng file riêng biệt không? (BA & Architect)

* **Khuyên dùng:** **Cực kỳ nên tách ra các file riêng biệt.**

### Lý do chi tiết:
1. **Nguyên tắc Đơn nhiệm (Single Responsibility Principle - SRP):** 
   - Mỗi file chỉ chứa logic của duy nhất một chức năng (ví dụ: `BudgetHoldExecutor.ts` chỉ chịu trách nhiệm giữ tiền, `BudgetCommitExecutor.ts` chỉ chịu trách nhiệm chốt tiền). 
   - Điều này giúp code gọn gàng, tường minh, dễ đọc và dễ hiểu hơn rất nhiều so với việc viết chung một hàm `switch-case` khổng lồ trong Service chính.
2. **Dễ bảo trì và Giảm thiểu rủi ro (Isolation & Low Coupling):**
   - Khi cần nâng cấp hoặc sửa đổi logic của một chức năng cụ thể (ví dụ: thay đổi cách validate ngân sách), lập trình viên chỉ cần chỉnh sửa đúng file đó mà không sợ vô tình làm ảnh hưởng hoặc làm hỏng các chức năng khác.
3. **Dễ mở rộng (Open-Closed Principle):**
   - Khi hệ thống phát triển và cần thêm các chức năng built-in mới (ví dụ: Tự động gửi mail, Đồng bộ SAP, Sinh mã phiếu kế toán), ta chỉ cần tạo thêm 1 file mới implement chung Interface mà không cần sửa đổi hay chạm vào code lõi của `WorkflowEngineService`.
4. **Dễ viết Unit Test:** 
   - Việc tách biệt các file giúp viết các bộ kiểm thử tự động (Unit Test) cho từng chức năng độc lập trở nên rất đơn giản và nhanh chóng.

### Cấu trúc mã nguồn khuyến nghị (Pattern Factory / Strategy):
* Định nghĩa một Interface chung cho mọi Executor:
  ```typescript
  export interface WorkflowElementExecutor {
    execute(manager: EntityManager, txn: Transaction, payload: any, context: any): Promise<void>;
  }
  ```
* Tổ chức các file trong thư mục:
  * `backend/src/modules/workflow/executors/budget-hold.executor.ts`
  * `backend/src/modules/workflow/executors/budget-commit.executor.ts`
  * `backend/src/modules/workflow/executors/budget-cancel.executor.ts`
  * `backend/src/modules/workflow/executors/budget-adjust.executor.ts`
* Một class Factory hoặc Registry trong NestJS sẽ tự động map `ScriptCode` (từ DB) sang Class Executor tương ứng để gọi chạy.

---

## Thảo luận: Viết validate kiểm tra ngân sách còn lại so với giao dịch (BA & Architect)

### 1. Phân tích Nghiệp vụ (Góc nhìn BA)
* **Mục tiêu:** Đảm bảo khi người dùng thực hiện một hành động chuyển trạng thái (ví dụ: Trình duyệt tờ trình, Phê duyệt thanh toán...), hệ thống sẽ kiểm tra xem số dư ngân sách còn lại của Rổ ngân sách liên quan có đủ để chi trả cho số tiền của giao dịch đó hay không.
* **Quy tắc tính toán Số dư khả dụng (Available Budget):**
  $$\text{Available Budget} = \text{AllocatedAmount} - (\text{EncumberedAmount} + \text{ExpendedAmount})$$
  Trong đó:
  - `AllocatedAmount`: Tổng ngân sách được giao cho kỳ.
  - `EncumberedAmount`: Tổng tiền đang bị tạm giữ (Hold).
  - `ExpendedAmount`: Tổng tiền đã thực chi (Committed).
* **Điều kiện kiểm tra:**
  - Nếu $\text{Giao dịch Amount} \le \text{Available Budget}$ $\to$ Hợp lệ, cho phép chuyển trạng thái.
  - Nếu $\text{Giao dịch Amount} > \text{Available Budget}$ $\to$ Chặn cứng (`HARD_BLOCK`) và hiển thị lỗi cảnh báo tiếng Việt tường minh cho người dùng: *"Ngân sách còn lại của kỳ không đủ để thực hiện giao dịch này. Số dư khả dụng: [X], Số tiền yêu cầu: [Y]"*.

### 2. Thiết kế Kỹ thuật (Góc nhìn Architect)
Nhờ có cấu trúc module hóa vừa quy hoạch, chúng ta sẽ áp dụng đúng mô hình Strategy/Factory cho các Validators của quy trình.

#### a. Cấu trúc thư mục mới cho Validators dưới Backend:
* Tạo thư mục chuyên biệt: `backend/src/modules/workflow/validators/`.
* Định nghĩa Interface chung `WorkflowElementValidator`:
  ```typescript
  export interface WorkflowElementValidator {
    validate(manager: EntityManager, txn: Transaction, payload: any, context?: any): Promise<void>;
  }
  ```
* Tạo Validator cụ thể: `BudgetRemainingValidator` (`budget-remaining.validator.ts`):
  - Tìm thực thể nghiệp vụ liên kết với `txn.id` (Request, Advance, hoặc Payment) để lấy `BudgetPeriodID` và số tiền `Amount`.
  - Truy vấn số dư khả dụng của `BudgetPeriod`.
  - Thực hiện kiểm tra, nếu thiếu tiền sẽ ném ra `BadRequestException`.

#### b. Đăng ký Hệ thống:
* Đăng ký mã validator `BUDGET_REMAINING_VALIDATOR` vào bảng `WorkflowScriptRegistry` với:
  - `ScriptType = 'VALIDATOR'`
  - `IsSystem = true`
* Đăng ký `BudgetRemainingValidator` và `WorkflowValidatorFactory` vào `WorkflowModule`.

#### c. Tích hợp vào Workflow Engine:
* Cập nhật `WorkflowEngineService.executeTransition` để tự động chạy các Validators được cấu hình trong properties của Transition trước khi cho phép lưu thay đổi trạng thái:
  ```typescript
  // Check validators
  if (properties?.validators && Array.isArray(properties.validators)) {
    for (const val of properties.validators) {
      const validator = this.validatorFactory.getValidator(val.type || val.ScriptCode);
      if (validator) {
        await validator.validate(manager, txn, payload, { currentUser });
      }
    }
  }
  ```








