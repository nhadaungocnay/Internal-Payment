# TRANSACTION - THIẾT KẾ DATABASE SCHEMA CHI TIẾT
*Nguồn: databaseschema.md (Schema: Transaction) + Requirement_Approved.md*

---

## 1. BẢNG CỐT LÕI

### 1.1. `TransactionTypeCategory` (Nhóm loại - "Biển chỉ đường")
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| CategoryCode | varchar(255) | No | Mã nhóm (REQUEST, PAYMENT, ADVANCE, BUDGET_OPS) |
| CategoryName | nvarchar(500) | Yes | Tên nhóm |

**Dữ liệu mẫu:**
| CategoryCode | CategoryName |
|---|---|
| `REQUEST` | Nhóm Tờ trình mua sắm |
| `PAYMENT` | Nhóm Thanh toán |
| `ADVANCE` | Nhóm Tạm ứng |
| `BUDGET_OPS` | Nhóm Điều chuyển/Điều chỉnh |

### 1.2. `TransactionType` (Loại giao dịch cụ thể)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| TransactionTypeCode | varchar(255) | No | Mã loại (REQ_CAPEX, PAY_DIRECT...) |
| TransactionTypeName | nvarchar(500) | Yes | Tên loại |
| **CategoryID** | uniqueidentifier | Yes | FK → TransactionTypeCategory |
| CurrentSEQ | int | Yes | STT hiện tại (Auto-increment nội bộ) |
| IncrementSEQ | int | Yes | Bước nhảy (Thường = 1) |
| WorkflowID | uniqueidentifier | Yes | FK → Workflow (Quy trình mặc định) |
| WorkflowCode/Name | - | Yes | Denormalized |

### 1.3. `Transaction` (Node trung tâm - Bộ não) ⭐⭐⭐
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| id | uuid | No | ID Node (BaseEntity) |
| SEQ | int | Yes | STT nội bộ |
| TransactionSEQ | varchar(255) | Yes | Mã hiển thị (REQ-00001) |
| ReferenceID | uniqueidentifier | Yes | FK → Bảng chứng từ gốc |
| TransactionTypeID | uniqueidentifier | Yes | FK → TransactionType |
| TransactionTypeCode/Name | - | Yes | Denormalized |
| **Title** | nvarchar(500) | Yes | **[MỚI]** Trích yếu (Unified Search) |
| **SearchVector** | tsvector | Yes | **[MỚI]** Full-Text Index |
| **StatusID** | uniqueidentifier | Yes | **[CHUYỂN VỀ]** FK → Status |
| **StatusCode** | varchar(255) | Yes | **[CHUYỂN VỀ]** Mã trạng thái |
| **StatusName** | nvarchar(500) | Yes | **[CHUYỂN VỀ]** Tên trạng thái |
| **WorkflowID** | uniqueidentifier | Yes | **[CHUYỂN VỀ]** FK → Workflow |
| **WorkflowCode** | varchar(255) | Yes | **[CHUYỂN VỀ]** Mã quy trình |
| **WorkflowName** | nvarchar(500) | Yes | **[CHUYỂN VỀ]** Tên quy trình |
| **CurrentApproverID** | uuid | Yes | **[MỚI v2.0.0]** Snapshot Người duyệt hiện tại |
| **ApprovalTreeID** | uuid | Yes | **[MỚI v2.0.0]** Snapshot Cây duyệt đang dùng |
| **CurrentPriority** | int | Yes | **[MỚI v2.0.0]** Bậc duyệt hiện tại |
| **ApprovalTreeVersion**| int | Yes | **[MỚI v2.0.0]** Version cây phê duyệt |
| **ApprovalType** | varchar(20) | Yes | **[MỚI v2.0.0]** Loại duyệt (ANY, ALL, VOTE) |
| CreatedAt | datetime | Yes | Ngày tạo |
| CreatedBy | varchar(255) | Yes | Người tạo |

### 1.4. `TransactionLink` (Cạnh nối 2 Node - Graph Edge)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| id | uuid | No | ID (BaseEntity) |
| SourceID | uniqueidentifier | Yes | FK → Transaction (Node nguồn) |
| SourceReferenceID | uniqueidentifier | Yes | ID chứng từ nguồn (Denormalized) |
| SourceTypeID | uniqueidentifier | Yes | FK → TransactionType |
| SourceTransactionSEQ | varchar(255) | Yes | Mã số nguồn (Denormalized) |
| DestinationID | uniqueidentifier | Yes | FK → Transaction (Node đích) |
| DestinationReferenceID | uniqueidentifier | Yes | ID chứng từ đích (Denormalized) |
| DestinationTypeID | uniqueidentifier | Yes | FK → TransactionType |
| DestinationTransactionSEQ | varchar(255) | Yes | Mã số đích (Denormalized) |

---

## 2. INDEX STRATEGY
```sql
-- Unified Search (Full-Text)
CREATE FULLTEXT INDEX ON [Transaction] (Title, TransactionSEQ);

-- Truy xuôi (Source → Dest)
CREATE INDEX IX_Link_Source ON TransactionLink (SourceReferenceID, DestinationTypeID)
  INCLUDE (DestinationID, DestinationReferenceID, DestinationTransactionSEQ);

-- Truy ngược (Dest → Source)
CREATE INDEX IX_Link_Dest ON TransactionLink (DestinationReferenceID, SourceTypeID)
  INCLUDE (SourceID, SourceReferenceID, SourceTransactionSEQ);

-- SEQ lookup (Generate mã số)
CREATE INDEX IX_TransactionType_SEQ ON TransactionType (PrimaryKey) INCLUDE (CurrentSEQ);

-- Status filter (Lọc theo trạng thái)
CREATE INDEX IX_Transaction_Status ON [Transaction] (StatusCode, TransactionTypeID)
  INCLUDE (TransactionSEQ, Title, ReferenceID);
```

---

## 3. RỦI RO DATABASE
1. 🔴 **Race Condition trên CurrentSEQ:** 2 user cùng tạo → Trùng mã → Pessimistic Write Lock trên TransactionType.
2. 🔴 **Orphan Node:** Tạo Transaction thành công, tạo Document thất bại → Bọc trong Atomic Transaction.
3. ⚠️ **Transaction phình to:** 1 triệu dòng/năm → Table Partitioning theo năm.
4. ⚠️ **SearchVector lạc hậu:** User sửa tiêu đề Document → Backend phải sync lại `Transaction.Title`.
