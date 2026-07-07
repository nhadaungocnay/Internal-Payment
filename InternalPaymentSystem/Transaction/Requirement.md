# MODULE: TRANSACTION (SỔ NHẬT KÝ CHUNG & ĐỒ THỊ DÒNG TIỀN)
*Người phân tích: Business Analyst & Systems Architect*
*Nguồn dữ liệu gốc: `Docs/DatabaseModel/databaseschema.md` - Schema: Transaction (dòng 675-745)*

## 1. TỔNG QUAN NGHIỆP VỤ (BUSINESS OVERVIEW)
Module Transaction đóng vai trò là **"Trái tim"** của toàn bộ hệ thống Thanh toán nội bộ. Nó đảm nhiệm 2 trách nhiệm duy nhất:
1. **Đánh số (Sequencing):** Tự động sinh mã số giao dịch duy nhất cho mọi chứng từ trên toàn hệ thống.
2. **Vẽ đồ thị (Graph Building):** Xây dựng mạng lưới liên kết giữa các chứng từ (Request → Advance → Payment) để phục vụ truy vết kiểm toán và cấn trừ công nợ.

**Đặc điểm quan trọng nhất:** Bảng `Transaction` **KHÔNG lưu số tiền (Amount)**, **KHÔNG lưu trạng thái (Status)**. Nó thuần túy là một **Node (Nút) trong đồ thị**, hoàn toàn trừu tượng (Abstract). Toàn bộ thông tin nghiệp vụ chi tiết (Số tiền, Người yêu cầu, Ngân sách...) nằm lại ở các bảng chứng từ gốc (Request, Payment, Advance...) và trỏ ngược về `Transaction` thông qua cột `TransactionID`.

---

## 2. PHÂN TÍCH CHI TIẾT CÁC BẢNG DỮ LIỆU

### 2.1. `TransactionTypeCategory` (Nhóm loại giao dịch)
*Mục đích:* Phân nhóm cấp cao nhất cho các loại giao dịch.

| Trường chính | Kiểu | Mô tả |
|---|---|---|
| `CategoryCode` | varchar(255) | Mã nhóm (VD: `OPEX`, `CAPEX`, `INTERNAL`) |
| `CategoryName` | nvarchar(500) | Tên nhóm (VD: Chi phí Hoạt động, Chi phí Đầu tư, Giao dịch Nội bộ) |

### 2.2. `TransactionType` (Loại giao dịch)
*Mục đích:* Định nghĩa từng loại giao dịch cụ thể. **Đây là bảng cấu hình quyền năng nhất** vì nó quyết định:
- Chứng từ đó thuộc nhóm nào (`CategoryID`).
- Chạy theo quy trình duyệt nào (`WorkflowID`).
- Cách đánh số tự động (`CurrentSEQ` + `IncrementSEQ`).

| Trường chính | Kiểu | Mô tả |
|---|---|---|
| `TransactionTypeCode` | varchar(255) | Mã loại (VD: `REQUEST`, `PAYMENT`, `ADVANCE`, `BUDGET_TRANSFER`, `BUDGET_CHANGE`) |
| `TransactionTypeName` | nvarchar(500) | Tên loại giao dịch |
| `CategoryID` | uniqueidentifier | FK → `TransactionTypeCategory` |
| `CurrentSEQ` | int | Số thứ tự hiện tại đang chạy (Auto-increment counter). Mỗi lần tạo chứng từ mới, hệ thống lấy số này và tăng lên. |
| `IncrementSEQ` | int | Bước nhảy (VD: 1 thì đánh 1,2,3. Nếu là 10 thì đánh 10,20,30). |
| `WorkflowID` | uniqueidentifier | **FK → Workflow.** Gắn cứng quy trình duyệt cho loại giao dịch này. Khi user tạo Request thuộc TransactionType = "Yêu cầu mua sắm", hệ thống tự biết phải đưa vào Workflow nào. |

**Phân tích BA:** Thiết kế này biến `TransactionType` thành một "Bộ não điều phối" trung tâm. Bất kỳ module nào muốn tham gia vào hệ thống chỉ cần đăng ký thêm 1 bản ghi TransactionType và gắn Workflow tương ứng. Cực kỳ Open-Closed Principle.

### 2.3. `Transaction` (Bảng Giao dịch trung tâm - Node)
*Mục đích:* Là một **Node trừu tượng** trong đồ thị dòng tiền. Không lưu nghiệp vụ, chỉ lưu danh tính.

