# MASTER SYSTEM REQUIREMENTS - HỆ THỐNG THANH TOÁN NỘI BỘ

Tài liệu này cung cấp bức tranh tổng thể (Big Picture) của toàn bộ hệ thống Thanh toán nội bộ, được dịch ngược và phân tích từ thiết kế CSDL `Budget_V4.ndm2`. Hệ thống được thiết kế theo chuẩn ERP thu nhỏ với tính module hóa cực cao, chia thành 7 phân hệ (Domains) gắn kết chặt chẽ với nhau.

---

## BỨC TRANH TỔNG THỂ (THE BIG PICTURE)

Hệ thống xoay quanh 1 lõi duy nhất: **Dòng chảy của Yêu cầu (Request) và Dòng chảy của Tiền (Budget/Transaction)**.
Khi một nhân viên tạo một Yêu cầu Mua sắm (Request) hoặc Tạm ứng (Advance), yêu cầu đó sẽ bị chi phối bởi một Quy trình động (**Workflow**). Trên mỗi bước đi của Workflow, hệ thống sẽ gọi các hàm (**Post-functions/Validators**) để kiểm tra xem **Ngân sách (Budget)** có đủ hay không, và xin chữ ký điện tử từ **Cây phê duyệt (ApprovalTree)**. Nếu tất cả hợp lệ, tiền sẽ được xuất/chi và ghi nhận lại vào Sổ cái (**Transaction**).

---

## 7 PHÂN HỆ CỐT LÕI CỦA HỆ THỐNG

### 1. Phân hệ Cơ cấu tổ chức & Người dùng (Org / User Management)
- **Tables:** `Employee`, `Department`, `AprrovalPosition`
- **Vai trò:** Quản lý danh tính, phòng ban và chức danh phê duyệt. Mọi giao dịch, tờ trình đều phải gắn với một `Employee` (Người đề nghị) và thuộc một `Department`.

### 2. Phân hệ Danh mục Hàng hóa & Chi phí (Catalog Management)
- **Tables:** `Expense`, `ExpenseCategory`, `ExpenseSubCategory`, `Product`, `ProdcutCategory`, `ProductSubCategory`, `ProductUnit`, `Unit`
- **Vai trò:** Chuẩn hóa toàn bộ "lý do tiêu tiền". Người dùng không được gõ text tự do mà phải chọn mua `Product` gì, hoặc tiêu tiền cho `Expense` (Khoản mục chi phí) nào. Điều này giúp báo cáo tài chính cuối năm được bóc tách chính xác.

### 3. Phân hệ Ngân sách (Budget Management)
- **Tables:** `Period`, `Budget`, `BudgetPeriod`, `BudgetTransaction`, `BudgetApprovalTree`, `BudgetTransfer`, `BudgetChange`
- **Vai trò:** "Hồ chứa nước" của doanh nghiệp.
  - CFO/Admin định nghĩa các **`Period`** (Quý 1, Vụ HT2021) và các **`Budget`** (Quỹ).
  - Bơm tiền vào **`BudgetPeriod`** thông qua Excel Matrix.
  - Bất cứ khi nào có phiếu xin tiền, hệ thống ghi nhận vào **`BudgetTransaction`** để tạm giữ (Hold) hoặc trừ hẳn (Spend).
  - Cho phép điều chuyển (`BudgetTransfer`) hoặc điều chỉnh (`BudgetChange`) khi có biến động.

### 4. Phân hệ Lõi Vận hành (Core Operations: Purchasing, Payment & Advance)
- **Tables:** `Request`, `RequestDetail`, `RequestDetailPurchase`, `RequestTemplate`, `RequestTemplateDetail`, `Purchase`, `PurchaseDetail`, `Payment`, `PaymentDetail`, `Advance`, `AdvancePayment`
- **Vai trò:** Nơi User tương tác hàng ngày. Bao gồm 3 luồng nghiệp vụ chính:
  1. **Đề nghị Mua sắm (`Request` / `Purchase`):** Mua tài sản, thiết bị...
  2. **Đề nghị Tạm ứng (`Advance`):** Xin ứng tiền trước khi đi công tác/thực hiện dự án.
  3. **Đề nghị Thanh toán (`Payment`):** Thanh toán cho nhà cung cấp hoặc hoàn ứng (`AdvancePayment`).
  - Hỗ trợ tạo từ mẫu (`RequestTemplate`) để tiết kiệm thời gian nhập liệu.

