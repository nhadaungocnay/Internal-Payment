# MODULE TRANSACTION - THIẾT KẾ HỆ THỐNG CHI TIẾT
*Tác giả: BA & Systems Architect*
*Nguồn: Transaction/Requirement.md + Requirement_Approved.md + TransactionType_Relationship_Analysis.md + Transaction_Table_Necessity.md + databaseschema.md (Schema: Transaction)*
*Trạng thái Approved: Có (Requirement_Approved.md - 4 mục đã duyệt)*

---

## 1. TỔNG QUAN & VAI TRÒ

Module Transaction là **trái tim** và **bộ não** của toàn bộ hệ thống. Sau quyết định nâng cấp kiến trúc (Approved 2026-06-19), bảng `Transaction` không còn là "Nút đệm thụ động" mà trở thành:
1. **Global Event Log:** Sổ nhật ký mọi sự kiện giao dịch trong hệ thống.
2. **Centralized State Controller:** Trung tâm quản lý trạng thái (Status/Workflow) cho tất cả chứng từ.
3. **Unified Search Engine:** Bộ máy tìm kiếm toàn cục với Full-Text Index.
4. **Graph Database (DAG):** Đồ thị dòng tiền liên kết mọi chứng từ qua TransactionLink.

**Quyết định kiến trúc đã Approved:**
1. Giữ lại và nâng cấp bảng Transaction (Không xóa)
2. Tập trung hóa Status & Workflow về bảng Transaction
3. Unified Search Engine (Title + SearchVector)
4. Cắt bỏ cột TransactionType/Status/Workflow thừa khỏi bảng chứng từ

---

## 2. THIẾT KẾ DATABASE

### 2.1. Bảng cốt lõi (Sau nâng cấp Approved)
| Bảng | Vai trò |
|---|---|
| `TransactionTypeCategory` | Nhóm loại giao dịch (REQUEST, PAYMENT, ADVANCE...) - "Biển chỉ đường" cho Frontend |
| `TransactionType` | Loại giao dịch cụ thể. Chứa `CurrentSEQ`, `IncrementSEQ`, `WorkflowID` |
| `Transaction` | **Bộ não trung tâm** - Node trừu tượng + State Controller + Search Index |
| `TransactionLink` | Edge (Cạnh) nối 2 Node. Denormalized cả 2 đầu |

### 2.2. Cấu trúc bảng `Transaction` (Sau nâng cấp)
| Trường | Kiểu | Vai trò |
|---|---|---|
| `id` | uuid | ID Node |
| `SEQ` | int | STT nội bộ (Nullable) |
| `TransactionSEQ` | varchar(255) | Mã số hiển thị (VD: REQ-00001) |
| `ReferenceID` | uniqueidentifier | FK trỏ về chứng từ gốc (Request/Payment...) |
| `TransactionTypeID` | uniqueidentifier | FK → TransactionType |
| **`Title`** | nvarchar(500) | **[MỚI]** Trích yếu (Copy từ chứng từ gốc) |
| **`SearchVector`** | tsvector | **[MỚI]** Full-Text Search Index |
| **`StatusID`** | uniqueidentifier | **[CHUYỂN VỀ ĐÂY]** Trạng thái hiện tại |
| **`StatusCode`** | varchar(255) | **[CHUYỂN VỀ ĐÂY]** Mã trạng thái |
| **`StatusName`** | nvarchar(500) | **[CHUYỂN VỀ ĐÂY]** Tên trạng thái |
| **`WorkflowID`** | uniqueidentifier | **[CHUYỂN VỀ ĐÂY]** Quy trình đang chạy |
| **`CurrentApproverID`** | uuid | **[MỚI v2.0.0]** Snapshot Người duyệt hiện tại |
| **`ApprovalTreeID`** | uuid | **[MỚI v2.0.0]** Snapshot Cây duyệt đang dùng |
| **`CurrentPriority`** | int | **[MỚI v2.0.0]** Bậc duyệt hiện tại |
| **`ApprovalTreeVersion`**| int | **[MỚI v2.0.0]** Version cây phê duyệt |
| **`ApprovalType`** | varchar(20) | **[MỚI v2.0.0]** Loại duyệt (ANY, ALL, VOTE) |

