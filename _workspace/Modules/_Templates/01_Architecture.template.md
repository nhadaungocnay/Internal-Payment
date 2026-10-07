# [Tên_Module]: Tài liệu Kiến trúc Kỹ thuật (Technical Architecture Specification)

## 1. Kiến trúc Tổng thể & Phân tầng (Layered Architecture)
```mermaid
graph TD
    subgraph Frontend["Frontend Layer (React / Next.js)"]
        UI[UI Components] --> Store[Zustand State Store]
        Store --> APIClient[API Service Client]
    end

    subgraph Backend["Backend Layer (NestJS)"]
        Controller[Module Controller] --> Service[Module Service]
        Service --> Engine[Business Logic Engine]
        Engine --> Repo[TypeORM Repository]
    end

    subgraph Database["Database Layer (PostgreSQL)"]
        DB[(Module Tables)]
    end

    APIClient -->|REST API / JSON| Controller
    Repo --> DB
```

---

## 2. Luồng Xử lý Trình tự (Sequence Diagram)
```mermaid
sequenceDiagram
    autonumber
    actor User as Người dùng
    participant FE as Frontend UI
    participant BE as Backend Service
    participant DB as Database
    participant Other as Module Khác (Budget/Workflow)

    User->>FE: Thực hiện hành động (Tạo đơn / Duyệt)
    FE->>BE: Gửi Request (POST/PATCH payload)
    BE->>Other: Kiểm tra tương tác chéo (Check ngân sách / Khởi tạo luồng)
    Other-->>BE: Phản hồi kết quả (Thành công)
    BE->>DB: Ghi dữ liệu trong Database Transaction
    DB-->>BE: Xác nhận ghi thành công
    BE-->>FE: Trả kết quả JSON chuẩn (Standard Response)
    FE-->>User: Cập nhật giao diện & Toast thông báo
```

---

## 3. Tương tác Chéo giữa các Module (Cross-Module Integration)

> ⚠️ **Nguyên tắc:** Module chỉ được giao tiếp qua Public Service Contract / API Spec của module khác. Tuyệt đối không query trực tiếp vào bảng DB nội bộ của module khác.

### 3.1 Upstream Dependencies (Module này phụ thuộc vào ai)
| Module Phụ thuộc | Phương thức gọi | Mục đích tương tác | Hợp đồng tham chiếu |
| :--- | :--- | :--- | :--- |
| **`_Core_MasterData`** | Internal Service / Middleware | Xác thực User & Check quyền RBAC | `[[_workspace/Modules/_Core_MasterData/README]]` |
| **`Workflow`** | `WorkflowEngine.startProcess()` | Kích hoạt luồng phê duyệt | `[[_workspace/Modules/Workflow/02_API_Spec]]` |
| **`Budget`** | `BudgetService.reserveFund()` | Kiểm tra hạn mức & Giữ tiền quỹ | `[[_workspace/Modules/Budget/02_API_Spec]]` |

### 3.2 Downstream Consumers (Những ai phụ thuộc vào module này)
| Module Gọi tới | Hợp đồng gọi | Mục đích |
| :--- | :--- | :--- |
| **`Payment`** | `[ModuleName]Service.getStatus()` | Kiểm tra trạng thái đơn trước khi thanh toán |

---

## 4. Xử lý Giao dịch & Tính Toàn vẹn Dữ liệu (Transaction & Concurrency)
- **Database Transaction:** Mọi thao tác cập nhật trạng thái kèm trừ quỹ bắt buộc bọc trong `QueryRunner` Transaction.
- **Idempotency:** Các API nhạy cảm (Tạo đơn, Duyệt tiền) bắt buộc hỗ trợ Idempotency Key để chống click đúp.
- **Audit Logging:** Mọi hành động Create/Update/Status Change bắt buộc ghi log vào bảng `audit_logs`.
