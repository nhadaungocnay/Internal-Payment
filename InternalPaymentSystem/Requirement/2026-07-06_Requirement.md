# Yêu cầu ngày 2026-07-06

## 1.1. Bổ sung trường cho Approval Tree
- **Mô tả:** Tại màn hình/chức năng Approval Tree (Cây phê duyệt), cần bổ sung thêm 2 trường thông tin:
  1. Kế toán thanh toán
  2. Người mua hàng
- **Mục đích:** Để hỗ trợ tự động điền trước (pre-fill) dữ liệu vào form. Cụ thể: 
  - Điền trước vào phần chọn "Người mua hàng" bên chức năng Request.
  - Điền trước vào phần "Kế toán" bên chức năng Thanh toán (Payment) hoặc Tạm ứng (Advance Payment) khi người dùng chọn một cây phê duyệt cụ thể.

## 1.2. Màn hình Chi tiết Request (Tờ trình)
- **Mô tả:** Ngân sách (Budget) hiện tại không được hiển thị trong phần xem chi tiết của chức năng Request.
- **Yêu cầu:** Cần bổ sung hiển thị thông tin Ngân sách vào màn hình detail của Request.

## 1.3. Menu Setup cho Budget Approval Tree
- **Mô tả:** Chức năng "Budget Approval Tree" (Cây phê duyệt ngân sách) chưa hiển thị trên thanh menu bên trái (navigation menu).
- **Yêu cầu:** Cần bổ sung "Budget Approval Tree" vào menu để người dùng có thể truy cập và thiết lập (setup).

## 1.4. Bổ sung trường cho Request (Tờ trình)
- **Mô tả:** Chức năng tạo mới và xem thông tin Request hiện tại đang thiếu các trường thông tin về người mua hàng và người đề nghị.
- **Yêu cầu:** Bổ sung thêm 2 trường "Người mua hàng" và "Người đề nghị" vào form tạo mới và màn hình xem thông tin chi tiết của Request.

## Yêu cầu ngày 2026-07-06: Tích hợp Approval Tree vào Workflow Engine
- **Vấn đề ghi nhận:** Trên giao diện Chi tiết Tờ trình, trạng thái "Chờ Trưởng phòng duyệt" được định nghĩa trong Workflow có cài đặt thuộc tính `APPROVAL ROUTING` (chỉ định dùng Cây phê duyệt). Tuy nhiên thực tế thì luồng phê duyệt chưa chạy theo cây (không hiển thị danh sách người duyệt theo hạn mức/độ ưu tiên của cây), mà chỉ hiện nút chuyển trạng thái Workflow (Duyệt thông qua) một cách cứng nhắc.
- **Nguyên nhân cốt lõi:** Hệ thống hiện tại đang có 2 engine hoạt động độc lập:
  1. **Workflow Engine:** Quản lý đường đi (Nodes/Edges) của tờ trình.
  2. **Approval Tree Engine:** Quản lý cơ chế duyệt cấp bậc (Priority, Limit, Vote).
  Hiện tại 2 bộ máy này chưa được "móc" vào nhau tại thời điểm chạy thực tế (Runtime).
- **Giải pháp đề xuất (Kiến trúc tích hợp):**
  1. Khi Workflow chạy đến một Trạng thái (Status) có cấu hình `Approval Routing`, Workflow Engine sẽ **tạm dừng (Pause)** việc tự do bấm nút chuyển trạng thái.
  2. Quyền điều khiển được giao lại cho **Approval Tree Engine** để load danh sách các bước duyệt (ApprovalDetail) từ Cây phê duyệt của Tờ trình.
  3. Giao diện (UI) sẽ render danh sách người duyệt trong Cây phê duyệt. Chỉ người đến lượt duyệt mới có nút bấm.
  4. Sau khi người cuối cùng trong Cây phê duyệt hoàn tất duyệt (hoặc đạt đủ số Vote), Approval Tree Engine sẽ báo lại cho Workflow Engine để tự động chạy Transition (chuyển sang bước tiếp theo).

---

## Mục 2: [TALK] Approval Routing không kích hoạt + Thiếu Control chọn Transition

### 2.1. Mô tả vấn đề (Từ người dùng)

> "Chỗ này vẫn chưa kích hoạt và chúng ta đang thiếu 1 cái control để chuyển sang từ chối hoặc duyệt thì chạy transition nào trong workflow"

**Hiện tượng thực tế (quan sát từ screenshot):**
- Trạng thái "Chờ Trưởng phòng duyệt" đã cấu hình **APPROVAL ROUTING = "Cây phê duyệt bộ phận"** trong Workflow Designer.
- Tuy nhiên, khi Submit tờ trình, luồng chạy thẳng: `BẮT ĐẦU (DRAFT)` → `Chờ Trưởng phòng duyệt` → `Đã duyệt hoàn thành`, mà **KHÔNG dừng lại chờ cây phê duyệt**.
- Không hiện các nút "Duyệt" / "Từ chối" theo Cây phê duyệt, mà hiện nút Transition mặc định của Workflow.

### 2.2. Phân tích nguyên nhân gốc rễ (BA/DBA - [CHECK])

#### ❌ Lỗi #1: Data Mismatch — `routing.mode` bị lồng sai cấp trong DB

**Luồng lưu (Frontend → Backend → DB):**
- Frontend Designer gửi: `node.data.propertiesJSON = { "routing.mode": "APPROVAL_TREE" }`
- Backend `workflow-designer.service.ts` (dòng 147-157) lưu vào `status.PropertiesJSON`:
```json
{
  "ui": { "position": {...}, "category": "IN_PROGRESS" },
  "editable": false,
  "propertiesJSON": { "routing.mode": "APPROVAL_TREE" }  // ← Nested vào key "propertiesJSON"!
}
```

**Luồng đọc (Engine runtime):**
- `workflow-engine.service.ts` dòng 289 đọc: `nextStatusProps?.['routing.mode']` — tức đọc **cấp gốc**.
- Nhưng data thực tế nằm ở `nextStatusProps.propertiesJSON['routing.mode']`.

