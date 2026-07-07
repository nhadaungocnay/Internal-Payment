# MASTER SYSTEM PLAN - HỆ THỐNG THANH TOÁN NỘI BỘ
*Tổng hợp bởi: BA & Systems Architect*
*Nguồn dữ liệu: `Docs/DatabaseModel` + `Docs/Requirements/NewSys` + Kiến thức ERP bên ngoài (SAP, Odoo)*
*Ngày tạo: 2026-06-19*

---

## PHẦN I: TỔNG QUAN KIẾN TRÚC HỆ THỐNG

### 1. Triết lý thiết kế cốt lõi
Hệ thống được xây dựng theo 3 trụ cột bất biến:
1. **Thin Node + Rich Document:** Bảng `Transaction` trung tâm chỉ là Node trừu tượng (không chứa Amount). Mọi chi tiết nghiệp vụ nằm ở bảng chứng từ gốc (Request, Payment...).
2. **OLTP/OLAP Separation:** Tách bạch Vận hành (Transaction + BudgetTransaction) và Báo cáo (ExpenseTransaction).
3. **Workflow-Driven:** Mọi hành vi tác động đến tiền (Hold, Commit, Release) đều được kích hoạt bởi Post-Function trên Transition, không hard-code trong business logic.

### 2. Bản đồ Schema tổng thể

```mermaid
graph LR
    subgraph "Master Data"
        ORG[Schema: Org]
        EXPENSE[Schema: Expense]
        PRODUCT[Schema: Product]
    end
    subgraph "Operational"
        REQ[Schema: Request]
        PUR[Schema: Purchase]
        ADV[Schema: Advance]
        PAY[Schema: Payment]
    end
    subgraph "Financial Core"
        BUDGET[Schema: Budget]
        TXN[Schema: Transaction]
    end
    subgraph "Engine"
        WF[Schema: Workflow]
    end
    REQ --> TXN
    PUR --> TXN
    ADV --> TXN
    PAY --> TXN
    BUDGET --> TXN
    WF --> TXN
    REQ --> BUDGET
    PAY --> BUDGET
    ADV --> BUDGET
```

### 3. Thống kê bảng dữ liệu

| Schema | Số bảng | Vai trò |
|---|---|---|
| Org | 7 | Nhân sự, Phòng ban, Cây phê duyệt, Ủy quyền |
| Expense | 3 | Cây chi phí 3 cấp (Category → SubCategory → Expense) |
| Product | 5 | Cây sản phẩm 3 cấp + Đơn vị tính |
| Budget | 6 | Quỹ, Kỳ, Sổ phụ ngân sách, Điều chuyển, Điều chỉnh |
| Request | 4 | Tờ trình mua sắm + Mẫu + Chi tiết mua hàng |
| Purchase | 2 | Đơn hàng mua |
| Payment | 2 | Thanh toán + Chi tiết thanh toán |
| Transaction | 4 | Sổ nhật ký chung + Đồ thị dòng tiền |
| Advance | 2 | Tạm ứng + Hoàn ứng |
| Workflow | 5 | Trạng thái, Quy trình, Transition, Script, Lịch sử |
| PaymentConfig | 2 | Cấu hình Dispatcher (Chia bài Kế toán) |
| **Tổng** | **~42 bảng** | |

---

## PHẦN II: PHÂN TÍCH CÁC CỤM CHỨC NĂNG

### Cụm 1: Master Data (Nền móng)
**Bảng liên quan:** Department, Employee, ApprovalPosition, ApprovalTree, ApprovalDetail, Approval, ApprovalDelegation, ExpenseCategory, ExpenseSubCategory, Expense, ProductCategory, ProductSubCategory, Product, Unit, ProductUnit.

**Điểm mạnh:**
- Cây chi phí 3 cấp (Category → Sub → Expense) cho phép hạch toán cực kỳ chi tiết.
- `Product.DefaultExpenseID` tự động map sản phẩm vào mã chi phí → Giảm 80% lỗi nhập liệu.
- `ApprovalDelegation` hỗ trợ ủy quyền khi sếp đi vắng (OOO pattern).

**Cảnh báo tối ưu:**
- Bảng `ApprovalDetail` cần đánh Composite Index `(ApprovalID, Priority, Limit)` vì query tìm người duyệt tiếp theo chạy `WHERE @priority < priority AND Amount > Limit ORDER BY Priority ASC`.

---

### Cụm 2: Transaction (Trái tim hệ thống)
**Bảng liên quan:** TransactionTypeCategory, TransactionType, Transaction, TransactionLink.

**Đánh giá chi tiết:**
- `TransactionType` đóng vai trò "Bộ não điều phối": Tự sinh SEQ (`CurrentSEQ` + `IncrementSEQ`) + Gắn cứng Workflow (`WorkflowID`) → Khi tạo chứng từ thuộc loại nào, hệ thống tự biết đánh số và chạy quy trình gì.
- `Transaction` (Node) cực kỳ gọn nhẹ (4 cột nghiệp vụ). Tuyệt đối KHÔNG chứa Amount.
- `TransactionLink` (Edge) denormalize cả 2 đầu (Source/Destination) → Query 1 lần ra kết quả, không cần JOIN.
- **So với Odoo:** Vượt trội ở khả năng Gom/Tách N:N.
- **So với SAP:** Ngược triết lý (Thin Node vs Fat Table), phù hợp quy mô trung bình.

