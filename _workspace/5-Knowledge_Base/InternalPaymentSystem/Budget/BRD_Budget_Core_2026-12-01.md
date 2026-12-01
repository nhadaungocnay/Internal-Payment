# BRD — Nghiệp vụ Xoay quanh Ngân sách (Budget-Centric Core)

> **Phạm vi:** `budget-5-bucket` (Lấy **Budget** làm trục trung tâm)  
> **Ngày cập nhật:** 2026-12-01  
> **Phiên bản hệ thống:** `v1.65.1`  
> **Ngôn ngữ:** Tiếng Việt BA

---

## 1. Tổng quan & Mục tiêu

| Mục | Nội dung |
|-----|----------|
| **Trục trung tâm** | **Budget (Ngân sách)** — Mọi chứng từ chi tiêu (`Request`, `Advance`, `AdvanceRefund`, `Payment`, `Payroll`) và biến động quỹ (`BudgetChange`, `BudgetTransfer`) đều xoay quanh `BudgetPeriod`. |
| **Stakeholder** | Budget Owner (Chủ quỹ), CFO, Accountant (Kế toán), Department Manager, Requester. |
| **Mục tiêu nghiệp vụ** | Kiểm soát chi tiêu theo thời gian thực bằng mô hình **5-Bucket**, đảm bảo không vượt hạn mức trái phép, tách bạch tiền giữ chỗ (`Reserved`), công nợ (`Payable`), tạm ứng (`Advanced`), và thực chi (`Committed`). |

---

## 2. Thuật ngữ & Cấu trúc Dữ liệu Ngân sách

| Thuật ngữ | Định nghĩa nghiệp vụ | Entity |
|-----------|----------------------|--------|
| **Budget** | Quỹ ngân sách tổng (theo hạng mục chi phí / dự án / mục đích) | `Budget.entity.ts` |
| **Period** | Kỳ ngân sách (Tháng / Quý / Năm) | `Period.entity.ts` |
| **BudgetPeriod** | **Ma trận Quỹ × Kỳ** — đơn vị trực tiếp chứa 6 cột số dư (`Allocated`, `Adjustment`, `Reserved`, `Payable`, `Advanced`, `Committed`) | `BudgetPeriod.entity.ts` |
| **BudgetTransaction** | Sổ phụ OLTP ghi nhận mọi bút toán tăng/giảm từng rổ tiền | `BudgetTransaction.entity.ts` |
| **ExpenseTransaction** | Sổ chi tiết gắn giao dịch ngân sách với khoản mục chi phí (`Expense`) | `ExpenseTransaction.entity.ts` |
| **BudgetOwner** | Người chịu trách nhiệm quản lý và duyệt vượt hạn mức cho quỹ | `BudgetOwner.entity.ts` |
| **BudgetDepartment** | Phân quyền phòng ban nào được phép sử dụng quỹ nào | `BudgetDepartment.entity.ts` |
| **BudgetApprovalTree** | Cây phê duyệt riêng áp dụng khi chứng từ vượt ngân sách | `BudgetApprovalTree.entity.ts` |
| **BudgetChange** | Phiếu điều chỉnh tăng/giảm hạn mức (`AdjustmentAmount`) của `BudgetPeriod` | `BudgetChange.entity.ts` |
| **BudgetTransfer** | Phiếu điều chuyển hạn mức từ `BudgetPeriod` nguồn sang `BudgetPeriod` đích | `BudgetTransfer.entity.ts` |

**Confusion Guards:**
- `Budget vs BudgetPeriod`: `Budget` là tên quỹ; `BudgetPeriod` là **túi tiền thực tế của Quỹ đó trong 1 Kỳ cụ thể** (mọi chứng từ đều trỏ `BudgetPeriodID`).
- `Reserved vs Payable`: `Reserved` là xí chỗ cho `Request` (chưa chi tiền); `Payable` là công nợ chuẩn bị chi tiền mặt (`Payment`, `Advance`, `Payroll`).

---

## 3. Sơ đồ Nghiệp vụ xoay quanh Budget

### 3.1 Vòng đời Ngân sách (Flowchart)

```mermaid
flowchart TD
    A[Tạo Budget & Kỳ Period] --> B[Phân bổ hạn mức AllocatedAmount vào BudgetPeriod]
    B --> C[Gán BudgetDepartment & BudgetOwner]
    C --> D{Phát sinh nghiệp vụ}
    D -->|Request / Advance / Payment / Payroll| E[Kiểm tra Available & Chính sách vượt quỹ]
    D -->|BudgetChange| F[Điều chỉnh +/- AdjustmentAmount]
    D -->|BudgetTransfer| G[Chuyển Available giữa 2 BudgetPeriod]
    E -->|Đủ quỹ hoặc được duyệt vượt| H[Ghi nhận dịch chuyển 5-Bucket + BudgetTransaction]
    E -->|Không đủ & bị chặn| I[Từ chối Submit]
```

### 3.2 Dịch chuyển giữa 5 Rổ tiền (State Diagram)

```mermaid
stateDiagram-v2
    [*] --> Available: Khởi tạo Allocated + Adjustment
    Available --> Reserved: Request Submit (HOLD)
    Reserved --> Payable: Payment từ Request (Type 1)
    Available --> Payable: Direct Payment / Advance / Payroll Submit
    Payable --> Advanced: Kế toán chi tiền Tạm ứng
    Advanced --> Available: Hoàn ứng (CLEARING đảo kép)
    Payable --> Committed: Duyệt Payment / Payroll (COMMIT)
    Available --> Committed: Duyệt Hoàn ứng (COMMIT)
    Reserved --> Available: Reject / Cancel Request (RELEASE)
    Payable --> Available: Reject / Cancel Payment/Advance (RELEASE)
```

