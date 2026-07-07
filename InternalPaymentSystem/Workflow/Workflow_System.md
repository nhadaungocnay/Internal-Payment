# MODULE WORKFLOW & APPROVAL - THIẾT KẾ HỆ THỐNG CHI TIẾT
*Tác giả: BA & Systems Architect*
*Nguồn: Phase3_Workflow_Approval.md + 2026-06-17-requirement-approved.md + databaseschema.md (Schema: Workflow)*
*Trạng thái Approved: Có (2026-06-17-requirement-approved.md - 7 mục đã duyệt)*

---

## 1. TỔNG QUAN & VAI TRÒ

Module Workflow & Approval là **bộ máy điều khiển trung tâm** (Central Engine) của toàn bộ hệ thống. Mọi chứng từ (Request, Payment, Advance, BudgetTransfer, BudgetChange) đều phải đi qua đây để:
- **Chuyển trạng thái** (State Machine)
- **Tìm người duyệt** (Approval Routing)
- **Thực thi nghiệp vụ** (Post-Functions: Hold Budget, Ghi sổ...)

**Kiến trúc Hybrid:** Kết hợp 3 thành phần:
1. State Machine Workflow (Máy trạng thái)
2. Approval Tree (Cây phê duyệt phân cấp)
3. Script Registry + Sandbox (Mã JS động chạy trong môi trường cách ly)

**Quyết định kiến trúc đã Approved:**
1. Edit Lock Rule (Khóa chỉnh sửa theo Properties)
2. Transition Screens tĩnh (ScreenCode)
3. Property Dictionary (Chống gõ sai JSON)
4. Nested Logic Tree (AND/OR) cho Conditions
5. Accounting Dispatcher & Super Approvers (Bypass)

---

## 2. THIẾT KẾ DATABASE

### 2.1. Bảng cốt lõi
| Bảng | Vai trò | Trường quan trọng |
|---|---|---|
| `Status` | Danh mục trạng thái tổng quát | `StatusCode`, `StatusName` |
| `Workflow` | Quy trình (Header) | `WorkflowCode`, `WorkflowName` |
| `WorkflowStatus` | Các trạng thái thuộc 1 quy trình | `PropertiesJSON` (Cờ: editable, routing.mode) |
| `WorkflowStatusTransition` | Đường nối giữa 2 trạng thái | `PropertiesJSON` (Conditions/Validators/Post-Functions), `ScreenCode` |
| `WorkflowHistory` | Lịch sử duyệt (Immutable) | `TransactionID`, `TransitionID`, `CreatedBy` |
| `WorkflowPropertyDictionary` | Từ điển Properties | `PropertyKey`, `DataType`, `Description` |
| `WorkflowScriptRegistry` | Kho mã JS/TS động | `ScriptCode`, `ScriptType`, `ScriptContent` |

### 2.2. Cấu trúc PropertiesJSON trên Transition
```json
{
  "conditions": {
    "operator": "AND",
    "rules": [
      { "code": "BUDGET_AVAILABLE" },
      {
        "operator": "OR",
        "rules": [
          { "code": "IS_DEPARTMENT_HEAD" },
          { "code": "IS_DIRECTOR" }
        ]
      }
    ]
  },
  "validators": [
    { "code": "VALIDATE_ATTACHMENT", "errorMessage": "Thiếu hóa đơn đính kèm" }
  ],
  "postFunctions": [
    { "code": "SCRIPT_RESERVE_BUDGET", "order": 1 },
    { "code": "SCRIPT_SEND_NOTIFICATION", "order": 2 }
  ],
  "screenCode": "REJECT_SCREEN"
}
```

### 2.3. Bảng Approval (Cây phê duyệt)
| Bảng | Vai trò |
|---|---|
| `ApprovalTree` | Header: Tên cây + Mô tả |
| `ApprovalDetail` | Chi tiết bậc: `Priority`, `Limit`, `ApprovalType` (ANY/ALL), `ApproverID`/`PositionID` |
| `ApprovalDelegation` | Ủy quyền: `DelegatorID` → `DelegateeID`, `FromDate`/`ToDate` |

---

## 3. THIẾT KẾ BACKEND (NestJS)