| Trường chính | Kiểu | Mô tả |
|---|---|---|
| `SEQ` | int | STT nội bộ |
| `TransactionSEQ` | varchar(255) | **Mã số giao dịch hiển thị** (VD: `REQ-00001`, `PAY-00035`). Được sinh tự động dựa trên `CurrentSEQ` + `IncrementSEQ` của `TransactionType`. |
| `ReferenceID` | uniqueidentifier | **FK trỏ về chứng từ gốc.** VD: Nếu Node này đại diện cho 1 Request thì `ReferenceID` = `Request.PrimaryKey`. Nếu đại diện cho 1 Payment thì `ReferenceID` = `Payment.PrimaryKey`. |
| `TransactionTypeID` | uniqueidentifier | FK → `TransactionType`. Cho biết Node này thuộc loại giao dịch nào. |

**Phân tích Architect:** Bảng này cực kỳ gọn nhẹ (chỉ 4 cột nghiệp vụ). Điều này là **CỐ TÌNH** và rất đúng đắn: Nó đảm bảo bảng Transaction không bao giờ bị phình to hay phải ôm thêm cột rác khi hệ thống mở rộng module mới. Mọi chi tiết (Số tiền, Trạng thái, Người duyệt...) đều nằm ở bảng chứng từ gốc (Request, Payment) và được tra cứu ngược thông qua `ReferenceID`.

### 2.4. `TransactionLink` (Bảng Liên kết - Edge)
*Mục đích:* Là **Edge (Cạnh) trong đồ thị**, nối 2 Node lại với nhau theo hướng Source → Destination. Thiết kế denormalize cả 2 đầu vào cùng 1 dòng.

| Trường chính | Kiểu | Mô tả |
|---|---|---|
| `SourceID` | uniqueidentifier | FK → `Transaction.PrimaryKey` (Node nguồn) |
| `SourceTypeID` | uniqueidentifier | FK → `TransactionType` của Node nguồn (Denormalized) |
| `SourceReferenceID` | uniqueidentifier | FK → Chứng từ gốc của Node nguồn (Denormalized) |
| `SourceTransactionSEQ` | varchar(255) | Mã số giao dịch nguồn (Denormalized) |
| `DestinationID` | uniqueidentifier | FK → `Transaction.PrimaryKey` (Node đích) |
| `DestinationTypeID` | uniqueidentifier | FK → `TransactionType` của Node đích (Denormalized) |
| `DestinationReferenceID` | uniqueidentifier | FK → Chứng từ gốc của Node đích (Denormalized) |
| `DestinationTransactionSEQ` | varchar(255) | Mã số giao dịch đích (Denormalized) |

**Phân tích Architect:** Việc denormalize SourceType/DestinationType vào bảng Link là một quyết định rất khôn ngoan:
- **Query nhanh mà không cần JOIN:** Khi muốn tìm "Tất cả Payment liên quan đến Request X", hệ thống chỉ cần query bảng `TransactionLink` với `WHERE SourceReferenceID = X AND DestinationTypeID = <Payment_TypeID>`. Hoàn toàn không cần JOIN ngược về bảng Transaction.
- **Hỗ trợ quan hệ N:N:** 1 Request có thể có nhiều Link đến nhiều Payment (Split). Nhiều Request có thể Link chung vào 1 Payment (Consolidation).

---

## 3. LUỒNG DỮ LIỆU: KHI TẠO CHỨNG TỪ MỚI (VÍ DỤ: REQUEST)
Khi user tạo mới 1 Tờ trình Mua sắm:
1. **Bước 1 (Service Layer):** Lấy `TransactionType` có code = `REQUEST`.
2. **Bước 2 (Auto-SEQ):** Đọc `CurrentSEQ` (VD: 35), cộng thêm `IncrementSEQ` (VD: 1) → Sinh ra `TransactionSEQ` = `"REQ-00036"`. Cập nhật `CurrentSEQ` = 36 trở lại bảng TransactionType.
3. **Bước 3 (Create Node):** Insert 1 record vào bảng `Transaction` với `TransactionSEQ = "REQ-00036"`, `TransactionTypeID`, và `ReferenceID = NULL` (chưa có).
4. **Bước 4 (Create Document):** Insert bản ghi `Request` với `TransactionID` = ID vừa tạo, `TransactionSEQ` = `"REQ-00036"`. Cập nhật `Transaction.ReferenceID` = `Request.PrimaryKey`.
5. **Bước 5 (Workflow):** Lấy `WorkflowID` từ `TransactionType` để khởi tạo quy trình duyệt cho Request này.

