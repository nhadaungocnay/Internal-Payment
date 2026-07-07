# THIẾT KẾ LOGIC BACKEND: MODULE NGÂN SÁCH (BUDGET)
*Vai trò phối hợp: Business Analyst, Backend Engineer, Systems Architect*
*Thư mục làm việc: `~/NewSys/Module/Budget`*

---

## 1. TỔNG QUAN KIẾN TRÚC BACKEND
- **Mô hình:** Module độc lập (Microservice-ready) phát triển trên nền tảng NestJS.
- **ORM:** TypeORM.
- **Nguyên lý Cốt lõi (Golden Rules):** 
  - **Transactional Boundaries:** Mọi thay đổi liên quan đến tiền bạc phải chạy trong ACID Database Transaction. Nếu một thao tác sụp, toàn bộ chuỗi phải Rollback.
  - **No DELETE/UPDATE Ledger:** Không bao giờ dùng Hard Delete hoặc Soft Delete cho sổ cái. Mọi thao tác sửa đổi dữ liệu đã ghi sổ bắt buộc dùng **Reversal Entry (Bút toán đảo)**.

## 2. XỬ LÝ NGHIỆP VỤ LÕI: ENCUMBRANCE ACCOUNTING (RỔ TIỀN)

Bài toán cốt lõi là Quản lý Vòng đời Giữ chỗ Ngân sách (Encumbrance Lifecycle). Backend phải tính toán trên 3 cột của bảng `BudgetPeriod`: `AllocatedAmount` (Cấp ban đầu), `EncumberedAmount` (Đang giữ chỗ), `ExpendedAmount` (Đã thực chi). 
*Số dư khả dụng (Available) luôn tính runtime: `Allocated - Encumbered - Expended`.*

### Flow xử lý thay đổi trạng thái Tờ trình (Request/Payment/Advance):
### Flow xử lý thay đổi trạng thái Tờ trình (Request/Payment/Advance):
**Cơ sở xác định (Trigger Mechanism):** Toàn bộ việc cộng/trừ ngân sách được kích hoạt dựa hoàn toàn vào **TRANSITION (Bước nhảy chuyển trạng thái)** của Workflow thông qua cơ chế **Post-Function (Hành động hậu kỳ)** mang phong cách Jira-style. Backend KHÔNG lắng nghe ngầm sự thay đổi của cột Status.

*Quản trị viên Workflow sẽ cấu hình gắn các đoạn Code Script vào trực tiếp các Nút bấm (Transitions) trên UI:*

1. **Khi user ấn nút "Trình duyệt" (Submit Transition):** 
   - *Cơ chế:* Cấu hình gắn Post-Function `HoldBudgetScript` vào Transition "Submit".
   - *Hành động Backend:* Ngay khi Transition này chạy xong, Workflow Engine kích hoạt script. Nó sẽ gọi Budget Service để: Tăng `EncumberedAmount` (Cũ + Số tiền mới), và Insert 1 record vào `BudgetTransaction` với Status = `HOLD` (Giữ chỗ). Số dư khả dụng lập tức giảm.

2. **Khi sếp ấn "Duyệt" (Final Approve Transition) hoặc Kế toán ấn "Chi tiền" (Pay Transition):**
   - *Cơ chế:* Gắn Post-Function `CommitBudgetScript` vào các Transition mang tính chất chốt hạ này.
   - *Hành động Backend:* Workflow Engine kích hoạt script. Budget Service thực hiện: Giảm `EncumberedAmount` (Giải phóng giữ chỗ), Tăng `ExpendedAmount` (Ghi nhận thực chi). Cập nhật record `BudgetTransaction` đang từ `HOLD` -> `COMMITTED`. Nếu là Payment, ghi thêm 1 dòng vào `Transaction` (Sổ cái trung tâm).

3. **Khi sếp ấn "Từ chối" (Reject Transition) hoặc User ấn "Hủy" (Cancel Transition):**
   - *Cơ chế:* Gắn Post-Function `ReleaseBudgetScript` vào các Transition mang tính chất hủy bỏ.
   - *Hành động Backend:* Workflow Engine kích hoạt script. Budget Service thực hiện: Giảm `EncumberedAmount` (Trả lại tiền bị hold). Cập nhật record `BudgetTransaction` thành `CANCELLED`. Số dư khả dụng của quỹ tự động phục hồi.