### 3.1. Cấu trúc Module
```
src/modules/workflow/
  ├── workflow.module.ts
  ├── controllers/
  │   ├── workflow.controller.ts        ← CRUD Workflow/Status/Transition
  │   ├── script-registry.controller.ts ← CRUD Scripts + Test Sandbox
  │   └── approval.controller.ts        ← Inbox, Approve, Reject
  ├── services/
  │   ├── workflow-engine.service.ts     ← Core: executeTransition()
  │   ├── condition-evaluator.service.ts ← Parse & eval Nested AND/OR tree
  │   ├── script-executor.service.ts     ← isolated-vm Sandbox Runner
  │   ├── approval-router.service.ts     ← Tìm người duyệt tiếp theo
  │   └── approval-inbox.service.ts      ← Query việc cần duyệt
  └── entities/
```

### 3.2. Core Engine: `executeTransition()`
```typescript
// Pseudocode - WorkflowEngineService

async executeTransition(transactionId, transitionId, payload, currentUser) {
  return await dataSource.transaction(async (manager) => {
    // 1. Lấy Transaction + Transition hiện tại
    const txn = await manager.findOne(Transaction, { id: transactionId, lock: "pessimistic_write" });
    const transition = await this.getTransition(transitionId);
    
    // 2. Evaluate Conditions (AND/OR Tree)
    const conditionsMet = await this.conditionEvaluator.evaluate(transition.conditions, txn);
    if (!conditionsMet) throw new ForbiddenException("Điều kiện không thỏa mãn");
    
    // 3. Run Validators
    for (const validator of transition.validators) {
      await this.scriptExecutor.runInSandbox(validator.code, { txn, payload });
    }
    
    // 4. Update Status on Transaction (Centralized State)
    txn.StatusID = transition.NextStatusID;
    txn.StatusCode = transition.NextStatusCode;
    await manager.save(txn);
    
    // 5. Run Post-Functions (Ordered)
    for (const pf of transition.postFunctions.sort(by order)) {
      await this.scriptExecutor.runInSandbox(pf.code, { txn, payload, manager });
    }
    
    // 6. Log to WorkflowHistory (Immutable)
    await manager.save(WorkflowHistory, { transactionId, transitionId, createdBy: currentUser });
    
    // 7. Route to next approver (if applicable)
    const nextStatus = await this.getWorkflowStatus(transition.NextStatusID);
    if (nextStatus.properties?.routing?.mode === 'APPROVAL_TREE') {
      await this.approvalRouter.findNextApprover(txn, manager);
    }
  });
}
```

### 3.3. Sandbox Executor (isolated-vm)
```typescript
// Chạy Script trong môi trường cách ly
async runInSandbox(scriptCode, context) {
  const script = await this.getScript(scriptCode); // Lấy từ WorkflowScriptRegistry
  const isolate = new ivm.Isolate({ memoryLimit: 8 }); // Giới hạn 8MB RAM
  const ctx = isolate.createContextSync();
  
  // Inject API an toàn (Chỉ cho đọc, không cho ghi trực tiếp vào DB)
  ctx.global.setSync('transaction', new ivm.ExternalCopy(context.txn).copyInto());
  ctx.global.setSync('payload', new ivm.ExternalCopy(context.payload).copyInto());
  
  // Chạy script với timeout 5 giây
  const result = ctx.evalSync(script.content, { timeout: 5000 });
  isolate.dispose();
  return result;
}
```

### 3.4. API Endpoints
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/api/v1/approval/inbox` | Việc cần duyệt cho Current User |
| POST | `/api/v1/workflow/:transactionId/execute/:transitionId` | Kích hoạt chuyển trạng thái |
| POST | `/api/v1/workflow/registry/test` | Admin test Script trong Sandbox |
| GET | `/api/v1/workflow/:workflowId/diagram` | Trả về JSON để vẽ State Machine diagram |

---

## 4. THIẾT KẾ FRONTEND (Next.js)

### 4.1. Cấu trúc Routing
```
/workflow/list               → Danh sách Workflows
/workflow/:id/designer       → State Machine Designer (Drag & Drop)
/workflow/scripts            → Script Registry (Code Editor)
/workflow/properties         → Property Dictionary Manager