## 4. LUỒNG DỮ LIỆU: KHI SINH CHỨNG TỪ CON (VÍ DỤ: PAYMENT TỪ REQUEST)
Khi Kế toán tạo Payment cho Request đã duyệt:
1. **Bước 1-4:** Tương tự mục 3, sinh Node `Transaction` mới cho Payment (SEQ: `"PAY-00012"`).
2. **Bước 5 (Create Edge):** Insert 1 record vào `TransactionLink`:
   - `SourceID` = Transaction Node của Request gốc
   - `SourceTypeID` = TransactionType "REQUEST"
   - `SourceReferenceID` = Request.PrimaryKey
   - `DestinationID` = Transaction Node của Payment vừa tạo
   - `DestinationTypeID` = TransactionType "PAYMENT"
   - `DestinationReferenceID` = Payment.PrimaryKey

## 5. ĐIỂM MẠO HIỂM KỸ THUẬT & CHI TIẾT XỬ LÝ

### 5.1. Race Condition trên `CurrentSEQ` (Trùng mã số giao dịch)

**Kịch bản lỗi:**
Nhân viên A và nhân viên B cùng ấn nút "Tạo Tờ trình" vào đúng cùng 1 mili-giây.
- Thread A đọc `CurrentSEQ` = 35 → Sinh mã `REQ-00036`
- Thread B đọc `CurrentSEQ` = 35 (chưa kịp cập nhật) → Sinh mã `REQ-00036` (**TRÙNG!**)

**Giải pháp Backend (Chi tiết xử lý):**

```
// Pseudocode - TransactionService.generateSEQ()

async generateSEQ(transactionTypeId: string): Promise<string> {
  return await dataSource.transaction(async (manager) => {
    // Bước 1: Khóa dòng TransactionType bằng pessimistic_write
    // SQL tương đương: SELECT * FROM TransactionType WHERE ID = ? FOR UPDATE
    const txType = await manager.findOne(TransactionType, {
      where: { id: transactionTypeId },
      lock: { mode: "pessimistic_write" }
    });

    // Bước 2: Tính SEQ mới (Thread B sẽ bị BLOCK ở Bước 1 cho đến khi Thread A commit)
    const newSEQ = txType.CurrentSEQ + txType.IncrementSEQ;

    // Bước 3: Cập nhật ngay lập tức
    txType.CurrentSEQ = newSEQ;
    await manager.save(txType);

    // Bước 4: Sinh mã hiển thị (VD: "REQ-00036")
    const prefix = txType.TransactionTypeCode; // "REQ"
    const seqStr = String(newSEQ).padStart(5, '0'); // "00036"
    return `${prefix}-${seqStr}`;
  });
}
```

**Luồng xử lý khi có 2 user đồng thời:**
1. Thread A mở Transaction → Lock dòng `TransactionType` (code = `REQUEST`) → Đọc `CurrentSEQ` = 35 → Tăng thành 36 → Commit → **Trả về `REQ-00036`**.
2. Thread B mở Transaction → Cố gắng Lock dòng `TransactionType` → **BỊ BLOCK** (Đợi Thread A commit xong) → Đọc `CurrentSEQ` = 36 (đã được A cập nhật) → Tăng thành 37 → Commit → **Trả về `REQ-00037`**.
3. Kết quả: Không bao giờ trùng mã. Thread nào đến sau sẽ phải xếp hàng chờ.

**Phương án thay thế (Nếu lo ngại Bottleneck):**
Nếu lượng user tạo chứng từ cực lớn (>100 request/giây cùng 1 TransactionType), có thể chuyển sang dùng **Database Sequence** (PostgreSQL) hoặc **IDENTITY** (SQL Server) do DB Engine xử lý auto-increment nhanh hơn Application-level locking. Tuy nhiên nhược điểm là mất khả năng custom format mã số (VD: `REQ-2026-00036`).

---

### 5.2. Orphan Nodes (Node mồ côi không có chứng từ gốc)

**Kịch bản lỗi:**
1. Hệ thống tạo thành công record `Transaction` (Node) với `TransactionSEQ = "REQ-00036"`.
2. Ngay sau đó, quá trình Insert bản ghi `Request` bị lỗi (VD: Validation fail, DB timeout, Server crash giữa chừng).
3. Kết quả: Tồn tại 1 Node `Transaction` có `ReferenceID = NULL` → Dữ liệu mồ côi, không ai biết nó đại diện cho cái gì.