→ **Kết luận: Sai cấp JSON → `routing.mode` luôn trả về `undefined` → Approval Routing không bao giờ kích hoạt.**

**Bằng chứng (truy vấn DB thực tế):**
```
sqlite> SELECT PropertiesJSON FROM WorkflowStatus WHERE StatusName = 'Chờ Trưởng phòng duyệt' AND id = 'wfs00000-...-000000000002';
→ {"ui":{"position":{"x":-35.5,"y":10.5},"category":"IN_PROGRESS","allowGlobal":false},"properties":[],"editable":false,"propertiesJSON":{"routing.mode":"APPROVAL_TREE"}}
```

#### ❌ Lỗi #2: Thiếu Control mapping Tree Vote → Workflow Transition

Hiện tại, khi Approval Tree duyệt xong hoặc từ chối, code đoán transition bằng cách lọc tên cứng:
```typescript
const forwardTrans = nextTransitions.find(t => t.TransitionName.toLowerCase() !== 'từ chối');
```

**Vấn đề:**
- Hardcode tên tiếng Việt → fragile, dễ sai nếu admin đặt tên khác.
- Nếu có 3+ transitions (ví dụ: "Duyệt", "Trả về sửa", "Từ chối") → chọn sai.
- **Cần 1 cơ chế mapping rõ ràng** trong cấu hình Workflow.

**DB thực tế cho "Chờ Trưởng phòng duyệt" có 2 transitions:**
| ID | TransitionName | → ToStatus |
|---|---|---|
| `wft...002` | Duyệt thông qua | Đã duyệt hoàn thành |
| `329a6b21-...` | Từ chối | Từ chối |

### 2.3. Đề xuất giải pháp

#### Giải pháp Lỗi #1 (Fix Engine đọc đúng cấp nested):

Sửa `workflow-engine.service.ts` tại dòng 289 để đọc cả 2 cấp:
```typescript
const routingMode = nextStatusProps?.propertiesJSON?.['routing.mode'] || nextStatusProps?.['routing.mode'];
if (routingMode === 'APPROVAL_TREE') { ... }
```

#### Giải pháp Lỗi #2 (Thêm mapping Approve/Reject Transition):

**Bước a)** Trong Workflow Designer FE, khi admin chọn `APPROVAL_TREE`, hiện thêm 2 dropdown:
- "Transition khi Duyệt xong" → danh sách transitions đi ra từ status hiện tại.
- "Transition khi Từ chối" → danh sách transitions đi ra từ status hiện tại.

**Bước b)** Giá trị lưu vào `propertiesJSON`:
```json
{
  "routing.mode": "APPROVAL_TREE",
  "routing.approveTransitionId": "wft00000-...-000000000002",
  "routing.rejectTransitionId": "329a6b21-...-f3200481a1ae"
}
```

**Bước c)** Engine đọc mapping này thay vì đoán:
```typescript
if (activeTransitionId === 'TREE_APPROVE') {
  activeTransitionId = routingProps['routing.approveTransitionId'];
}
if (activeTransitionId === 'TREE_REJECT') {
  activeTransitionId = routingProps['routing.rejectTransitionId'];
}
```

---

## Mục 3: [TALK] Phân tích sâu — Áp dụng pattern "Follow Up Transition" (Jira JSU) cho Approval Routing

### 3.1. Hiểu "Follow Up Transition" của Jira

**Cơ chế cốt lõi:**

Trong Jira, "Follow Up Transition" là một **Post-function** được gắn vào một Transition. Sau khi Transition thực thi xong (issue đã đến trạng thái mới), Post-function này sẽ:

1. Nhìn vào **tất cả Transitions đi ra** từ trạng thái mới.
2. Đánh giá **Conditions** của từng Transition đó.
3. Nếu **đúng 1 Transition** thỏa mãn Condition → **Tự động thực thi** Transition đó (issue nhảy tiếp).
4. Nếu **0 hoặc 2+** Transitions thỏa mãn → **Dừng lại** (không đoán được → issue ở yên tại trạng thái hiện tại).

**Đặc điểm quan trọng:**
- Không cần cấu hình tham số phức tạp — logic hoàn toàn dựa vào Conditions đã cấu hình trên các Transition.
- Là một Post-function (chạy sau khi đổi trạng thái), đặt **cuối cùng** trong danh sách post-functions.
- Có cơ chế chống loop vô hạn (nếu A → B → A → B → ..., Jira sẽ dừng).

### 3.2. Đề xuất của người dùng — Mapping vào hệ thống

```
Status A  →(transition "Trình duyệt")→  Status B (Enable Approval)
                                            │
                                            ├──(pass Condition/Validate) ──→ Auto Status C (Đã duyệt)
                                            │
                                            └──(false) ──→ Auto Status D (Từ chối)
```

**Giải thích bằng ví dụ cụ thể trong hệ thống hiện tại:**

| Bước | Status | Hành vi |
|---|---|---|
| 1 | `BẮT ĐẦU (DRAFT)` | User bấm "Trình duyệt" |
| 2 | `CHỜ TRƯỞNG PHÒNG DUYỆT` | Workflow Engine đến đây → phát hiện `APPROVAL_ROUTING = APPROVAL_TREE` → **Tạm dừng** → Giao quyền cho Approval Tree Engine |
| 3a | *(Nội bộ Approval Tree)* | Cây phê duyệt chạy: Priority 1 duyệt → Priority 2 duyệt → ... → Tất cả duyệt xong |
| 3b | *(Approval Tree kết thúc)* | Approval Tree Engine báo lại: **Kết quả = APPROVED hoặc REJECTED** |
| 4 | **Follow Up Transition** | Engine đánh giá Conditions trên các Transition đi ra từ "CHỜ TRƯỞNG PHÒNG DUYỆT": |
| 4a | | Condition "Approval Tree = APPROVED" → thỏa mãn → **Auto chuyển sang "ĐÃ DUYỆT HOÀN THÀNH"** |
| 4b | | Condition "Approval Tree = REJECTED" → thỏa mãn → **Auto chuyển sang "TỪ CHỐI"** |

