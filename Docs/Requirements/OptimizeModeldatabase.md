# KIẾN NGHỊ TỐI ƯU HÓA & TINH GỌN MÔ HÌNH DATABASE

Từ góc độ một **Database/System Architect** đã nghiên cứu các hệ thống ERP lớn như SAP, Odoo, Oracle và Salesforce, tôi đánh giá mô hình `Budget_V4.ndm2` của bạn đạt 9/10 điểm về tính năng và độ linh hoạt. 

Tuy nhiên, để đạt 10/10 về độ **Tinh gọn (Lean)**, **Hiệu năng (Performance)** và **Dễ bảo trì (Maintainability)**, hệ thống hiện tại đang bị "thừa cân" ở một số chỗ do thiết kế quá cẩn thận. Dưới đây là 3 kiến nghị tối ưu hóa (Refactoring) mà bạn nên cân nhắc trước khi chốt hạ Database.

---

## 1. Loại bỏ Dữ liệu dư thừa (De-normalization vs 3NF)

**Hiện trạng:**
Hầu như TẤT CẢ các bảng giao dịch (như `Request`, `Advance`, `Payment`, `BudgetPeriod`...) đều đang lưu trữ cùng lúc cả 3 trường: `ID`, `Code`, `Name`.
*Ví dụ trong bảng Request:* `DepartmentID`, `DepartmentCode`, `DepartmentName` | `RequesterID`, `RequesterCode`, `RequesterName` | `BudgetPeriodID`, `BudgetPeriodCode`, `BudgetPeriodName`.

**Vấn đề:**
- Cách làm này phù hợp với Data Warehouse (OLAP) để xuất báo cáo nhanh, nhưng **vi phạm chuẩn 3NF** trong CSDL giao dịch (OLTP).
- Gây phình to dung lượng ổ cứng (Database size).
- **Rủi ro Dữ liệu rác (Data Anomaly):** Nếu phòng "Marketing" đổi tên thành "Growth Marketing", bạn sẽ phải viết script update lại hàng triệu dòng trong các bảng `Request`, `Advance`, `Payment`. Nếu sót, dữ liệu sẽ bất nhất.

**🔥 Đề xuất Tối ưu:**
- **Xóa toàn bộ các cột `***Code` và `***Name` khỏi các bảng Giao dịch (Transaction Tables).**
- Chỉ giữ lại cột `***ID` (Foreign Key). Khi cần hiển thị trên UI, Backend Node.js/TypeORM sẽ dùng cơ chế `JOIN` (hoặc `Relations` trong TypeORM) để kéo Tên và Mã ra cực kỳ dễ dàng và chuẩn xác.

---

## 2. Rút gọn cấu trúc ApprovalGroup (Lược bỏ bảng trung gian)

**Hiện trạng:**
Luồng liên kết hiện tại: `WorkflowStatus` -> `ApprovalGroup` -> `ApprovalGroupDetail` -> `ApprovalTree`.
Comment của bạn ghi rõ: *"Chỉ tồn tại duy nhất 1 Cây phê duyệt trong Nhóm phê duyệt"*.

**Vấn đề:**
Nếu mối quan hệ giữa `ApprovalGroup` và `ApprovalTree` luôn là 1-1, thì việc sinh ra bảng `ApprovalGroup` và `ApprovalGroupDetail` là sự **trừu tượng hóa quá mức (Over-engineering)**, khiến Backend phải JOIN qua 3 bảng chỉ để tìm ra ai là người duyệt.

**🔥 Đề xuất Tối ưu:**
- **Xóa bỏ hoàn toàn bảng `ApprovalGroup` và `ApprovalGroupDetail`.**
- Gắn trực tiếp cột `ApprovalTreeID` vào bảng `WorkflowStatus` (hoặc `TransitionFunction`).
- Bảng `ApprovalTree` vốn dĩ đã là một "Nhóm", bên trong nó đã chứa nhiều `ApprovalDetail` (người duyệt). Cắt bỏ 2 bảng trung gian này sẽ giúp hệ thống gọn đi rất nhiều và code dễ hơn gấp bội.

---

## 3. Hợp nhất Base Document (Tùy chọn nâng cao kiểu Odoo/SAP)

**Hiện trạng:**
Các bảng `Request`, `Purchase`, `Payment`, `Advance` đang có bộ khung giống hệt nhau tới 80% (đều có: `TotalAmount`, `RequesterID`, `DepartmentID`, `StatusID`, `WorkflowID`, `TransactionTypeID`...). 

**Vấn đề:**
Backend Engineer sẽ phải code lặp đi lặp lại (Boilerplate) các hàm chuyển trạng thái Workflow, hàm giữ tiền Budget cho 4 loại bảng khác nhau. Frontend cũng phải vẽ 4 bảng danh sách gần giống nhau.

**🔥 Đề xuất Tối ưu (Sử dụng Kế thừa - Table Inheritance):**
- **Cách 1 (Vừa phải):** Gom các trường dùng chung vào một Entity gốc tên là `BaseTransactionDocument` trong code TypeORM. Các bảng `Request`, `Advance`... sẽ kế thừa Entity này. (Không đổi cấu trúc DB, chỉ tối ưu Code).
- **Cách 2 (Mạnh tay kiểu Odoo):** Tạo 1 bảng duy nhất là `DocumentHeader` chứa các trường chung. Tạo bảng `DocumentDetail` chứa các dòng chi tiết (chứa `ProductID` hoặc `ExpenseID`). Các nghiệp vụ (Tạm ứng, Mua sắm, Thanh toán) chỉ khác nhau ở cột `DocumentType` và giao diện nhập liệu.

---

## 4. Tinh giản bảng Transition

**Hiện trạng:**
Có bảng master `Transition` (chứa `TransitionCode`, `TransitionName`), sau đó lại có bảng `WorkflowStatusTransition` link `Status` với `Transition`.

**Vấn đề:**
Hành động chuyển trạng thái (Transition) thường chỉ mang tính nội bộ của một Workflow (VD: Nút "Gửi duyệt", Nút "Từ chối"). Việc có hẳn 1 bảng Master Data quản lý chung các nút bấm này là không cần thiết.

**🔥 Đề xuất Tối ưu:**
- **Xóa bảng `Transition`.**
- Chuyển `TransitionCode`, `TransitionName`, `TransitionAction` trực tiếp vào bảng `WorkflowStatusTransition`. (Bảng này thực chất chính là bảng định nghĩa các Cạnh nối (Edges) trong đồ thị Workflow).

---

> [!CAUTION]
> **Quyết định của Bạn**
> 
> Việc giữ lại các cột Tên/Mã (`Code`, `Name`) ở các bảng giao dịch là thói quen phổ biến để không phải JOIN nhiều, nhưng về lâu dài là một "quả bom nổ chậm" cho hệ thống. Riêng việc xóa các cột Tên/Mã dư thừa (Mục 1) và rút gọn ApprovalGroup (Mục 2) là **ĐẶC BIỆT KHUYẾN NGHỊ**. 
>
> Bạn có muốn tôi tiến hành **Refactor (Cắt tỉa) lại cấu trúc Entity TypeORM** theo hướng Tinh gọn này, hay bạn vẫn muốn giữ nguyên cấu trúc an toàn như thiết kế gốc? Mời bạn đưa ra quyết định!