**Giải pháp Backend (Chi tiết xử lý):**

```
// Pseudocode - RequestService.create()

async createRequest(dto: CreateRequestDto): Promise<Request> {
  // BỌC TOÀN BỘ TRONG 1 DB TRANSACTION (ATOMIC)
  return await dataSource.transaction(async (manager) => {

    // Bước 1: Sinh mã số (Đã có lock bên trong)
    const txSEQ = await this.transactionService.generateSEQ(dto.transactionTypeId);

    // Bước 2: Tạo Node Transaction
    const txNode = manager.create(Transaction, {
      TransactionSEQ: txSEQ,
      TransactionTypeID: dto.transactionTypeId,
      ReferenceID: null  // Tạm thời chưa có
    });
    await manager.save(txNode);

    // Bước 3: Tạo Request (Chứng từ gốc)
    const request = manager.create(Request, {
      ...dto,
      TransactionID: txNode.PrimaryKey,
      TransactionSEQ: txSEQ
    });
    await manager.save(request);

    // Bước 4: Cập nhật ngược ReferenceID cho Node
    txNode.ReferenceID = request.PrimaryKey;
    await manager.save(txNode);

    // Bước 5: Khởi tạo Workflow
    await this.workflowService.initWorkflow(request, dto.transactionTypeId, manager);

    return request;
  });
  // NẾU BẤT KỲ BƯỚC NÀO FAIL → TOÀN BỘ ROLLBACK
  // → Không bao giờ có Node mồ côi
}
```

**Nguyên tắc bất di bất dịch:**
- Bước 1 đến Bước 5 **BẮT BUỘC** phải nằm trong cùng 1 `dataSource.transaction()`.
- Nếu Bước 3 (tạo Request) fail → Bước 2 (tạo Transaction Node) cũng bị rollback → `CurrentSEQ` cũng rollback → Hoàn toàn sạch sẽ.
- Hệ quả: Mã số giao dịch có thể bị "nhảy cóc" (VD: từ 36 nhảy sang 38 do 37 bị rollback). Đây là hành vi chấp nhận được và phổ biến ở mọi hệ thống ERP.

---

### 5.3. Index Strategy cho `TransactionLink` (Tối ưu truy vấn 2 chiều)

**Bài toán thực tế:**
- **Truy xuôi (Downstream):** Từ 1 Request, tìm tất cả Payment/Advance liên quan → `WHERE SourceReferenceID = ?`
- **Truy ngược (Upstream):** Từ 1 Payment, tìm Request gốc → `WHERE DestinationReferenceID = ?`
- **Lọc theo loại:** Từ 1 Request, chỉ lấy các Link đến Advance (không lấy Payment) → `WHERE SourceReferenceID = ? AND DestinationTypeID = ?`

**Chiến lược đánh Index (Chi tiết):**

```sql
-- Index 1: Truy xuôi (Từ Source tìm Destination) + Lọc theo loại Destination
CREATE INDEX IX_TransactionLink_Source
ON TransactionLink (SourceReferenceID, DestinationTypeID)
INCLUDE (DestinationID, DestinationReferenceID, DestinationTransactionSEQ);

-- Index 2: Truy ngược (Từ Destination tìm Source) + Lọc theo loại Source
CREATE INDEX IX_TransactionLink_Destination
ON TransactionLink (DestinationReferenceID, SourceTypeID)
INCLUDE (SourceID, SourceReferenceID, SourceTransactionSEQ);

-- Index 3: Truy vấn theo Node ID (Cho các thao tác Graph traversal)
CREATE INDEX IX_TransactionLink_NodePair
ON TransactionLink (SourceID, DestinationID);
```

**Giải thích tại sao phải đánh 3 Index:**
1. **Index 1** phục vụ câu hỏi: *"Request REQ-00036 đã sinh ra những Payment nào?"* → Dùng `SourceReferenceID` để tìm, filter thêm `DestinationTypeID` = Payment. Các cột `INCLUDE` giúp DB trả kết quả mà không cần quay lại đọc bảng gốc (Covering Index).
2. **Index 2** phục vụ câu hỏi: *"Payment PAY-00012 được tạo ra từ Request nào?"* → Dùng `DestinationReferenceID` để tìm ngược.
3. **Index 3** phục vụ câu hỏi: *"2 Node A và B có liên kết với nhau không?"* → Kiểm tra tồn tại (Existence check) cho chức năng Cấn trừ công nợ (Clearing).