### 3.3. Phân tích sâu — So sánh 2 cách tiếp cận

#### Cách A: Hiện tại (Hardcode Transition ID / Tên)

```
executeTransition("TREE_APPROVE") 
  → filter(TransitionName !== 'Từ chối') 
  → chọn cái còn lại 
  → executeTransition(forwardTrans.id)
```

| Ưu điểm | Nhược điểm |
|---|---|
| Đơn giản, ít code | Fragile — hardcode tên tiếng Việt |
| Chạy nhanh | Không mở rộng được (3+ transition → sai) |
| | Admin không control được mapping |

#### Cách B: Follow Up Transition (Đề xuất mới)

```
Transition "Trình duyệt" → Status B
  Post-function: FOLLOW_UP_TRANSITION
    → Evaluate Conditions trên tất cả Transitions đi ra từ B
    → Nếu đúng 1 cái thỏa → auto-execute
```

| Ưu điểm | Nhược điểm |
|---|---|
| Admin tự cấu hình Condition trên Transition — 100% linh hoạt | Cần implement thêm post-function type mới |
| Không hardcode tên — ngôn ngữ bất kỳ | Approval Tree là async (chờ nhiều người duyệt) — không giống Jira (sync) |
| Tái sử dụng cho nhiều luồng (không chỉ Approval) | Cần giải bài toán: **khi nào trigger Follow Up?** |
| Có thể mở rộng: 3, 4, 5 nhánh từ 1 status | |

### 3.4. Bài toán cần giải quyết — Sự khác biệt chính

**Trong Jira:** Follow Up Transition chạy **đồng bộ** (sync) — ngay sau khi đổi trạng thái, nó evaluate conditions và nhảy tiếp.

**Trong hệ thống của chúng ta:** Approval Tree là **bất đồng bộ** (async) — phải chờ nhiều người duyệt (có thể ngày/tuần). Follow Up Transition chỉ có thể trigger **sau khi Approval Tree kết thúc**, không phải ngay khi vào trạng thái.

→ **Giải pháp:** Chia Follow Up Transition thành 2 thời điểm trigger:

| Trigger Point | Khi nào chạy | Ví dụ |
|---|---|---|
| `ON_ENTER` (mặc định — giống Jira) | Ngay khi issue vào status mới | Follow Up Transition cho các bước không cần approval |
| `ON_APPROVAL_COMPLETE` (mới) | Sau khi Approval Tree kết thúc (APPROVED hoặc REJECTED) | Follow Up Transition cho các bước có APPROVAL_ROUTING |

### 3.5. Thiết kế đề xuất mới — Kết hợp cả 2

**Workflow Designer UI — Cấu hình Transition:**

Trên mỗi Transition (edge), phần Post-functions đã có sẵn, chỉ cần thêm 1 loại script mới:

```
Post-functions:
  ├── BUDGET_HOLD (đã có)
  ├── BUDGET_COMMIT (đã có)
  └── FOLLOW_UP_TRANSITION (MỚI) ← Thêm vào danh sách Script Editor
```

**Workflow Designer UI — Cấu hình Condition trên Transition đi ra:**

Trên Transition "Duyệt thông qua" (từ Status B → C), thêm Condition:
```
Condition: APPROVAL_RESULT = "APPROVED"
```

Trên Transition "Từ chối" (từ Status B → D), thêm Condition:
```
Condition: APPROVAL_RESULT = "REJECTED"  
```

**Engine Runtime — Luồng chạy:**

```
1. executeTransition("Trình duyệt") → Status B
2. Post-functions chạy lần lượt:
   a. (Các post-function khác)
   b. FOLLOW_UP_TRANSITION:
      - Check routing.mode = APPROVAL_TREE? 
        YES → Gọi approvalRouter.findNextApprover() → Dừng lại (async)
        NO  → Evaluate Conditions → Auto-transition (sync)
3. (Async) Khi user duyệt/từ chối qua API:
   - Approval Tree Engine xử lý vote
   - Khi tree kết thúc → Set txn.ApprovalResult = "APPROVED" hoặc "REJECTED"
   - Re-trigger FOLLOW_UP_TRANSITION:
     - Evaluate Conditions trên các Transition đi ra
     - "APPROVAL_RESULT = APPROVED" → match Transition "Duyệt thông qua" → Auto execute
```

### 3.6. Tổng kết — Khuyến nghị của BA

| Tiêu chí | Cách A (Hardcode hiện tại) | Cách B (Follow Up Transition) |
|---|---|---|
| Độ phức tạp implement | Thấp | Trung bình |
| Tính mở rộng | ❌ Kém | ✅ Tốt |
| Admin tự cấu hình | ❌ Không | ✅ Có |
| Tái sử dụng cho luồng khác | ❌ Không | ✅ Có |
| Phù hợp kiến trúc Jira-like | ❌ Không | ✅ Hoàn toàn |
| Rủi ro regression | Thấp | Trung bình (cần test kỹ) |

**Khuyến nghị:** Áp dụng Cách B — Follow Up Transition. Đây là thiết kế đúng hướng, mở rộng được, và cho phép admin tự cấu hình luồng duyệt mà không cần developer sửa code.

---

## Mục 4: [TALK] Thiết kế chi tiết — Approval Transition + Unified ApprovalTreeType

### 4.1. Quyết định thiết kế (Từ người dùng)

