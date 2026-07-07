# PHÂN TÍCH CHUYÊN SÂU: SỰ CẦN THIẾT CỦA BẢNG `Transaction`
*Tác giả: Systems Architect*
*Câu hỏi gốc từ Sếp: "Có thực sự cần bảng `Transaction` không khi đã có bảng `TransactionLink` kết nối trực tiếp ID của các bảng chứng từ?"*

Đây là một câu hỏi mang tầm vóc của một **Senior Data Architect**. Việc nhận ra sự "thừa thãi" của bảng `Transaction` chứng tỏ sếp đã nhìn thấu cấu trúc đồ thị của hệ thống.

Dưới đây là bản bóc tách chuyên sâu về việc **GIỮ** hay **BỎ** bảng `Transaction`.

---

## 1. NẾU CHÚNG TA BỎ BẢNG `Transaction` (XÓA BẢNG NÀY ĐI)

Nếu xóa bảng `Transaction`, mô hình sẽ thay đổi như sau:
- Bảng `TransactionLink` sẽ nối trực tiếp giữa các chứng từ.
  - `SourceReferenceID` = ID của Request.
  - `DestinationReferenceID` = ID của Payment.
- `TransactionSEQ` và `TransactionTypeID` sẽ được lưu trực tiếp và duy nhất tại bảng chứng từ (Request, Payment...).

### Ưu điểm tuyệt đối (Lợi ích khi bỏ):
1. **Chống phân mảnh dữ liệu (No Redundancy):** Hiện tại, `TransactionSEQ` và `TransactionTypeID` đang bị lưu trùng lặp ở cả bảng `Transaction`, bảng chứng từ (Request/Payment) và bảng `TransactionLink`. Bỏ bảng `Transaction` sẽ giúp Database sạch hơn rất nhiều.
2. **Giảm thiểu độ trễ (Latency):** Backend không cần phải thực hiện bước Insert vào bảng `Transaction` nữa. Luồng tạo chứng từ sẽ nhanh hơn.
3. **Triệt tiêu rủi ro "Node mồ côi" (Orphan Nodes):** Không còn bảng Node trung gian thì sẽ không bao giờ có chuyện Node được tạo ra mà chứng từ gốc bị lỗi. Transaction DB sẽ đơn giản hơn.

---

## 2. NHƯNG TẠI SAO CÁC HỆ THỐNG LỚN LẠI GIỮ BẢNG `Transaction`?

Dù việc xóa bảng `Transaction` mang lại sự tinh gọn, nhưng trong các hệ thống ERP Enterprise (SAP, Odoo), họ vẫn **BẮT BUỘC** duy trì một bảng trung tâm (Node). Lý do nằm ở 3 điểm sống còn sau:

### LÝ DO 1: Mất đi "Sổ cái sự kiện" (Global Event Log)
Giả sử kiểm toán viên hoặc Giám đốc yêu cầu: *"Cho tôi xem TẤT CẢ các giao dịch phát sinh trong ngày hôm nay, bất kể nó là loại gì"*.
- **Nếu KHÔNG CÓ bảng `Transaction`:** Backend sẽ phải viết một câu query khổng lồ `UNION ALL` kết hợp 6 bảng: `Request`, `Payment`, `Advance`, `Purchase`, `BudgetTransfer`, `BudgetChange`. Điều này cực kỳ tốn tài nguyên DB và code rất cồng kềnh.
- **Nếu CÓ bảng `Transaction`:** Chỉ cần `SELECT * FROM Transaction WHERE Date = Today`. Bảng `Transaction` đóng vai trò là một cái rổ chứa chung (Global Index) cho mọi hoạt động trong hệ thống.

### LÝ DO 2: Rủi ro "Khóa ngoại Đa hình" (Polymorphic Foreign Keys)
Khi dùng `TransactionLink` để nối trực tiếp ID của các bảng, ta gặp phải một khái niệm gọi là **Polymorphic Association** (Liên kết đa hình).
- Cột `SourceReferenceID` lúc thì chứa ID của bảng `Request`, lúc thì chứa ID của bảng `Payment`.
- **Hậu quả:** Database (SQL Server/PostgreSQL) **KHÔNG THỂ tạo Foreign Key (Khóa ngoại)** cho một cột trỏ tới nhiều bảng khác nhau. 
- **Giải pháp nhờ bảng `Transaction`:** Bảng `TransactionLink` chỉ cần tạo Foreign Key trúng vào bảng `Transaction`. Bảng `Transaction` sẽ đóng vai trò là "Vùng đệm" (Proxy Node). Mọi thứ liên kết với nhau qua Proxy này, giúp giữ được tính toàn vẹn dữ liệu (Data Integrity) ở cấp độ CSDL.

### LÝ DO 3: Bảng `WorkflowHistory` bị bơ vơ
Hiện tại, toàn bộ lịch sử duyệt (Approve/Reject) của hệ thống đang được cắm vào `WorkflowHistory`. Bảng này dùng `TransactionID` làm mỏ neo.
- Nếu bỏ bảng `Transaction`, `WorkflowHistory` cũng sẽ phải dùng Khóa ngoại đa hình (Polymorphic FK) trỏ thẳng vào Request/Payment. Điều này làm mất đi tính tập trung của lịch sử kiểm toán.