/approval/inbox              → Kanban Board việc cần duyệt
/approval/trees              → Cây phê duyệt Builder
/approval/delegations        → Quản lý ủy quyền
```

### 4.2. Component đặc biệt
- **WorkflowDesigner:** Giao diện kéo thả Node (Status) và Edge (Transition) dạng Flowchart. Click vào Edge → Popup cấu hình Conditions/Scripts/ScreenCode.
- **QueryBuilder:** Component cho Admin cấu hình AND/OR Logic Tree trực quan (Kéo thả nhóm Rule).
- **TransitionButtons:** Component render động các nút bấm chuyển trạng thái trên form chứng từ. Đọc Transition từ API → Kiểm tra Conditions → Chỉ hiển thị nút mà user có quyền bấm.
- **ApprovalTimeline:** Thanh tiến trình phê duyệt dạng tracking Shopee (Đã trình → Chờ Sếp A → Đã duyệt bởi Sếp B).
- **CodeEditor (Monaco):** Cho Admin viết Script JS với IntelliSense, Syntax Highlighting. Nút "Test" chọc API Sandbox trước khi lưu.

---

## 5. ƯU ĐIỂM
1. **Jira-style Properties:** Cấu hình hành vi trạng thái bằng JSON, không cần sửa code.
2. **Nested AND/OR Logic:** Điều kiện lồng nhau vô hạn mà không cần thay đổi DB Schema.
3. **Script Sandbox (isolated-vm):** Cho phép viết mã động an toàn. Script lỗi không làm sập server.
4. **Property-Driven Routing:** Một Workflow có thể phục vụ nhiều luồng duyệt khác nhau chỉ bằng cách thay đổi `routing.mode`.
5. **Transition Screens tĩnh:** Ổn định, Type-safe, không lặp lại sai lầm Dynamic Views.

## 6. KHUYẾT ĐIỂM & RỦI RO

### Rủi ro 1: Script độc hại hoặc Vòng lặp vô hạn
- **Mô tả:** Admin viết Script `while(true){}` hoặc cố ý gọi API xóa dữ liệu.
- **Mức độ:** 🔴 NGUY HIỂM
- **Khắc phục:** 
  - Sandbox `isolated-vm` chặn truy cập `process`, `require`, `fetch`.
  - Giới hạn RAM: 8MB. Giới hạn thời gian: 5 giây. Vượt quá → Kill ngay.
  - Script chỉ được ĐỌC context (`transaction`, `payload`). Mọi thao tác GHI phải thông qua API nội bộ mà Backend kiểm soát.

### Rủi ro 2: Circular Transition (Chuyển trạng thái vòng tròn)
- **Mô tả:** Admin cấu hình Status A → B → C → A. Post-Function ở C tự động trigger Transition về A. Hệ thống chạy vòng vô hạn.
- **Mức độ:** 🔴 NGUY HIỂM
- **Khắc phục:** Thêm `Max Transition Depth` (Giới hạn số lần chuyển trạng thái trong 1 request = 10). Nếu vượt quá → Throw Exception + Rollback.

### Rủi ro 3: Approval Tree Deadlock (Không tìm được người duyệt)
- **Mô tả:** Tờ trình 100 triệu, nhưng Cây phê duyệt chỉ có Trưởng phòng (Limit 50 triệu). Không ai có đủ Limit → Phiếu bị "treo" vĩnh viễn.
- **Mức độ:** ⚠️ TRUNG BÌNH
- **Khắc phục:** Thêm cơ chế `Fallback Approver` (Người duyệt dự phòng). Nếu không tìm được ai, tự động đẩy lên Super Approver hoặc BudgetManager.

### Rủi ro 4: PropertiesJSON bị corrupt
- **Mô tả:** JSON bị lỗi syntax (thiếu dấu ngoặc) → Workflow Engine không parse được → Tất cả phiếu đang chạy Workflow đó bị kẹt cứng.
- **Mức độ:** 🔴 NGUY HIỂM
- **Khắc phục:** 
  - Backend BẮT BUỘC validate JSON schema trước khi lưu vào DB (Dùng AJV hoặc Zod).
  - UI Query Builder chỉ cho kéo thả, không cho gõ JSON tay → Đảm bảo output luôn hợp lệ.