**Lưu ý về dung lượng:** 3 Index trên sẽ tiêu tốn thêm khoảng 30-40% dung lượng so với bảng gốc. Đây là chi phí chấp nhận được vì bảng `TransactionLink` thuần túy chứa ID (nhẹ), và lợi ích về tốc độ truy vấn là rất lớn.

---

## 6. PHÂN TÍCH LIÊN KẾT VỚI CÁC BẢNG CHỨNG TỪ (Cross-Module Integration)

Sau khi đọc kỹ toàn bộ `databaseschema.md`, BA & Architect nhận thấy **5 bảng chứng từ** đều tuân thủ cùng 1 quy ước "Cắm phích" (Plug-in Pattern) với module Transaction:

### 6.1. Ma trận liên kết (Trường chung giữa các bảng)

| Bảng chứng từ | `TransactionID` | `TransactionSEQ` | `TransactionTypeID/Code/Name` | `StatusID/Code/Name` | `WorkflowID/Code/Name` |
|---|---|---|---|---|---|
| **Request** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Purchase** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Payment** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Advance** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **BudgetTransfer** | ✅ (TransactionID) | ✅ (TransactionSEQ) | ✅ | ✅ | ✅ |
| **BudgetChange** | ✅ (TransactionID) | ✅ (TransactionSEQ) | ✅ | ✅ | ✅ |

**Phân tích:** Tất cả 6 bảng chứng từ đều mang trên mình 3 cụm trường bắt buộc:
1. **Cụm Transaction:** `TransactionID` + `TransactionSEQ` → Trỏ về Node trong đồ thị.
2. **Cụm TransactionType:** `TransactionTypeID/Code/Name` → Cho biết loại giao dịch (đã denormalize sẵn Code/Name để UI hiển thị mà không cần JOIN).
3. **Cụm Workflow:** `StatusID/Code/Name` + `WorkflowID/Code/Name` → Trạng thái duyệt hiện tại.

### 6.2. Đặc thù riêng của từng bảng chứng từ

**Request (Tờ trình Mua sắm):**
- Trường đặc biệt: `TotalAmount`, `TotalAmountPaid`, `TotalAmountRemaining` → Ba trường này lưu trạng thái thanh toán dồn (Aggregate), cho phép kiểm tra nhanh "Tờ trình này còn bao nhiêu tiền chưa thanh toán?" mà không cần query `TransactionLink`.
- `BuyerID` → Người mua hàng (khác với `RequesterID` - người yêu cầu).
- `TemplateID` → Cho phép tạo nhanh từ mẫu.

**Payment (Thanh toán):**
- Trường đặc biệt: `AccountantID` → Kế toán thực hiện chi tiền.
- `AdvanceClearingTransaction` (bit) → Cờ đánh dấu đây có phải phiếu Hoàn ứng hay không.
- `TotalAdvanceAmount`, `ClearingAmount`, `RemainingClearingAmount` → Ba trường phục vụ nghiệp vụ Cấn trừ công nợ (Advance Clearing).
- `PaymentDetail` chứa `EmployeeAmount` (Số tiền NV đề nghị) vs `AccountantAmount` (Số tiền KT duyệt) → Cho phép Kế toán điều chỉnh số tiền thực chi so với đề nghị ban đầu.

**Advance (Tạm ứng):**
- Cấu trúc gần giống Request, nhưng lưu: `AdvanceAmount`, `ClearingAmount`, `RemainingAmount`.
- `AdvancePayment` (Bảng chi tiết) chứa: `CurrentRemainingAmount` vs `NewRemainingAmount` → Ghi nhận quá trình đối trừ từng phần (Partial Clearing).

**BudgetTransfer (Điều chuyển Ngân sách):**
- Denormalize cả 2 đầu: `Source` (BudgetPeriod Nguồn) và `Destination` (BudgetPeriod Đích) trên cùng 1 dòng.
- Có `SourceAmount` và `DestinationAmount` riêng biệt → Hỗ trợ chuyển đổi tỷ giá nếu 2 quỹ khác đơn vị tiền tệ.

**BudgetChange (Điều chỉnh Ngân sách):**
- Có `Calcutlation` (+/-) → Xác định bơm thêm hay cắt xén.
- Kết hợp `TransactionTypeID` để phân loại "Điều chỉnh kế hoạch" vs "Điều chỉnh ngân sách" (như đã phân tích ở module Budget).

### 6.3. Bảng `WorkflowHistory` - Trung tâm Audit Log

