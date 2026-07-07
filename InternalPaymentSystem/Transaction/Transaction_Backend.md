# TRANSACTION - THIẾT KẾ BACKEND CHI TIẾT (NestJS)

---

## 1. CẤU TRÚC MODULE
```
src/modules/transaction/
  ├── transaction.module.ts
  ├── controllers/
  │   ├── transaction.controller.ts       ← Global Search API
  │   ├── transaction-type.controller.ts  ← CRUD TransactionType + Category
  │   └── transaction-link.controller.ts  ← Query Graph
  ├── services/
  │   ├── transaction.service.ts          ← Core: createNode(), updateStatus()
  │   ├── seq-generator.service.ts        ← Sinh SEQ (Pessimistic Lock)
  │   ├── transaction-link.service.ts     ← createLink(), findRelated()
  │   └── search.service.ts              ← Unified Search Engine
  ├── dto/
  └── entities/
```

---

## 2. API ENDPOINTS
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/api/v1/search?q=laptop&limit=10` | Unified Search (Full-Text) |
| GET | `/api/v1/transaction-types?categoryCode=REQUEST` | Danh sách loại cho UI render |
| GET | `/api/v1/transactions/:id` | Chi tiết Node |
| GET | `/api/v1/transactions/:id/related` | Truy vết đồ thị dòng tiền |
| GET | `/api/v1/transactions/today` | Global Event Log hôm nay |
| POST | `/api/v1/transaction-types` | Tạo loại mới (Admin) |

---

## 3. CORE SERVICES

### 3.1. SEQ Generator (Pessimistic Lock)
```typescript
async generate(transactionTypeId: string, manager: EntityManager): Promise<string> {
  // Lock dòng TransactionType
  const txType = await manager.findOne(TransactionType, {
    where: { id: transactionTypeId },
    lock: { mode: "pessimistic_write" }
  });

  // Tăng CurrentSEQ
  const newSEQ = txType.CurrentSEQ + (txType.IncrementSEQ || 1);
  txType.CurrentSEQ = newSEQ;
  await manager.save(txType);

  // Format: REQ-00001
  const prefix = txType.TransactionTypeCode;
  return `${prefix}-${String(newSEQ).padStart(5, '0')}`;
}
```

### 3.2. createNode (Tạo Node mới)
```typescript
async createNode(transactionTypeId: string, title: string, referenceId: string, manager: EntityManager) {
  const seq = await this.seqGenerator.generate(transactionTypeId, manager);
  const txType = await manager.findOne(TransactionType, { id: transactionTypeId });
  const initialStatus = await this.getInitialStatus(txType.WorkflowID, manager);

  return manager.save(Transaction, {
    TransactionSEQ: seq,
    TransactionTypeID: transactionTypeId,
    TransactionTypeCode: txType.TransactionTypeCode,
    TransactionTypeName: txType.TransactionTypeName,
    ReferenceID: referenceId,
    Title: title,
    StatusID: initialStatus.id,
    StatusCode: initialStatus.code,
    StatusName: initialStatus.name,
    WorkflowID: txType.WorkflowID,
    WorkflowCode: txType.WorkflowCode,
    WorkflowName: txType.WorkflowName,
  });
}
```

### 3.3. Unified Search
```typescript
async search(query: string, limit: number = 10) {
  return this.transactionRepo
    .createQueryBuilder('t')
    .where('t.Title LIKE :q OR t.TransactionSEQ LIKE :q', { q: `%${query}%` })
    .orderBy('t.CreatedAt', 'DESC')
    .limit(limit)
    .select(['t.id', 't.TransactionSEQ', 't.Title', 't.TransactionTypeName', 't.StatusName'])
    .getMany();
}
// Nâng cấp: Dùng Full-Text Search nếu DB hỗ trợ (PostgreSQL ts_query)
```

---

## 4. RỦI RO BACKEND
1. 🔴 **Race Condition SEQ:** Pessimistic Lock giải quyết. Nhưng nếu Transaction dài → Tăng wait timeout.
2. ⚠️ **Search query injection:** Sanitize input `query` trước khi chèn vào LIKE.
3. ⚠️ **Graph traversal sâu:** findRelated() có thể duyệt hàng trăm Node → Giới hạn depth = 5.
