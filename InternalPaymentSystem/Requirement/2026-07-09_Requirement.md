### Requirement: Tính năng Chỉnh sửa Tờ trình (Edit Request) theo Workflow PropertiesJSON
- **Mục tiêu**: Bổ sung nút 'Chỉnh sửa' trong trang Chi tiết Tờ trình Mua sắm.
- **Điều kiện hoạt động**: Dựa vào `PropertiesJSON.editable` của Trạng thái (WorkflowStatus) hiện tại.
- **Hành vi**: 
  - Nếu `editable: true` -> Hiện nút Sửa, khi click vào thì mở khoá các trường nhập liệu để người dùng sửa đổi và Lưu lại.
  - Nếu `editable: false` -> Ẩn nút Sửa, form bị disable hoàn toàn (Như hiện tại).

### Requirement: Thêm Lịch sử Điều chỉnh (Jira-like Audit Log) và Lưu lịch sử Edit
- **Mục tiêu**:
  - Ghi nhận lịch sử mỗi khi user click Edit và Lưu tờ trình vào Tiến trình phê duyệt (WorkflowHistory).
  - Thêm một module/Popup Drawer "Lịch sử điều chỉnh" để tracking chi tiết những trường dữ liệu nào bị thay đổi (từ giá trị cũ sang giá trị mới).
- **Vấn đề Hiệu suất (Scalability)**:
  - Bảng Audit Log nếu dùng chung cho toàn bộ Transaction và Master Data sẽ phình to rất nhanh (hàng triệu records).
- **Giải pháp Thống nhất**:
  - Tách biệt: Chỉ Audit các Entity thuộc loại Transaction (Ví dụ: Request, Payment). Không dùng chung bảng này cho Master Data (Master Data nếu cần sẽ có bảng Audit riêng).
  - Đánh Index trên `TransactionID`. Với Database PostgreSQL/MySQL, việc query một bảng 1-10 triệu dòng bằng Index (`WHERE TransactionID = '...'`) sẽ chỉ mất dưới 5ms, hoàn toàn không gây chậm khi mở Popup Drawer của một Transaction cụ thể.
  - Về lâu dài có thể áp dụng Table Partitioning (chia partition theo năm/tháng) nếu bảng vượt ngưỡng 50 triệu dòng.
  - UI: Dùng Popup Drawer để hiển thị Lịch sử điều chỉnh.

### Architecture Evaluation: Database & Indexing Strategy cho Audit Log
Dựa trên phân tích các hệ thống ERP/Phần mềm lớn trên thị trường, chúng ta có 4 mô hình thiết kế chính:

#### 1. Mô hình EAV / Delta Logging (Jira)
- **Cách làm**: Dùng 2 bảng. Bảng `ChangeGroup` lưu thông tin lần sửa (Ai sửa, Khi nào). Bảng `ChangeItem` lưu chi tiết từng trường bị đổi (Tên trường, Giá trị cũ, Giá trị mới).
- **Ưu điểm**: Cấu trúc rất chuẩn để render UI dạng Jira History.
- **Nhược điểm**: Bùng nổ số lượng bản ghi (Record bloat). Một lần bấm Save sửa 5 trường dữ liệu sẽ sinh ra 1 dòng ChangeGroup + 5 dòng ChangeItem (Tổng = 6 dòng). Bảng sẽ tăng kích thước cấp số nhân.

#### 2. Mô hình Shadow Tables / Database Triggers (Oracle ERP, SAP)
- **Cách làm**: Cứ mỗi bảng chính (ví dụ `Requests`), tạo một bảng Shadow (`Requests_Audit`). Dùng DB Trigger để tự động copy nguyên 1 row dữ liệu cũ vào bảng Shadow mỗi khi có update.
- **Ưu điểm**: An toàn tuyệt đối, không code logic ở Backend, 100% dữ liệu được audit.
- **Nhược điểm**: Gấp đôi số lượng bảng trong DB. Cực kỳ khó để query và tìm ra "Trường nào đã thay đổi" (vì phải viết code so sánh 2 dòng dữ liệu với nhau). Không phù hợp để làm giao diện Popup UI thân thiện.

#### 3. Mô hình Activity Stream (Odoo)
- **Cách làm**: Gộp chung hệ thống Tracking với hệ thống Chat/Message (`mail.message` và `mail.tracking.value`). Sử dụng Polymorphism (`model_name`, `res_id`) để map bất kỳ bảng nào vào.
- **Ưu điểm**: Trải nghiệm UI thống nhất (vừa chat, vừa xem log).
- **Nhược điểm**: Schema rất phức tạp, JOIN nhiều bảng để lấy dữ liệu. Dễ trở thành "cổ chai" (Bottleneck) khi mọi giao dịch đều đổ vào 1 bảng duy nhất.

#### 4. Mô hình Modern JSONB (Phù hợp nhất cho PostgreSQL / Hệ thống này)
- **Cách làm**: Tạo 1 bảng duy nhất `TransactionAuditLog`. Gom toàn bộ các thay đổi của 1 lần bấm Save thành một mảng JSON lưu vào cột `ChangesJSON`.
  Ví dụ: `[{ field: 'Title', old: 'A', new: 'B' }, { field: 'Amount', old: 10, new: 20 }]`