**Rủi ro kỹ thuật đã xử lý:**
1. Race Condition trên SEQ → Giải bằng `pessimistic_write` lock dòng TransactionType.
2. Orphan Nodes → Giải bằng Atomic DB Transaction (Bọc tất cả trong 1 transaction).
3. Query chậm → Giải bằng 3 Composite Index chuyên biệt trên TransactionLink.

---

### Cụm 3: Budget (Huyết mạch tài chính)
**Bảng liên quan:** Period, Budget, BudgetPeriod, BudgetTransaction, BudgetTransfer, BudgetChange, BudgetApprovalTree, BudgetOwner (New), BudgetPeriodDetail (New).

**Kiến trúc đã chốt (Architecture Decision Records):**
1. **Mô hình Sub-Ledger:** `BudgetTransaction` (Sổ phụ ngân sách - HOLD/COMMIT/CANCEL) + `ExpenseTransaction` (Sổ cái chi phí - OLAP). Tuyệt đối không gộp vào bảng Transaction trung tâm.
2. **OverBudgetPolicy:** 3 chế độ (`HARD_BLOCK`, `REQUIRE_MANAGER_APPROVAL`, `ALLOW_ALL`) cấu hình trên từng Budget, kế thừa xuống BudgetPeriod.
3. **Append-Only Ledger:** Điều chỉnh Kế hoạch/Ngân sách KHÔNG ghi đè cột gốc (AllocatedAmount/ExpendedAmount). Chỉ insert record vào BudgetTransaction với TransactionTypeID tương ứng. BI map loại giao dịch sang cột báo cáo.
4. **Concurrency:** Pessimistic write lock trên BudgetPeriod khi kiểm tra số dư.

---

### Cụm 4: Workflow Engine (Bộ máy điều khiển)
**Bảng liên quan:** Status, Workflow, WorkflowStatus, WorkflowStatusTransition, WorkflowHistory, WorkflowPropertyDictionary, WorkflowScriptRegistry.

**Thiết kế chuẩn Jira:**
- `WorkflowStatusTransition.PropertiesJSON` chứa Conditions, Validators, Post-Functions dưới dạng JSON.
- `WorkflowScriptRegistry` lưu code JS/TS để chạy động trong Sandbox (isolated-vm).
- Mọi nghiệp vụ Budget (Hold, Commit, Release) đều là Post-Function gắn vào Transition.

---

### Cụm 5: Operational (Request → Purchase → Payment → Advance)
**Pattern chung:** Tất cả đều mang 3 cụm trường bắt buộc:
- `TransactionID` + `TransactionSEQ` (Trỏ về Node đồ thị)
- `TransactionTypeID/Code/Name` (Loại giao dịch)
- `StatusID/Code/Name` + `WorkflowID/Code/Name` (Trạng thái duyệt)

**Đặc thù:**
- **Payment:** `AdvanceClearingTransaction` (bit) phân biệt Thanh toán thường vs Hoàn ứng. `EmployeeAmount` vs `AccountantAmount` trong PaymentDetail cho phép KT điều chỉnh số tiền.
- **Advance:** `AdvancePayment` (bảng chi tiết đối trừ) ghi nhận `CurrentRemainingAmount` → `NewRemainingAmount` cho Partial Clearing.

---

## PHẦN III: KẾ HOẠCH TRIỂN KHAI TỐI ƯU

### Phase 0: Nền tảng kỹ thuật (Tuần 1-2)
| Task | Mô tả | Ưu tiên |
|---|---|---|
| DB Migration | Tạo toàn bộ Entity TypeORM từ `databaseschema.md` (42 bảng) | P0 |
| Index Strategy | Đánh 3 Composite Index cho TransactionLink + 1 cho ApprovalDetail | P0 |
| Workflow Engine | Dựng Sandbox (isolated-vm) + ScriptRegistry loader | P0 |
| Transaction Service | Dựng service sinh SEQ + tạo Node + tạo Link (Atomic) | P0 |
| Seed Data | Đổ dữ liệu mẫu TransactionTypeCategory, TransactionType, Status, Workflow | P0 |

### Phase 1: Master Data (Tuần 3-4)
| Task | Mô tả | Ưu tiên |
|---|---|---|
| Org Module | CRUD Department, Employee, ApprovalPosition | P1 |
| Expense Module | CRUD ExpenseCategory → SubCategory → Expense (Tree 3 cấp) | P1 |
| Product Module | CRUD ProductCategory → SubCategory → Product → Unit → ProductUnit | P1 |
| Approval Module | CRUD ApprovalTree → ApprovalDetail + Delegation | P1 |

