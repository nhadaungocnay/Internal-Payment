# Payment: Tài liệu Kiến trúc Kỹ thuật (Technical Architecture Specification)

## 1. Kiến trúc Tổng thể & Phân tầng (Layered Architecture)
```mermaid
graph TD
    subgraph Frontend["Frontend Layer (Next.js)"]
        UI[Payment Views: Create Form, Detail View, Advance Clearing Modal]
        Store[Zustand Payment Store / React Query]
        UI --> Store
    end

    subgraph Backend["Backend Layer (NestJS)"]
        Controller[PaymentController]
        
        subgraph Services["Core Engine Services"]
            PaymentService[PaymentService - 26KB Business Engine]
            WorkflowBridge[WorkflowIntegrationService]
            BudgetBridge[BudgetIntegrationService]
        end
        
        Controller --> PaymentService
        PaymentService --> WorkflowBridge & BudgetBridge
        PaymentService --> Repo[Payment Repositories]
    end

    subgraph Database["Database Layer (PostgreSQL)"]
        DB[(Payment, PaymentDetail, PaymentProfile, PaymentRequest)]
    end

    Store -->|REST API| Controller
    Repo --> DB
```

---

## 2. Tương tác Chéo giữa các Module (Cross-Module Integration)

```mermaid
flowchart TD
    subgraph Upstream["Các Phân Hệ Cung Cấp Dữ Liệu Đầu Vào"]
        Req[Module Request: Yêu cầu mua sắm đã duyệt]
        Adv[Module Advance: Phiếu tạm ứng cần cấn trừ]
        Exp[Module MasterData: Danh mục mã chi phí Expense]
    end

    subgraph PaymentEngine["Module Payment (Core Execution)"]
        P_Create["Tạo Phiếu Thanh Toán & Khởi tạo Profile"]
        P_Detail["Chi tiết các dòng chi phí (PaymentDetail)"]
        P_Process["Xử lý Cấn trừ Tạm ứng & Phân bổ Nguồn vốn"]
    end

    subgraph Downstream["Các Phân Hệ Thực Thi Tự Động"]
        WF[Module Workflow: Điều phối luồng duyệt động]
        BDG[Module Budget: Commit trừ tiền thật vào sổ cái]
        TX[Module Transaction: Ghi nhận biến động dòng tiền thực tế]
    end

    Req & Adv & Exp --> PaymentEngine
    P_Create --> P_Detail --> P_Process
    P_Process --> WF
    WF -->|Khi duyệt xong| BDG & TX
```

### 2.1 Bảng Hợp đồng Giao tiếp Công khai (Public Service Contracts)
| Module Phụ thuộc | Phương thức gọi | Mục đích Nghiệp vụ |
| :--- | :--- | :--- |
| **`Request`** | `RequestService.findOne(requestId)` | Lấy thông tin đề xuất mua sắm đã duyệt để kế thừa sang thanh toán |
| **`Advance`** | `AdvanceService.clearAdvance(advanceId, amount)` | Thực hiện cấn trừ số dư tạm ứng khi thanh toán |
| **`Budget`** | `BudgetCommitService.commit()` | Trừ ngân sách thật khi thanh toán hoàn tất (`TotalReservedConsumed` + `TotalAvailableConsumed`) |
| **`Workflow`** | `WorkflowEngine.startProcess(instanceId)` | Kích hoạt luồng phê duyệt đa cấp theo loại thanh toán |
| **`Transaction`**| `TransactionService.recordPayment()` | Ghi nhận bút toán dòng tiền vào sổ cái giao dịch |

---

## 3. Tính Toàn vẹn Dữ liệu & Xử lý Giao dịch (Transaction Integrity)
- **Database Transaction (`QueryRunner`):** Khi tạo thanh toán kèm chi tiết (`PaymentDetail`), liên kết đề xuất (`PaymentRequest`) và cấn trừ tạm ứng (`Advances`), toàn bộ thao tác bắt buộc thực thi trong một Database Transaction duy nhất để tránh tạo dữ liệu mồ côi (Orphan Records).
- **Soft Delete:** Module áp dụng cơ chế xóa mềm (`deleted_at`), kiểm thử an toàn qua `payment.softDelete.spec.ts`.