**Lợi thế tuyệt đối của Kiến trúc Transition-Driven:** 
Việc dựa vào Transition thay vì Status giúp tách bạch Logic. Dù sau này BA có thêm hàng chục Status mới (Ví dụ: "Chờ sếp A duyệt", "Chờ sếp B duyệt"), thì Backend không cần sửa code. Tiền trong quỹ chỉ biến động khi có ai đó bấm vào đúng cái Transition có gắn Post-Function Ngân sách!

### Xử lý Đồng thời (Concurrency & Deadlocks - Rất Quan Trọng)
Trong kiến trúc Asynchronous của Node.js, nếu 2 user cùng ấn Submit rút 50 triệu từ Quỹ đang còn đúng 50 triệu vào cùng một tích tắc (Milisecond): Cả 2 request sẽ cùng đọc số dư 50 triệu, cùng cho qua, dẫn đến âm quỹ.

**Giải pháp bắt buộc (Pessimistic Locking):**
Tại hàm Post-Function xử lý nghiệp vụ SUBMIT, Backend phải:
1. Mở một `QueryRunner` Transaction.
2. Query lấy thông tin Quỹ bằng cờ khóa Row-level: `.setLock("pessimistic_write")` *(tương đương câu lệnh SQL `SELECT ... FOR UPDATE`)*.
3. Lúc này, Transaction của User A khóa dòng Quỹ đó lại. Transaction của User B bị ép phải "Đợi" (Wait).
4. User A chạy xong, trừ tiền, Commit DB -> Mở khóa.
5. User B được nhả khóa, đọc lại DB thì thấy Quỹ đã hết tiền -> Văng lỗi. Đảm bảo quỹ luôn được bảo toàn tuyệt đối!

## 3. LOGIC CHẶN NGÂN SÁCH (OVER-BUDGET CONTROL)

Logic kiểm tra vượt ngân sách được **TÁCH RỜI** khỏi code cứng của Backend và giao cho Workflow Engine (Sử dụng bảng `WorkflowScriptRegistry`).

- **Quy trình hoạt động (Runtime Check):**
  1. Khi nhận Request kích hoạt Transition "Submit", Workflow Engine gọi Validator Script tương ứng.
  2. Script gọi sang Budget Service: `budgetService.getPeriodInfo(periodId)`.
  3. Script tự thực hiện phép trừ kiểm tra Available Amount. Nếu phát hiện tiêu vượt:
     - Đọc trường `OverBudgetPolicy` từ `BudgetPeriod`.
     - Nếu `HARD_BLOCK`: Script ném ra mã lỗi `throw new Error("OVER_BUDGET")`. *(Lưu ý: Nội dung text Popup hiển thị trên màn hình KHÔNG code cứng trong Backend. Thay vào đó, trên giao diện cấu hình Workflow của hệ thống, BA/Admin sẽ tự soạn thảo nội dung thông báo lỗi cho luồng duyệt này. Khi Script bắn mã lỗi, Frontend sẽ nhận diện và bốc câu thông báo do Admin đã cấu hình ra để hiển thị. Giúp UI/UX cực kỳ linh động!)* Giao dịch bị rollback.
     - Nếu `REQUIRE_MANAGER_APPROVAL`: Script chạy hàm gán Context/Variable cho luồng duyệt: `workflow.variables.push({requireBudgetManager: true, managerId: budgetManagerId})`. Backend lưu lại trạng thái, Tờ trình rẽ ngang sang cho Manager duyệt.
     - Nếu `ALLOW_ALL`: Script cho qua, nhưng trigger Event Emitter (Message Queue) ném tín hiệu cho Notification Service bắn Email/App Push Notification đến `budgetManagerId`.

## 4. XỬ LÝ LOGIC ĐIỀU CHUYỂN VÀ ĐIỀU CHỈNH (TRANSFER & CHANGE)

Tương tự như Request/Payment, toàn bộ nghiệp vụ này không code chìm, mà được cắm vào **Post-Function** trên các Workflow của Tờ trình Điều chuyển/Điều chỉnh.