### 5. Phân hệ Quy trình Động (Workflow Engine)
- **Tables:** `Workflow`, `WorkflowStatus`, `Transition`, `TransitionCondition`, `TransitionFunction`, `TransitionValidator`, `WorkflowHistory`, `WorkflowStatusTransition`
- **Vai trò:** Trái tim của hệ thống. 
  - Thay vì hardcode trạng thái (Draft -> Pending -> Approved), Admin có thể tự vẽ luồng (`Workflow`), định nghĩa các trạng thái (`WorkflowStatus`) và các dây nối (`Transition`).
  - Trên các dây nối, gắn các Điều kiện chặn (`TransitionValidator`) hoặc Hàm tự động chạy (`TransitionFunction` - ví dụ: Hàm tự động trừ tiền ngân sách khi chuyển status sang Approved).

### 6. Phân hệ Cây Phê Duyệt (Approval Matrix)
- **Tables:** `ApprovalTree`, `Approval`, `ApprovalDetail`, `ApprovalGroup`, `ApprovalGroupDetail`, `ApprovalMapping`, `ApprovalTransactionHistory`
- **Vai trò:** Định nghĩa xem "Ai ký duyệt cái gì". 
  - Một `ApprovalTree` có thể có nhiều Node (`ApprovalDetail`), quy định Cấp 1 là Trưởng phòng, Cấp 2 là Giám đốc. 
  - Cho phép map linh hoạt `ApprovalTree` với `Budget` (`BudgetApprovalTree`), nghĩa là Tiêu tiền của Quỹ Marketing thì Giám đốc Marketing duyệt, tiêu tiền Quỹ IT thì Giám đốc IT duyệt.

### 7. Phân hệ Kế toán & Sổ cái (Transaction Engine)
- **Tables:** `Status`, `Transaction`, `TransactionLink`, `TransactionType`, `TransactionTypeCategory`
- **Vai trò:** Điểm đến cuối cùng. Khi mọi thứ đã được duyệt, hệ thống sinh ra các bút toán (`Transaction`) ghi nhận dòng tiền thực tế để đồng bộ với phần mềm Kế toán (MISA/ERP) hoặc phục vụ đối soát.

---

## LIÊN KẾT LUỒNG CHẢY (THE WORKFLOW IN ACTION)

Ví dụ 1 luồng thực tế đi qua 7 phân hệ:
1. Nhân viên A thuộc phòng Marketing (**Org**) tạo 1 `Advance` xin tạm ứng 50 triệu cho khoản mục `Expense` = Chạy Quảng Cáo (**Catalog**).
2. Hệ thống kiểm tra quỹ Marketing (`BudgetPeriod`) xem còn đủ 50 triệu không (**Budget**).
3. Người dùng ấn "Submit". Trạng thái `Advance` nhảy từ Draft -> Pending theo **Workflow**.
4. Quá trình nhảy trạng thái trigger một `TransitionFunction` làm lệnh đóng băng (HOLD) 50 triệu trong `BudgetTransaction` (**Workflow & Budget**).
5. Hệ thống tra cứu `BudgetApprovalTree` để biết luồng duyệt này cần Trưởng phòng Marketing và CFO ký. Lần lượt gửi noti cho các cấp (**Approval**).
6. Khi CFO ký duyệt cuối cùng, trạng thái `Advance` -> Approved. Lệnh chi tiền được ghi nhận vào `Transaction` (**Transaction Engine**). Tiền trong `BudgetPeriod` chính thức bị trừ (SPENT).

---

## KẾT LUẬN & ĐỀ XUẤT (DÀNH CHO BẠN)

Bạn hoàn toàn đúng. Nếu chỉ chăm chăm vào làm màn hình Budget mà không nhìn thấy sự kết dính với Workflow và Approval thì hệ thống sẽ bị "vỡ" khi ráp nối. Thiết kế V4 này thực sự là một hệ thống Masterpiece về độ linh hoạt.

> [!IMPORTANT]
> **Hướng đi tiếp theo:**
> Từ bức tranh tổng thể này, tôi đề xuất chúng ta sẽ phát triển phần mềm theo trình tự **Từ Lõi đến Vỏ (Bottom-Up)**:
> 1. **Phase 1: Build The Engine** (Làm Workflow Engine & Approval Matrix trước - Vì nó chi phối mọi thứ).
> 2. **Phase 2: Build The Lake** (Làm Budget & Master Data - Nguồn tiền).
> 3. **Phase 3: Build The Pipes** (Làm Purchasing, Advance, Payment - Nơi dòng tiền chảy qua).
> 
> Bạn có đồng ý với góc nhìn kiến trúc tổng thể và lộ trình 3 Phase này không? Mời bạn xem tài liệu ở bên phải!