> **1.** Khi Approval Tree chạy hết (hoặc thoả điều kiện), ghi kết quả (True/False) vào **một trường cụ thể** trên Transaction. Kết quả này được đem so sánh với Condition trên các Transition đi ra → Transition nào thỏa thì tự động chạy.
>
> **2.** Chỉ tập trung vào Approval, không làm 100% giống Jira. Cụ thể:
> - Post-function: **`APPROVAL_TRANSITION`** (không phải generic Follow Up)
> - Condition: **`CONDITION_APPROVAL_APPROVE`** và **`CONDITION_APPROVAL_REJECT`**
>
> **3.** Approval Tree sẽ **bao gồm luôn phê duyệt kế toán** — chỉ khác `ApprovalTreeType`. Không hardcode `ACCOUNTING_DISPATCH` trong workflow nữa. Một workflow có thể có nhiều nhánh approval khác nhau.

### 4.2. Phân tích kiến trúc — Trước vs Sau

#### TRƯỚC (hiện tại):

```
WorkflowStatus.PropertiesJSON:
  routing.mode = "APPROVAL_TREE"      ← hardcoded loại 1
  routing.mode = "ACCOUNTING_DISPATCH" ← hardcoded loại 2
```
- Engine phải `if/else` cho từng loại routing
- Muốn thêm loại mới phải sửa code Engine
- Kế toán tiếp nhận hoàn toàn tách biệt với Approval Tree

#### SAU (đề xuất mới):

```
WorkflowStatus.PropertiesJSON:
  routing.mode = "APPROVAL_TREE"  ← CHỈ CÓ 1 loại duy nhất

Transaction:
  ApprovalTreeID → tham chiếu tới ApprovalTree
  ApprovalResult = "APPROVED" / "REJECTED" / null  ← TRƯỜNG MỚI

ApprovalTree:
  ApprovalTreeType = "DEPARTMENT"  ← Phê duyệt bộ phận (trưởng phòng, CFO...)
  ApprovalTreeType = "ACCOUNTING"  ← Kế toán tiếp nhận
  ApprovalTreeType = "COMPLIANCE"  ← (Tương lai) Tuân thủ pháp lý
  ApprovalTreeType = "CUSTOM"      ← (Tương lai) Tùy chỉnh
```

### 4.3. Chi tiết các thành phần mới

#### A. Trường mới trên Transaction: `ApprovalResult`

| Field | Type | Giá trị | Mô tả |
|---|---|---|---|
| `ApprovalResult` | varchar(20), nullable | `null` | Chưa có kết quả (đang chờ duyệt) |
| | | `"APPROVED"` | Cây phê duyệt đã hoàn tất — TẤT CẢ ĐỀU DUYỆT |
| | | `"REJECTED"` | Cây phê duyệt bị từ chối bởi 1 người trong cây |

**Thời điểm ghi:**
- Khi người cuối cùng trong cây duyệt xong → `ApprovalResult = "APPROVED"`
- Khi bất kỳ ai từ chối → `ApprovalResult = "REJECTED"`
- Khi Transaction mới vào status có Approval → `ApprovalResult = null` (reset)

#### B. Post-function mới: `APPROVAL_TRANSITION`

Thêm vào bảng `WorkflowScriptRegistry`:

| ScriptCode | ScriptName | ScriptType | IsSystem |
|---|---|---|---|
| `APPROVAL_TRANSITION` | Chạy phê duyệt theo Cây phê duyệt | `POST_FUNCTION` | true |

**Hành vi runtime:**
```
APPROVAL_TRANSITION(txn, manager):
  1. txn.ApprovalResult = null       // Reset kết quả
  2. approvalRouter.findNextApprover(txn, manager)  // Tìm người duyệt đầu tiên
  3. Nếu CurrentApproverID != '' → DỪNG (chờ async)
  4. Nếu CurrentApproverID == '' → Cây rỗng → ApprovalResult = "APPROVED"
     → evaluateAndFollowUp()  // Evaluate conditions trên transitions đi ra
```

#### C. Condition mới: `CONDITION_APPROVAL_APPROVE` và `CONDITION_APPROVAL_REJECT`

Thêm vào bảng `WorkflowScriptRegistry`:

| ScriptCode | ScriptName | ScriptType | IsSystem | ScriptContent |
|---|---|---|---|---|
| `CONDITION_APPROVAL_APPROVE` | Kết quả phê duyệt: Đã duyệt | `CONDITION` | true | `return txn.ApprovalResult === 'APPROVED';` |
| `CONDITION_APPROVAL_REJECT` | Kết quả phê duyệt: Từ chối | `CONDITION` | true | `return txn.ApprovalResult === 'REJECTED';` |

**Admin cấu hình trong Workflow Designer:**

```
Transition "Duyệt thông qua" (Status B → C):
  Conditions:
    └── CONDITION_APPROVAL_APPROVE    ← admin kéo thả từ danh sách

Transition "Từ chối" (Status B → D):
  Conditions:
    └── CONDITION_APPROVAL_REJECT     ← admin kéo thả từ danh sách
```

#### D. Trường mới trên ApprovalTree: `ApprovalTreeType`

| Field | Type | Giá trị mặc định |
|---|---|---|
| `ApprovalTreeType` | varchar(50) | `"DEPARTMENT"` |

| Giá trị | Mô tả | Ví dụ |
|---|---|---|
| `DEPARTMENT` | Phê duyệt theo tổ chức/bộ phận | Trưởng phòng → CFO |
| `ACCOUNTING` | Kế toán tiếp nhận xử lý | Kế toán thanh toán |
| `COMPLIANCE` | (Tương lai) Kiểm tra tuân thủ | Pháp chế |

**Lưu ý:** `ApprovalType` hiện tại (ORG/ANY/ALL/VOTE) vẫn giữ nguyên — đây là **cơ chế duyệt** (tuần tự/song song/bầu chọn). `ApprovalTreeType` mới là **loại cây** (ai duyệt: bộ phận hay kế toán).

### 4.4. Luồng chạy hoàn chỉnh (End-to-End)