### 4.1. Điều chuyển (`BudgetTransfer`)
- *Cơ chế:* Cấu hình gắn Script `TransferBudgetScript` vào Bước nhảy (Transition) "Approve" (Duyệt cuối cùng) của Workflow Điều chuyển.
- *Hành động Backend:* Khi Script được kích hoạt:
  1. Mở TypeORM Transaction (Kèm cờ khóa Row-level `pessimistic_write`).
  2. Quỹ A (Nguồn): Trừ `AllocatedAmount` -> Insert `BudgetTransaction` với Amount mang dấu **ÂM (-)** (Kèm `TransactionTypeID` = Loại "Chuyển ngân sách").
  3. Quỹ B (Đích): Cộng `AllocatedAmount` -> Insert `BudgetTransaction` với Amount mang dấu **DƯƠNG (+)** (Kèm `TransactionTypeID` = Loại "Chuyển ngân sách").
  4. Commit DB. (Đảm bảo tính bảo toàn tài sản nguyên vẹn).

### 4.2. Điều chỉnh (`BudgetChange`)
Đóng vai trò điều tiết quy mô quỹ (Bơm thêm/Cắt xén) HOẶC ghi nhận các khoản chi phí chìm/đột xuất mà không qua tờ trình Payment.
- *Cơ chế:* Cấu hình gắn Script `ChangeBudgetScript` vào Transition "Approve" của Workflow Điều chỉnh.
- *Hành động Backend:* Khi Script được kích hoạt, hệ thống sẽ mở TypeORM Transaction (`pessimistic_write`), kiểm tra biến `TransactionTypeID` do Tờ trình truyền vào và rẽ 2 nhánh:

  **Nhánh 1: Nếu TransactionType = "Điều chỉnh kế hoạch" (Plan Adjustment)**
  - Mục đích: Bơm thêm tiền hoặc thu hồi bớt vốn kế hoạch.
  - Action: Tuyệt đối KHÔNG ghi đè cộng/trừ làm mất số gốc của cột `AllocatedAmount` trong bảng `BudgetPeriod`.
  - Chỉ ghi 1 record vào `BudgetTransaction` (Kèm `TransactionTypeID` này). Khi lên báo cáo, BI sẽ tự map loại giao dịch này vào cột **Ngân sách kế hoạch**.

  **Nhánh 2: Nếu TransactionType = "Điều chỉnh ngân sách" (Budget Adjustment/Actual Cost)**
  - Mục đích: Ghi nhận một khoản đã lỡ chi hoặc chi phí chìm.
  - Action: Tuyệt đối KHÔNG cộng thẳng vào cột `ExpendedAmount` làm mất dấu vết.
  - Ghi 1 record vào `BudgetTransaction` (Kèm `TransactionTypeID` này). Khi lên báo cáo, BI sẽ tự map dòng này vào cột **Thực chi**.
  - **BẮT BUỘC:** Ghi thêm 1 record vào Sổ cái trung tâm **`Transaction`** (Status: `POSTED`). Điều này cực kỳ quan trọng để đảm bảo báo cáo P&L cuối năm lên đủ số.

## 5. CHUẨN HÓA NGƯỢC (DENORMALIZATION) CHO SỔ CÁI CHI PHÍ
Để đảm bảo Tốc độ truy xuất cho BI / Báo cáo là Nhanh nhất (O(1) Joins):
- Khi có một lệnh Insert vào bảng `ExpenseTransaction` (Sổ cái chi phí).
- Backend (Tại Service Layer hoặc Entity Subscriber) lấy `ExpenseID` (Mã hạng mục) do user truyền vào.
- Tự động gọi hàm tra ngược lên bảng Danh mục: `ExpenseID -> ExpenseSubCategoryID -> ExpenseCategoryID`.
- Ghi đè (Stamp) luôn 3 ID này vào bản ghi của `ExpenseTransaction`. Khi lên báo cáo Cấp 1, Cấp 2, hệ thống chỉ cần đè đầu duy nhất 1 bảng Sổ cái ra để `GROUP BY` cực kỳ nhẹ nhàng.