### 2.3. Cơ chế Data Routing (TransactionTypeCategory)
```
TransactionTypeCategory: REQUEST
  ├── TransactionType: REQ_CAPEX  (Mua sắm CAPEX)  → WorkflowID: WF_Director
  ├── TransactionType: REQ_OPEX   (Mua sắm OPEX)   → WorkflowID: WF_Manager
  └── TransactionType: REQ_TRAVEL (Đi công tác)     → WorkflowID: WF_HR

TransactionTypeCategory: PAYMENT
  ├── TransactionType: PAY_DIRECT  (Thanh toán thẳng) → WorkflowID: WF_Accountant
  └── TransactionType: PAY_CLEAR   (Hoàn ứng)        → WorkflowID: WF_Clearance

TransactionTypeCategory: ADVANCE
  └── TransactionType: ADV_GENERAL (Tạm ứng chung)   → WorkflowID: WF_Advance

TransactionTypeCategory: BUDGET_OPS
  ├── TransactionType: BUD_TRANSFER (Điều chuyển)     → WorkflowID: WF_BudgetApproval
  └── TransactionType: BUD_CHANGE   (Điều chỉnh)      → WorkflowID: WF_BudgetApproval
```

**Luồng Frontend:** Khi user bấm "Create" ở phân hệ Request → Frontend gọi `GET /api/v1/transaction-types?categoryCode=REQUEST` → Hiển thị 3 lựa chọn (CAPEX/OPEX/Travel) → User chọn → Gửi `transactionTypeId` kèm payload.

### 2.4. Index Strategy
```sql
-- Index 1: Truy xuôi (Source → Destination)
CREATE INDEX IX_TransactionLink_Source
ON TransactionLink (SourceReferenceID, DestinationTypeID)
INCLUDE (DestinationID, DestinationReferenceID, DestinationTransactionSEQ);

-- Index 2: Truy ngược (Destination → Source)
CREATE INDEX IX_TransactionLink_Destination
ON TransactionLink (DestinationReferenceID, SourceTypeID)
INCLUDE (SourceID, SourceReferenceID, SourceTransactionSEQ);

-- Index 3: Graph traversal
CREATE INDEX IX_TransactionLink_NodePair
ON TransactionLink (SourceID, DestinationID);

-- Index 4: Unified Search
CREATE FULLTEXT INDEX ON Transaction (Title, TransactionSEQ)
```

---

## 3. THIẾT KẾ BACKEND (NestJS)

### 3.1. Cấu trúc Module
```
src/modules/transaction/
  ├── transaction.module.ts
  ├── controllers/
  │   ├── transaction.controller.ts      ← Global Search API
  │   ├── transaction-type.controller.ts ← CRUD TransactionType
  │   └── transaction-link.controller.ts ← Query Graph
  ├── services/
  │   ├── transaction.service.ts         ← Core: createNode(), updateStatus()
  │   ├── seq-generator.service.ts       ← Sinh SEQ (Pessimistic Lock)
  │   ├── transaction-link.service.ts    ← createLink(), findRelated()
  │   └── search.service.ts              ← Unified Search Engine
  └── entities/
```

### 3.2. Core Services

**1. `createNode()` - Tạo Node mới (Atomic)**
```typescript
async createNode(transactionTypeId, title, referenceId, manager) {
  // 1. Sinh SEQ (Pessimistic Lock trên TransactionType)
  const seq = await this.seqGenerator.generate(transactionTypeId, manager);
  
  // 2. Lấy Workflow từ TransactionType
  const txType = await manager.findOne(TransactionType, { id: transactionTypeId });
  const initialStatus = await this.getInitialStatus(txType.WorkflowID);
  
  // 3. Tạo Node với Status + Workflow + Title
  const node = manager.create(Transaction, {
    TransactionSEQ: seq,
    TransactionTypeID: transactionTypeId,
    ReferenceID: referenceId,
    Title: title,
    StatusID: initialStatus.id,
    StatusCode: initialStatus.code,
    StatusName: initialStatus.name,
    WorkflowID: txType.WorkflowID,
  });
  
  return await manager.save(node);
}
```