```
┌─────────────────────────────────────────────────────────────────┐
│ 1. User bấm "Trình duyệt"                                     │
│    → executeTransition("Trình duyệt")                          │
│    → Status: DRAFT → CHỜ TRƯỞNG PHÒNG DUYỆT                   │
│                                                                 │
│ 2. Post-functions chạy lần lượt:                                │
│    a. BUDGET_HOLD (giữ ngân sách)                               │
│    b. APPROVAL_TRANSITION:                                      │
│       - txn.ApprovalResult = null                               │
│       - approvalRouter.findNextApprover(txn)                    │
│       - CurrentApproverID = "emp-001" → DỪNG (async)            │
│                                                                 │
│ 3. UI hiển thị: "Đang chờ emp-001 duyệt"                       │
│    → emp-001 nhấn "Duyệt" → API submitTreeVote(TREE_APPROVE)   │
│    → approvalRouter.findNextApprover(txn) → emp-002             │
│    → emp-002 nhấn "Duyệt" → không còn ai                       │
│    → txn.ApprovalResult = "APPROVED"                            │
│                                                                 │
│ 4. Re-trigger APPROVAL_TRANSITION:                              │
│    → evaluateAndFollowUp():                                     │
│      - Quét transitions từ "CHỜ TRƯỞNG PHÒNG DUYỆT"            │
│      - "Duyệt thông qua" → Condition APPROVAL_APPROVE → TRUE ✅│
│      - "Từ chối" → Condition APPROVAL_REJECT → FALSE ❌         │
│      - Đúng 1 cái → Auto executeTransition("Duyệt thông qua") │
│    → Status: CHỜ TRƯỞNG PHÒNG DUYỆT → ĐÃ DUYỆT HOÀN THÀNH   │
└─────────────────────────────────────────────────────────────────┘
```

**Trường hợp từ chối:**
```
│ 3b. emp-001 nhấn "Từ chối"                                     │
│     → txn.ApprovalResult = "REJECTED"                           │
│     → Re-trigger: APPROVAL_REJECT = TRUE → Auto "Từ chối"      │
│     → Status: CHỜ TRƯỞNG PHÒNG DUYỆT → TỪ CHỐI               │
```

### 4.5. Loại bỏ hardcode `ACCOUNTING_DISPATCH`

**Trước:**
```typescript
// workflow-engine.service.ts dòng 304
} else if (nextStatusProps?.['routing.mode'] === 'ACCOUNTING_DISPATCH') {
  await this.approvalRouter.dispatchToAccountant(txn, ...);
}
```

**Sau:**
- Xoá toàn bộ nhánh `ACCOUNTING_DISPATCH`
- Kế toán tiếp nhận = 1 ApprovalTree với `ApprovalTreeType = "ACCOUNTING"`, chỉ có 1 ApprovalDetail (priority 1 = kế toán)
- Khi Transaction được tạo, chọn ApprovalTree phù hợp (có thể khác nhau cho từng bước trong workflow)
- **Kết quả:** Engine không cần biết "ai đang duyệt" — Engine chỉ cần biết "có Approval → chạy APPROVAL_TRANSITION"

### 4.6. Tóm tắt thay đổi cần làm

| # | Phạm vi | Thay đổi | Loại |
|---|---|---|---|
| 1 | `Transaction.entity.ts` | Thêm field `ApprovalResult: varchar(20), nullable` | Schema |
| 2 | `ApprovalTree.entity.ts` | Thêm field `ApprovalTreeType: varchar(50), default "DEPARTMENT"` | Schema |
| 3 | `WorkflowScriptRegistry` (seed data) | Thêm 3 records: `APPROVAL_TRANSITION`, `CONDITION_APPROVAL_APPROVE`, `CONDITION_APPROVAL_REJECT` | Data |
| 4 | `workflow-engine.service.ts` | Xử lý post-function `APPROVAL_TRANSITION` + re-trigger sau khi vote | Code |
| 5 | `workflow-engine.service.ts` | Xóa nhánh `ACCOUNTING_DISPATCH` hardcode | Code |
| 6 | `condition-evaluator.service.ts` | Hỗ trợ built-in conditions (không cần chạy script sandbox) | Code |
| 7 | Workflow Designer FE | Dropdown `APPROVAL_TREE` trên status không cần nữa (thay bằng Post-function trên transition) | FE |

---

## Mục 5: [TALK] ApprovalTreeType tách table + Cơ chế Resolver (Chọn đúng cây cho đúng bước)

### 5.1. Vấn đề cần giải quyết

> **Từ người dùng:** "ApprovalTreeType nên tách thành table để quản lý. APPROVAL_TREE chạy theo trường cây phê duyệt của request. ACCOUNTING_DISPATCH chạy theo trường cây phê duyệt chi phí kế toán. Cần làm rõ để tương lai quản lý dễ dàng."

**Bài toán cốt lõi:** Khi `APPROVAL_TRANSITION` post-function chạy, nó cần biết:
1. **Loại cây** nào? (Bộ phận? Kế toán? Ngân sách?)
2. **Lấy cây từ đâu?** (Từ trường nào trên Transaction/Request/Advance/Payment?)
3. **Ghi kết quả vào đâu?** (Nếu có 2 bước approval trong 1 workflow, kết quả phải tách biệt)

### 5.2. Thực trạng dữ liệu hiện tại

Phân tích entity cho thấy ApprovalTreeID đã tồn tại ở nhiều nơi:

| Nguồn | Trường | Mô tả |
|---|---|---|
| `Request.ApprovalTreeID` | uuid | Cây phê duyệt bộ phận (chọn khi tạo tờ trình) |
| `Transaction.ApprovalTreeID` | uuid | Copy từ Request khi submit — Engine dùng trường này |
| `RequestTemplate.ApprovalTreeID` | uuid | Cây phê duyệt mặc định của template |
| `BudgetApprovalTree` | Bảng mapping | Cây phê duyệt riêng cho Budget |
| `ApprovalTree.PaymentAccountantID` | uuid | Kế toán thanh toán — **gắn cứng trong tree** |