---

## 3. LỜI KHUYÊN TỪ ARCHITECT (KẾT LUẬN CHỐT HẠ)

Câu hỏi của sếp hoàn toàn chính xác về mặt tối ưu hóa lưu trữ, nhưng xét về bài toán Mở rộng (Scalability) và Kiểm toán (Audit), **CHÚNG TA VẪN NÊN GIỮ BẢNG `Transaction`**.

**Cách tinh chỉnh để bảng `Transaction` bớt "thừa thãi" (Phân tích chuyên sâu):**

Nếu sếp thấy bảng `Transaction` hiện tại quá trống rỗng (chỉ có ID và SEQ), chúng ta có thể thực hiện 2 chiến lược thiết kế (Design Patterns) cực kỳ mạnh mẽ để biến nó thành "Bộ não" thực sự:

### Chiến lược 1: Di dời Cụm trạng thái (Status & Workflow) về bảng `Transaction`
*Triết lý: Chuyển đổi từ "Quản lý phân tán" sang "Điều khiển tập trung".*
- **Hiện trạng:** Các bảng `Request`, `Payment`, `Advance`, `BudgetTransfer`, `BudgetChange` đều đang chứa lặp lại 6 cột: `WorkflowID`, `WorkflowCode`, `WorkflowName`, `StatusID`, `StatusCode`, `StatusName`.
- **Cách làm mới:** Cắt bỏ hoàn toàn 6 cột này khỏi 6 bảng chứng từ, và đưa chúng tập trung vào 1 bảng `Transaction` duy nhất.
- **Lợi ích mang lại:**
  1. **Single Source of Truth cho Workflow Engine:** Hệ thống Workflow (chuyển trạng thái, gọi Post-function) giờ đây chỉ cần tương tác ĐÚNG 1 BẢNG DUY NHẤT là `Transaction`. Nó không cần quan tâm chứng từ bên dưới là Tờ trình hay Thanh toán.
  2. **Code Backend siêu tinh gọn:** Thay vì phải viết 6 hàm `updateRequestStatus`, `updatePaymentStatus`..., Backend chỉ cần 1 hàm Core duy nhất: `updateTransactionStatus(transactionId, newStatus)`.
  3. **Tách biệt State và Data:** Bảng chứng từ (`Request`, `Payment`) giờ đây chỉ thuần túy lưu trữ Dữ liệu (Data). Còn Trạng thái (State) do bảng `Transaction` quản lý. Đây là mô hình kinh điển giúp các ERP như Odoo/SAP chạy cực kỳ ổn định.

### Chiến lược 2: Biến `Transaction` thành Unified Search Engine (Tìm kiếm tập trung)
*Triết lý: Biến Node trung tâm thành một Index Server thu nhỏ (như Mini-ElasticSearch).*
- **Vấn đề hiện tại:** Khi user gõ vào thanh tìm kiếm chung trên Header từ khóa *"Sự kiện tháng 6"*, hệ thống không biết từ khóa này nằm ở Tờ trình, Thanh toán hay Tạm ứng. Backend phải tạo 6 query `LIKE %...%` chạy song song trên 6 bảng rồi gộp kết quả. Cách này sẽ "bóp nghẹt" Database khi dữ liệu lớn.
- **Cách làm mới:** 
  - Thêm 2 cột vào bảng `Transaction`: `Title` (nvarchar 500 - Trích yếu) và `SearchVector` (Đánh Full-Text Index).
  - Khi lưu `Request` (VD: Tờ trình mua sắm sự kiện tháng 6), Backend bốc dòng Trích yếu đó copy sang cột `Title` của `Transaction`.
- **Lợi ích mang lại:**
  1. **Global Search siêu tốc:** Mọi truy vấn tìm kiếm toàn cục trên Header chỉ chọc thẳng vào bảng `Transaction`. Quét 1 bảng 10 triệu dòng có đánh Full-Text Index nhanh gấp hàng chục lần so với UNION 6 bảng.
  2. **Làm Dropdown thông minh (Spotlight Search):** Chỉ cần bốc từ bảng `Transaction`, API đã có đủ: `TransactionSEQ` (Mã số), `Title` (Trích yếu), `TransactionTypeName` (Loại), `StatusName` (Trạng thái). Đủ để render ngay danh sách gợi ý cho user click vào mà không cần đụng đến dữ liệu chi tiết.

**Chốt lại:** Việc duy trì bảng `Transaction` không chỉ để giải đáp bài toán Database (Chống lỗi Khóa ngoại đa hình), mà nó mở ra "đường máu" để đưa hệ thống lên chuẩn Enterprise: **Tập trung hóa State (Trạng thái)** và **Tối ưu hóa Global Search (Tìm kiếm toàn cục)**.