### Phase 2: Budget (Tuần 5-7)
| Task | Mô tả | Ưu tiên |
|---|---|---|
| Budget CRUD | Period, Budget, BudgetPeriod, BudgetOwner, BudgetPeriodDetail | P1 |
| Budget Service | HoldFund / CommitFund / ReleaseFund (Pessimistic Lock) | P0 |
| OverBudgetPolicy | 3 chế độ kiểm soát (HARD_BLOCK, REQUIRE_APPROVAL, ALLOW_ALL) | P1 |
| BudgetTransfer | Workflow + PostFunction chuyển tiền giữa 2 quỹ | P2 |
| BudgetChange | 2 nhánh: Điều chỉnh kế hoạch vs Điều chỉnh ngân sách | P2 |
| ExpenseTransaction | Sổ cái chi phí (OLAP) + Denormalization Service | P2 |

### Phase 3: Workflow & Approval (Tuần 8-10)
| Task | Mô tả | Ưu tiên |
|---|---|---|
| Workflow CRUD | Status, Workflow, WorkflowStatus, WorkflowStatusTransition | P0 |
| Transition Engine | Xử lý Conditions → Validators → Post-Functions theo PropertiesJSON | P0 |
| Approval Engine | Tìm người duyệt tiếp theo (Priority + Limit + EndDate) | P0 |
| WorkflowHistory | Ghi log mỗi lần chuyển trạng thái | P1 |

### Phase 4: Request & Purchase (Tuần 11-13)
| Task | Mô tả | Ưu tiên |
|---|---|---|
| Request CRUD | Tạo Request + RequestDetail + Gắn Transaction Node | P0 |
| Request Template | Tạo nhanh từ mẫu (RequestTemplate → RequestTemplateDetail) | P2 |
| Submit Flow | Submit → HoldBudget → Tìm Approver → Gửi thông báo | P0 |
| Purchase | CRUD Purchase + RequestDetailPurchase (Liên kết mua hàng) | P2 |

### Phase 5: Advance & Payment (Tuần 14-17)
| Task | Mô tả | Ưu tiên |
|---|---|---|
| Advance CRUD | Tạo Advance + Gắn TransactionLink (Source: Request) | P0 |
| Payment CRUD | Tạo Payment + PaymentDetail + TransactionLink | P0 |
| Advance Clearing | AdvancePayment - Đối trừ Tạm ứng với Thanh toán (Partial Clearing) | P1 |
| ExpenseTransaction Writer | Ghi sổ cái chi phí khi Payment được duyệt + Denormalize Expense 3 cấp | P1 |
| PaymentConfig | AccountingApprovalCategory + AccountingCategoryApprover (Dispatcher) | P2 |

### Phase 6: Báo cáo & Dashboard (Tuần 18-20)
| Task | Mô tả | Ưu tiên |
|---|---|---|
| Budget vs Actuals | Báo cáo đối chiếu Kế hoạch vs Thực chi (Query ExpenseTransaction GROUP BY TransactionType) | P1 |
| P&L Report | Báo cáo Lãi/Lỗ theo ExpenseCategory (GROUP BY trên ExpenseTransaction) | P1 |
| Transaction Graph | Truy vết dòng tiền: Request → Advance → Payment (Query TransactionLink Recursive) | P2 |
| Budget Variance | Phân tích Chênh lệch ngân sách (AllocatedAmount + Σ Điều chỉnh kế hoạch - Σ Thực chi) | P2 |

---

## PHẦN IV: DANH SÁCH TỐI ƯU HÓA KỸ THUẬT

### Database Performance
1. **Table Partitioning** cho `BudgetTransaction` và `ExpenseTransaction` theo Tháng/Năm (Khi dữ liệu > 1 triệu dòng).
2. **Covering Index** cho TransactionLink (3 bộ Index như đã thiết kế).
3. **Composite Index** cho ApprovalDetail `(ApprovalID, Priority, Limit)`.
4. **Database Sequence** thay thế Application-level SEQ nếu lượng tạo chứng từ > 100/giây.

### Backend Architecture
1. **Pessimistic Locking** trên BudgetPeriod (SELECT FOR UPDATE) khi kiểm tra số dư.
2. **Atomic Transaction** bọc toàn bộ luồng: Tạo Node → Tạo Document → Tạo Link → Hold Budget → Init Workflow.
3. **Message Queue** (Tùy chọn): Ghi ExpenseTransaction bất đồng bộ qua Event để giảm tải API chính.
4. **Sandbox Isolation** (isolated-vm) cho WorkflowScriptRegistry để ngăn Code độc.

### Data Integrity
1. **Denormalization Sync:** Khi Master Data thay đổi (VD: Đổi tên Department), cần cơ chế cập nhật các bản ghi chứng từ đã denormalize (hoặc chấp nhận SCD - Slowly Changing Dimension).
2. **Soft Delete:** Không bao giờ xóa cứng (DELETE) bản ghi Transaction, BudgetTransaction, ExpenseTransaction. Chỉ đánh dấu Status = REVERSED/CANCELLED.
3. **Audit Trail:** WorkflowHistory + BudgetTransaction + ExpenseTransaction tạo thành 3 lớp bảo vệ kiểm toán chồng chéo.