**Vấn đề:** Transaction chỉ có **1 trường** `ApprovalTreeID`. Nếu workflow có 2 bước approval (bộ phận + kế toán), không có chỗ lưu tham chiếu cây thứ 2.

### 5.3. Thiết kế: Bảng `ApprovalTreeType` (master data)

```sql
CREATE TABLE ApprovalTreeType (
  id            UUID PRIMARY KEY,
  TypeCode      VARCHAR(50) NOT NULL UNIQUE,   -- 'DEPARTMENT', 'ACCOUNTING', ...
  TypeName      NVARCHAR(255),                 -- 'Phê duyệt bộ phận', ...
  Description   NVARCHAR(500),
  ResolverCode  VARCHAR(100),                  -- Tên resolver function (xem 5.4)
  Active        BOOLEAN DEFAULT TRUE,
  SortOrder     INT DEFAULT 0
);
```

**Seed data mẫu:**

| TypeCode | TypeName | ResolverCode |
|---|---|---|
| `DEPARTMENT` | Phê duyệt bộ phận | `RESOLVE_FROM_REQUEST` |
| `ACCOUNTING` | Kế toán tiếp nhận | `RESOLVE_FROM_TREE_ACCOUNTANT` |
| `BUDGET` | Phê duyệt ngân sách | `RESOLVE_FROM_BUDGET` |

### 5.4. Cơ chế Resolver — Mỗi loại cây lấy từ nguồn khác nhau

**Resolver** là logic tìm đúng `ApprovalTree` dựa trên `TypeCode` và context của Transaction.

```typescript
// approval-tree-resolver.ts (MỚI)

async resolveTree(
  txn: Transaction,
  treeTypeCode: string,
  manager: EntityManager
): Promise<ApprovalTree | null> {

  switch (treeTypeCode) {

    case 'DEPARTMENT':
      // Lấy từ Request.ApprovalTreeID (đã copy sang Transaction.ApprovalTreeID)
      if (txn.ApprovalTreeID) {
        return manager.findOne(ApprovalTree, { where: { id: txn.ApprovalTreeID } });
      }
      return null;

    case 'ACCOUNTING':
      // Lấy Kế toán từ cây phê duyệt hiện tại (PaymentAccountantID)
      // HOẶC: Tạo cây riêng cho kế toán nếu muốn tách biệt
      if (txn.ApprovalTreeID) {
        const tree = await manager.findOne(ApprovalTree, { 
          where: { id: txn.ApprovalTreeID } 
        });
        if (tree?.PaymentAccountantID) {
          // Tìm ApprovalTree loại ACCOUNTING 
          // mà có PaymentAccountantID matching
          return manager.findOne(ApprovalTree, {
            where: { ApprovalTreeType: 'ACCOUNTING', ... }
          });
        }
      }
      return null;

    case 'BUDGET':
      // Lấy từ bảng BudgetApprovalTree
      ...

    default:
      return null;
  }
}
```

### 5.5. Câu hỏi thiết kế cần quyết định

#### Câu hỏi 1: Kế toán tiếp nhận — Cây riêng hay cùng cây?

**Phương án A:** Kế toán tiếp nhận = 1 Node trong cùng cây phê duyệt DEPARTMENT (sau trưởng phòng)
```
Cây phê duyệt "Tiêu chuẩn":
  Priority 1: Trưởng phòng (DEPARTMENT)
  Priority 2: CFO (DEPARTMENT)
  Priority 3: Kế toán tiếp nhận (ACCOUNTING)  ← cùng cây
```
→ **Đơn giản** nhưng trộn 2 loại vào 1 cây.

**Phương án B (Đề xuất):** Kế toán tiếp nhận = Cây riêng biệt, bước riêng trong workflow
```
Workflow:
  DRAFT → (Trình duyệt + APPROVAL_TRANSITION[DEPARTMENT]) → CHỜ DUYỆT
  CHỜ DUYỆT → (Duyệt qua + APPROVAL_TRANSITION[ACCOUNTING]) → CHỜ KẾ TOÁN
  CHỜ KẾ TOÁN → (Tiếp nhận) → ĐÃ DUYỆT
```
→ **Tách biệt rõ ràng**, mỗi step dùng đúng loại cây.

#### Câu hỏi 2: APPROVAL_TRANSITION cần tham số gì?

Post-function `APPROVAL_TRANSITION` khi được gắn vào transition, cần biết loại cây. Cấu hình:

```json
// Transition "Trình duyệt" → Post-functions:
{
  "ScriptCode": "APPROVAL_TRANSITION",
  "Params": {
    "ApprovalTreeTypeCode": "DEPARTMENT"    // ← Admin chọn từ dropdown ApprovalTreeType
  }
}
```

```json
// Transition "Duyệt thông qua" → Post-functions:
{
  "ScriptCode": "APPROVAL_TRANSITION",
  "Params": {
    "ApprovalTreeTypeCode": "ACCOUNTING"   // ← Kế toán tiếp nhận
  }
}
```

#### Câu hỏi 3: Kết quả ApprovalResult — Cần tách biệt theo loại không?

Nếu 1 workflow có 2 bước approval (DEPARTMENT + ACCOUNTING):
- Bước 1 ghi `ApprovalResult = "APPROVED"` → auto transition sang bước 2
- Bước 2 lại cần `ApprovalResult = null` (reset) → chạy cây kế toán

→ **Giải pháp:** Reset `ApprovalResult = null` mỗi khi `APPROVAL_TRANSITION` khởi động. Như vậy mỗi bước approval có kết quả riêng biệt, không cần thêm field.

### 5.6. Thiết kế cuối cùng — Tổng hợp

#### Thêm bảng `ApprovalTreeType`:

```
ApprovalTreeType
├── id (UUID)
├── TypeCode (VARCHAR) UNIQUE
├── TypeName (NVARCHAR)  
├── Description (NVARCHAR)
├── Active (BOOLEAN)
└── SortOrder (INT)
```