**2. `updateStatus()` - Chuyển trạng thái (Gọi từ Workflow Engine)**
```typescript
async updateStatus(transactionId, newStatus, manager) {
  const txn = await manager.findOne(Transaction, {
    where: { id: transactionId },
    lock: { mode: "pessimistic_write" }
  });
  txn.StatusID = newStatus.id;
  txn.StatusCode = newStatus.code;
  txn.StatusName = newStatus.name;
  return await manager.save(txn);
}
```

### 3.3. API Endpoints
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/api/v1/search?q=laptop&limit=10` | Unified Search (Full-Text) |
| GET | `/api/v1/transaction-types?categoryCode=REQUEST` | Lấy danh sách loại cho Frontend render |
| GET | `/api/v1/transactions/:id/related` | Truy vết đồ thị dòng tiền |
| GET | `/api/v1/transactions/today` | Global Event Log (Tất cả giao dịch hôm nay) |

---

## 4. THIẾT KẾ FRONTEND (Next.js)

### 4.1. Component đặc biệt
- **GlobalSearchBar:** Thanh tìm kiếm trên Header. Gõ đến đâu dropdown gợi ý đến đó (Debounce 300ms). Mỗi kết quả hiển thị: `[Mã số] - [Trích yếu] - [Loại] - [Trạng thái]`.
- **TransactionTypeSelector:** Modal hiển thị khi user bấm "Create". Render Radio buttons/Cards từ API `transaction-types?categoryCode=X`.
- **TransactionGraph:** Visualize đồ thị dòng tiền (Request → Payment → Advance). Dùng thư viện ReactFlow hoặc D3.js.

---

## 5. ƯU ĐIỂM
1. **Single Source of Truth:** Mọi thông tin "Ai, Trạng thái gì, Thuộc loại nào" đều nằm 1 chỗ duy nhất.
2. **Unified Search O(1):** Tìm kiếm cực nhanh, không cần UNION 6 bảng.
3. **Polymorphic Node:** 1 bảng chứng từ phục vụ N loại TransactionType.
4. **DAG (Directed Acyclic Graph):** Hỗ trợ Gom/Tách N:N, vượt trội Odoo.
5. **Data-Driven Extensibility:** Thêm loại chứng từ mới chỉ cần Admin cấu hình, không cần sửa code.

## 6. KHUYẾT ĐIỂM & RỦI RO

### Rủi ro 1: Race Condition trên CurrentSEQ
- **Mô tả:** 2 user cùng tạo chứng từ cùng lúc → Trùng mã số.
- **Mức độ:** 🔴 NGUY HIỂM
- **Khắc phục:** Pessimistic Write Lock trên dòng TransactionType. Thread sau bị BLOCK chờ Thread trước commit.

### Rủi ro 2: Orphan Nodes (Node mồ côi)
- **Mô tả:** Tạo Node thành công nhưng tạo Document thất bại → Node không có ReferenceID.
- **Mức độ:** 🔴 NGUY HIỂM
- **Khắc phục:** Bọc toàn bộ trong 1 DB Transaction (Atomic). Fail ở bất kỳ bước nào → Rollback tất cả.

### Rủi ro 3: SearchVector bị lạc hậu
- **Mô tả:** User sửa tiêu đề Tờ trình nhưng cột `Title` trên bảng Transaction không được cập nhật theo → Tìm kiếm cho ra kết quả cũ.
- **Mức độ:** ⚠️ TRUNG BÌNH
- **Khắc phục:** Trong API Update của mỗi chứng từ (PUT /api/v1/requests/:id), Backend BẮT BUỘC phải cập nhật cả `Transaction.Title` nếu trường Tiêu đề/Lý do bị thay đổi.

### Rủi ro 4: Bảng Transaction phình to
- **Mô tả:** Vì mọi giao dịch đều tạo Node, sau 10 năm bảng Transaction có thể lên tới hàng triệu dòng.
- **Mức độ:** ⚠️ TRUNG BÌNH
- **Khắc phục:** Table Partitioning theo Năm/Tháng. Dữ liệu cũ (> 3 năm) chuyển sang Partition Archive.