- **Ưu/Nhược điểm**:
  - **Mỗi lần Save = 1 dòng duy nhất trong DB** (Giảm bùng nổ dữ liệu so với Jira).
  - Tận dụng sức mạnh native của kiểu dữ liệu JSONB trong PostgreSQL.
  - Phù hợp hoàn hảo để đổ ra UI (Duyệt mảng JSON bằng Javascript trên Frontend cực nhanh).
- **Chiến lược Index tối ưu (Indexing Strategy)**:
  1. `B-Tree Index` trên cột `TransactionID`: Để khi user mở Popup, DB tìm đúng các log của Transaction đó trong thời gian < 5ms (Kể cả bảng có 100 triệu dòng).
  2. `B-Tree Index` trên `CreatedAt`: Để sắp xếp (ORDER BY) thời gian mới nhất lên đầu.
  3. `GIN Index` (Tuỳ chọn) trên cột `ChangesJSON`: Dùng cho tương lai nếu muốn làm tính năng "Tìm tất cả tờ trình mà trường Tiêu Đề từng bị đổi".

**=> QUYẾT ĐỊNH**: Chúng ta sẽ sử dụng **Mô hình 4 (Modern JSONB)**. Nó cân bằng hoàn hảo giữa hiệu năng (ít sinh rác DB), dễ làm UI, và tận dụng tối đa thế mạnh của PostgreSQL.

### Mở rộng: Khả năng tương thích với SQL Server (MSSQL)
Nếu hệ thống chuyển sang dùng **SQL Server**, Mô hình 4 vẫn hoạt động hoàn hảo và là lựa chọn tốt nhất. Tuy SQL Server không có kiểu dữ liệu `JSONB` native như PostgreSQL, nhưng từ SQL Server 2016 trở đi, nó quản lý JSON rất tốt thông qua kiểu `NVARCHAR(MAX)` kết hợp với các hàm xử lý JSON (`JSON_VALUE`, `OPENJSON`).

- **Về lưu trữ & TypeORM**: TypeORM tự động map cột kiểu `json` thành `NVARCHAR(MAX)` trong SQL Server và tự động parse object/array qua lại. Code Backend hoàn toàn **không cần sửa một dòng nào**.
- **Hiệu năng tải Popup Drawer**: Khi user mở lịch sử của 1 tờ trình, câu query `WHERE TransactionID = '...'` dùng B-Tree Index (Non-Clustered Index) như bình thường. SQL Server chỉ dùng Index để tìm ra các dòng record, sau đó ném thẳng chuỗi `NVARCHAR(MAX)` chứa JSON về cho NodeJS xử lý. Tốc độ vẫn là **dưới 5ms**, không suy giảm so với PostgreSQL.
- **Giới hạn duy nhất (và cách khắc phục)**: SQL Server không có `GIN Index` để index toàn bộ cục JSON. Nếu tương lai muốn tìm kiếm "Liệt kê các Tờ trình từng sửa cột Amount", bạn sẽ dùng kỹ thuật **Computed Column** (Tạo một cột ảo trích xuất `Amount` từ JSON) và đánh Index B-Tree lên cột ảo đó. Hiệu năng vẫn đảm bảo tuyệt đối.
- **Partitioning**: SQL Server hỗ trợ Table Partitioning rất mạnh mẽ (chia theo tháng/năm) tương tự PostgreSQL.

### Thực tiễn Hệ thống (Case Study từ Dữ liệu thực tế của Khách hàng)
Theo số liệu thống kê từ hệ thống Jira của khách hàng (hoạt động từ 04/2018 đến nay - tương đương 8 năm):
- Số lượng Giao dịch (Issues/Transactions): ~104.671 giao dịch cho 5 module nghiệp vụ.
- Số lượng Log (Audit records) trung bình: 20 - 50 records / 1 giao dịch.
- **Tổng số Log dự kiến theo mô hình Jira (EAV)**: 104.671 x 50 = **~5,2 triệu dòng (Records)** trong vòng 8 năm.

**Đánh giá với Mô hình 4 (Modern JSONB)**:
- Cơ chế của Mô hình 4 là gom toàn bộ các thay đổi của 1 lần bấm "Lưu" (dù đổi 1 hay 10 trường dữ liệu) vào duy nhất **1 dòng DB**.
- Do đó, số lượng dòng thực tế sinh ra trong bảng `TransactionAuditLog` sẽ còn **ÍT HƠN RẤT NHIỀU** so với con số 5,2 triệu dòng của Jira (ước tính chỉ còn khoảng 1 - 2 triệu dòng cho 8 năm).
- Với một Database Server hiện đại (PostgreSQL hoặc SQL Server), một bảng có 1-5 triệu dòng được xem là bảng kích thước "Nhỏ đến Trung bình". Index B-Tree của bảng này sẽ nằm trọn vẹn trong RAM (vài chục MB), giúp truy vấn `WHERE TransactionID = '...'` gần như tức thì (dưới 1ms). 
- => **Kết luận thực tiễn**: Kiến trúc Mô hình 4 dư sức gánh vác vòng đời dự án này trong 20-30 năm tới mà không hề hấn gì, kể cả khi chưa áp dụng Partitioning!