#### Thêm field `ApprovalTreeTypeID` vào `ApprovalTree`:

```
ApprovalTree (sửa)
├── ... (giữ nguyên)
├── ApprovalTreeTypeID (UUID, FK → ApprovalTreeType)  ← MỚI
```

#### APPROVAL_TRANSITION runtime flow:

```
APPROVAL_TRANSITION(txn, manager, params):
  1. treeTypeCode = params.ApprovalTreeTypeCode   // Lấy từ cấu hình post-function
  2. tree = resolveTree(txn, treeTypeCode, manager) // Resolver tìm cây phù hợp
  3. Nếu tree == null → log warning, bỏ qua
  4. txn.ApprovalTreeID = tree.id                   // Gán cây hiện tại cho Transaction
  5. txn.ApprovalResult = null                      // Reset kết quả
  6. txn.CurrentPriority = 0                        // Reset priority
  7. approvalRouter.findNextApprover(txn, manager)  // Chạy approval
  8. Nếu CurrentApproverID != '' → DỪNG (async)
  9. Nếu CurrentApproverID == '' → ApprovalResult = "APPROVED" → evaluateAndFollowUp()
```

#### Resolver cho từng loại:

| TypeCode | Resolver | Nguồn cây |
|---|---|---|
| `DEPARTMENT` | Lấy từ Request.ApprovalTreeID (đã copy sang Transaction) | Cây phê duyệt bộ phận |
| `ACCOUNTING` | Lấy từ ApprovalTree liên kết với Request, field PaymentAccountantID → tạo cây đơn giản 1 node (kế toán) | Kế toán trên cây |
| `BUDGET` | Lấy từ bảng BudgetApprovalTree theo BudgetID | Cây phê duyệt ngân sách |

### 5.7. Cập nhật danh sách thay đổi (từ Mục 4)

| # | Phạm vi | Thay đổi | Loại |
|---|---|---|---|
| 1 | **`ApprovalTreeType` (MỚI)** | Tạo bảng master data + CRUD + FE quản lý | Schema + Code + FE |
| 2 | `ApprovalTree.entity.ts` | Thêm field `ApprovalTreeTypeID` FK → ApprovalTreeType | Schema |
| 3 | `Transaction.entity.ts` | Thêm field `ApprovalResult: varchar(20), nullable` | Schema |
| 4 | `WorkflowScriptRegistry` (seed) | 3 records: `APPROVAL_TRANSITION`, `CONDITION_APPROVAL_APPROVE`, `CONDITION_APPROVAL_REJECT` | Data |
| 5 | `ApprovalTreeType` (seed) | Records: `DEPARTMENT`, `ACCOUNTING`, `BUDGET` | Data |
| 6 | **`approval-tree-resolver.service.ts` (MỚI)** | Resolver tìm cây theo TypeCode | Code |
| 7 | `workflow-engine.service.ts` | Xử lý `APPROVAL_TRANSITION` với params + re-trigger | Code |
| 8 | `workflow-engine.service.ts` | Xóa hardcode `ACCOUNTING_DISPATCH` | Code |
| 9 | `condition-evaluator.service.ts` | Built-in conditions cho APPROVAL | Code |
| 10 | Workflow Designer FE | Post-function APPROVAL_TRANSITION có dropdown chọn ApprovalTreeType | FE |

### 5.8. Quyết định thiết kế cuối cùng (Từ người dùng)

**Về Kế toán tiếp nhận (Payment Accountant):**
- Vẫn nằm chung trong cây phê duyệt mặc định (Cây phê duyệt tờ trình - DEPARTMENT). Tức là Kế toán thanh toán chỉ là 1 bước (Priority cuối) trong cây phê duyệt tiêu chuẩn.

**Về Cây phê duyệt chi phí kế toán (Accounting Cost Approval):**
- Đây là **cây phê duyệt tách biệt hoàn toàn** (Phương án B).
- Khi kế toán thanh toán hạch toán loại chi phí (chọn Cost Type), hệ thống sẽ map ra "Cây phê duyệt chi phí của phòng kế toán".
- Workflow sẽ có 1 bước riêng, ví dụ: Status `CHỜ DUYỆT CHI PHÍ`.
- Tại bước này, transition có gắn post-function `APPROVAL_TRANSITION` với tham số `ApprovalTreeTypeCode = "ACCOUNTING_COST"`.
- **Resolver** sẽ đọc loại chi phí đã được kế toán gán trên Transaction để tìm ra cây phê duyệt tương ứng.

---

## Mục 6: [TALK] Phân tích chuyên sâu áp dụng [PONYTAIL RULE]

> Áp dụng tư duy Lười biếng & Thực dụng (YAGNI, Tối thiểu, Không over-engineering) để trả lời 2 câu hỏi của người dùng.

### 6.1. Trả lời Câu hỏi 1: Reset `ApprovalResult` mỗi bước có đủ linh hoạt không?

**Nhận định PONYTAIL: Cực kỳ linh hoạt và là cách đúng đắn nhất (YAGNI).**

- **Lý do:** Field `ApprovalResult` trên bảng `Transaction` chỉ đóng vai trò là **"Biến trạng thái tạm thời" (Transient State)** phục vụ duy nhất cho Condition của Post-function tại *bước hiện tại*.
- Khi đi qua bước đó (ví dụ từ B → C), kết quả duyệt đã hoàn thành sứ mệnh lịch sử của nó. Khi đến bước C (cây kế toán), ta tái sử dụng chính field đó bằng cách reset về `null`.
- **Lịch sử nằm ở đâu?** Hệ thống đã có sẵn bảng `WorkflowHistory` và snapshot trong `ApprovalDetail`. Việc thêm các field cứng như `DepartmentApprovalResult`, `AccountingApprovalResult` vào bảng `Transaction` là vi phạm nguyên tắc YAGNI (làm phình to DB không cần thiết).
- **Kết luận:** Giữ nguyên thiết kế dùng 1 trường `ApprovalResult` và reset mỗi lần `APPROVAL_TRANSITION` khởi động.