### 3.3 Sequence: Tương tác Chứng từ → Budget 5-Bucket

```mermaid
sequenceDiagram
    participant Doc as Chứng từ (Request / Advance / Payment)
    participant WF as Workflow / Validator
    participant BG as BudgetReconcileService
    participant DB as BudgetPeriod (Row Lock)

    Doc->>WF: Submit chứng từ
    WF->>BG: Kiểm tra Available >= Amount
    BG->>DB: SELECT ... FOR UPDATE (BudgetPeriodID)
    alt Đủ Available
        BG->>DB: Trừ Available, cộng Reserved/Payable + INSERT BudgetTransaction
        BG-->>Doc: Thành công (HOLD)
    else Vượt Available
        WF-->>Doc: Chặn (BLOCK) hoặc Rẽ nhánh duyệt vượt (CFO / BudgetOwner)
    end
```

---

## 4. Quy tắc 5-Bucket & Ma trận Bút toán (BE-Authoritative)

### 4.1 Công thức Khả dụng

```text
Available = (AllocatedAmount + AdjustmentAmount) − (ReservedAmount + PayableAmount + AdvancedAmount + CommittedAmount)
```

### 4.2 Ma trận tác động lên 5 rổ tiền

| Hành động nghiệp vụ | Available | Reserved | Payable | Advanced | Committed |
|---------------------|-----------|----------|---------|----------|-----------|
| **Phân bổ ban đầu** | `+Allocated` | — | — | — | — |
| **BudgetChange (Tăng/Giảm)** | `+/-Adjustment` | — | — | — | — |
| **BudgetTransfer (Chuyển đi / đến)** | `-Nguồn / +Đích` | — | — | — | — |
| **Request Submit** | `-Amount` | `+Amount` | — | — | — |
| **Request Reject / Cancel** | `+Amount` | `-Amount` | — | — | — |
| **Payment Type 1 (từ Request) Submit** | — | `-Amount` | `+Amount` | — | — |
| **Payment Direct / Payroll Submit** | `-Amount` | — | `+Amount` | — | — |
| **Payment / Payroll Approve (Commit)** | — | — | `-Amount` | — | `+Amount` |
| **Advance Submit** | `-Amount` | — | `+Amount` | — | — |
| **Kế toán chi tiền Advance** | — | — | `-Amount` | `+Amount` | — |
| **Hoàn ứng (Advance Clearing)** | `+Cleared` | — | — | `-Cleared` | — |
| **Duyệt Payment Hoàn ứng (Commit)** | `-Total` | — | — | — | `+Total` |
| **AdvanceRefund (Trả lại tiền mặt)** | `+Refund` | — | — | `-Refund` | — |

---

## 5. Chính sách Vượt Ngân sách & Phân quyền Quỹ

- **Phân quyền sử dụng quỹ (`BudgetDepartment`):** Nhân viên chỉ được chọn `BudgetPeriod` thuộc phòng ban được cấp phép.
- **Chính sách vượt ngân sách:**
  - `BLOCK`: Chặn cứng ngay tại bước Submit nếu `Amount > Available`.
  - `REQUIRE_MANAGER_APPROVAL`: Cho phép Submit nhưng Workflow tự rẽ nhánh sang **luồng duyệt vượt ngân sách** (`BudgetOwner` / `BudgetApprovalTree` / `CFO`).
  - `WARN_ONLY`: Cảnh báo trên giao diện, vẫn cho đi tiếp luồng duyệt chuẩn.

---

## 6. Nghiệp vụ Biến động Ngân sách (`BudgetChange` & `BudgetTransfer`)

1. **Điều chỉnh ngân sách (`BudgetChange`):**
   - Dùng khi cần bổ sung thêm tiền hoặc cắt giảm ngân sách giữa kỳ.
   - Khi được duyệt, hệ thống cập nhật `AdjustmentAmount` trên `BudgetPeriod` và ghi `BudgetTransaction`.
2. **Điều chuyển ngân sách (`BudgetTransfer`):**
   - Chuyển phần `Available` còn dư từ `BudgetPeriod` nguồn sang `BudgetPeriod` đích.
   - Bắt buộc khóa dòng cả 2 `BudgetPeriod` theo thứ tự ID để tránh deadlock và kiểm tra `Available(Nguồn) >= Số tiền chuyển`.

---

## 7. Cơ chế Toàn vẹn Dữ liệu & Kiểm toán

- **Pessimistic Row Locking:** Mọi thao tác giữ/chốt/hoàn tiền đều khóa dòng `BudgetPeriod` (`SELECT ... FOR UPDATE`) trong cùng DB transaction, chống triệt để lỗi chi vượt hạn mức khi nhiều người bấm Submit cùng lúc.
- **Sổ phụ đối soát (`BudgetTransaction`):** Mọi thay đổi số dư đều sinh bản ghi `BudgetTransaction` gắn `TransactionNodeID` để kế toán và kiểm toán truy vết 100%.

---

## 8. Tiêu chí Nghiệm thu (Acceptance Criteria)

- [x] Không có bất kỳ thao tác chi tiêu nào làm `Available < 0` ngoài chính sách cho phép.
- [x] Mọi chứng từ bị Reject/Cancel đều hoàn trả đúng phần tiền đã giữ về `Available`.
- [x] Hoàn ứng thực hiện đúng thứ tự **CLEARING (`Advanced → Available`) trước COMMIT (`Available → Committed`)**.
- [x] `BudgetPeriod` luôn khớp 100% với tổng hợp sổ phụ `BudgetTransaction`.