Điểm hay: `WorkflowHistory` cũng cắm vào hệ thống Transaction qua cặp `TransactionID` + `TransactionSEQ` + `TransactionTypeID`. Nghĩa là toàn bộ lịch sử duyệt (Ai duyệt, Duyệt lúc nào, Chuyển từ trạng thái nào sang trạng thái nào) đều được nối về đúng Node trong đồ thị. Kiểm toán viên chỉ cần truy vấn `WorkflowHistory WHERE TransactionID = ?` là ra toàn bộ dấu vết phê duyệt.

---

## 7. SO SÁNH VỚI CÁC HỆ THỐNG BÊN NGOÀI (External Benchmark)

### 7.1. So với SAP S/4HANA - Universal Journal (ACDOCA)
| Tiêu chí | SAP ACDOCA | Hệ thống của sếp |
|---|---|---|
| Bảng trung tâm | `ACDOCA` - Sổ nhật ký tổng hợp chứa TẤT CẢ (Amount, GL Account, Cost Center...) | `Transaction` - Node trừu tượng, KHÔNG chứa Amount |
| Triết lý | "Fat Table" (1 bảng khổng lồ chứa mọi thứ) | "Thin Node + Rich Document" (Node gọn, chi tiết nằm ở chứng từ gốc) |
| Ưu điểm | Xuất báo cáo nhanh (1 bảng) | Mở rộng module mới cực nhanh (không cần alter bảng trung tâm) |
| Nhược điểm | Bảng ACDOCA có >300 cột, phình to kinh hoàng | Cần JOIN về bảng chứng từ gốc khi lên báo cáo chi tiết |

**Nhận xét:** Sếp chọn triết lý ngược hẳn với SAP. SAP hy sinh tính linh hoạt để đổi lấy tốc độ báo cáo. Hệ thống của sếp hy sinh tốc độ JOIN để đổi lấy khả năng mở rộng vô hạn. **Đây là lựa chọn hoàn toàn hợp lý** cho 1 hệ thống nội bộ quy mô trung bình (vài nghìn nhân viên), vì lượng dữ liệu chưa đủ lớn để tốc độ JOIN trở thành vấn đề.

### 7.2. So với Odoo ERP - `account.move` / `account.move.line`
| Tiêu chí | Odoo | Hệ thống của sếp |
|---|---|---|
| Liên kết chứng từ | Dùng cột `move_id` (FK cứng) trên từng dòng chi tiết | Dùng bảng `TransactionLink` tách rời |
| Hỗ trợ N:N | Không (1 move line chỉ thuộc 1 move) | Có (1 Request → N Payment, N Request → 1 Payment) |
| Truy vết | Phải JOIN nhiều bảng (`account.move` → `purchase.order` → `sale.order`) | Truy vết 1 chiều duy nhất qua `TransactionLink` |

**Nhận xét:** Hệ thống của sếp **vượt trội hơn Odoo** ở khả năng Gom/Tách thanh toán (N:N). Odoo buộc phải tạo nhiều `account.move` riêng lẻ nếu muốn thanh toán nhiều đơn hàng cùng lúc. Hệ thống của sếp chỉ cần tạo 1 Payment và nối nhiều Link.

### 7.3. Đánh giá tổng thể

| Tiêu chí | Điểm (1-5) | Ghi chú |
|---|---|---|
| **Khả năng mở rộng** | ⭐⭐⭐⭐⭐ | Thêm module mới chỉ cần thêm TransactionType + gắn TransactionID/SEQ vào bảng mới |
| **Tốc độ báo cáo** | ⭐⭐⭐ | Cần JOIN về chứng từ gốc. Bù đắp bằng bảng `ExpenseTransaction` (OLAP Sub-Ledger) |
| **Truy vết kiểm toán** | ⭐⭐⭐⭐⭐ | TransactionLink + WorkflowHistory = Đồ thị dòng tiền hoàn hảo |
| **Xử lý Gom/Tách** | ⭐⭐⭐⭐⭐ | TransactionLink hỗ trợ N:N, vượt trội so với Odoo |
| **Độ phức tạp code** | ⭐⭐ | Backend phải quản lý đồng thời Transaction Node + Document + Link + BudgetTransaction + ExpenseTransaction. Đòi hỏi Dev Senior |
| **Denormalization** | ⭐⭐⭐⭐ | Các bảng chứng từ đã denormalize Code/Name sẵn, giảm JOIN cho UI. Nhưng cần cơ chế Sync khi Master Data thay đổi |