### 6.2. Trả lời Câu hỏi 2: Dựa vào đâu để xác định Field nào áp dụng cho `ApprovalTreeType`?

Nếu làm theo hướng "Động hóa hoàn toàn" (Dynamic mapping): Tạo bảng master data `ApprovalTreeType`, thêm cột `SourceFieldMapping`, rồi dùng reflection trong code để đọc động giá trị từ DB... → **Đây là OVER-ENGINEERING nghiêm trọng, vi phạm Ponytail Rule!**

Admin không bao giờ có thể tự nghĩ ra một loại "ApprovalTreeType" mới mà không cần Developer viết code xử lý form nhập liệu cho loại đó. Do đó, việc tách `ApprovalTreeType` thành một table riêng là dư thừa.

**Giải pháp Thực dụng (PONYTAIL):**

**1. `ApprovalTreeType` chỉ là Enum / Varchar tĩnh trong Code + DB:**
Trên bảng `ApprovalTree`, trường `ApprovalTreeType` chỉ cần là `varchar(50)` (lưu giá trị `"DEPARTMENT"`, `"ACCOUNTING_COST"`). Không tạo bảng `ApprovalTreeType` mới! (Giảm thiểu CRUD, API, giao diện quản lý vô bổ).

**2. Resolver xử lý mapping bằng Hardcode logic (Switch-Case) siêu tường minh:**
Dựa vào đâu để xác định? Dựa thẳng vào Code Resolver, vì mỗi loại cây gắn liền với 1 luồng nghiệp vụ cụ thể.

```typescript
// workflow-engine.service.ts
switch (treeTypeCode) {
  case 'DEPARTMENT':
    // Lấy cây từ tờ trình ban đầu
    return txn.ApprovalTreeID; 

  case 'ACCOUNTING_COST':
    // Lấy cây từ trường chi phí mà Kế toán vừa hạch toán
    // Giải pháp Ponytail: Thêm 1 trường CostApprovalTreeID vào Transaction
    return txn.CostApprovalTreeID; 
}
```

**Tại sao cách này đúng triết lý PONYTAIL?**
- **Code tối thiểu:** Thay vì tốn 3 ngày làm chức năng CRUD cho bảng `ApprovalTreeType`, ta dùng Enum.
- **Dễ hiểu, dễ bảo trì:** Developer sau này nhìn vào `switch-case` hiểu ngay lập tức Cây bộ phận lấy từ đâu, Cây kế toán lấy từ đâu. Không phải đi dò cấu hình trong Database.
- **Xác định rõ ràng:** Khi kế toán hạch toán loại chi phí, BE sẽ lưu ID của cây duyệt chi phí đó vào thẳng trường `CostApprovalTreeID` trên bảng `Transaction`. Resolver chỉ việc lôi ra dùng. Rất tường minh.

### 6.3. Cập nhật lại kiến trúc sau khi áp dụng Ponytail

Thay vì làm phức tạp như Mục 5, đây là danh sách thay đổi "Lười mà Hiệu quả":

1. **Transaction Table:**
   - Thêm `ApprovalResult` (varchar, nullable)
   - Thêm `CostApprovalTreeID` (uuid, nullable) — Lấy từ cấu hình chi phí của kế toán.
2. **ApprovalTree Table:**
   - Thêm `ApprovalTreeType` (varchar 50) — Các giá trị tĩnh: `DEPARTMENT`, `ACCOUNTING_COST`. Không tạo bảng phụ.
3. **Engine Logic:**
   - Resolver dùng `switch(treeTypeCode)` để trỏ đúng vào `ApprovalTreeID` hoặc `CostApprovalTreeID`.

### 7. Yêu cầu hiển thị Quản lý User trên UI
- **Yêu cầu:** Đưa tính năng / bảng quản lý "User" (Tài khoản người dùng) lên menu "System Config / Setting" (trên giao diện Frontend).
- **Mục đích:** Hỗ trợ Admin/Tester dễ dàng gán hoặc ánh xạ (map) User vào thông tin nhân viên (Employee) trực tiếp trên giao diện thay vì phải sửa thủ công trong Database. Điều này sẽ phục vụ tốt cho mục đích test luồng phê duyệt bằng các tài khoản thực tế.

## 6. Lưu trữ Data Test User Mapping

- Yêu cầu: Sao lưu việc gán EmployeeID cho User `admin` vào trong các file seed script.
- Giải pháp: Đã cập nhật `seed.ts`, `raw-seed.ts` và `system-seed.service.ts` để mỗi khi reset lại DB, tài khoản admin tự động được ánh xạ với EmployeeID của Trưởng phòng IT (mã nhân viên: EMP_IT_MGR).

## 7. Lưu trữ thay đổi Workflow & BudgetApprovalTree từ UI

- Yêu cầu: Sao lưu các thay đổi do user thực hiện trên giao diện Designer (Thêm status Từ chối, thêm postFunction/condition cho các transition, gán Budget với ApprovalTree).
- Giải pháp: Đã cập nhật `test-data.service.ts` để bao gồm các thay đổi này vào kịch bản seed.

## 8. Sửa lỗi không hiển thị nút Duyệt cho Trưởng phòng

- Vấn đề: Trưởng phòng đăng nhập nhưng không thấy nút Duyệt/Từ chối trên Chi tiết Tờ trình.
- Nguyên nhân: Các API xử lý Workflow (`TransactionWorkflowController`, `TransactionController`) thiếu cấu hình `JwtAuthGuard`, dẫn đến hệ thống không nhận diện được người dùng đang đăng nhập là ai (fallback về System User), do đó không hiển thị các nút chức năng tương ứng với quyền của Trưởng phòng.
- Giải pháp: Đã bổ sung `@UseGuards(JwtAuthGuard)` và `@ApiBearerAuth()` vào các Controller này.
