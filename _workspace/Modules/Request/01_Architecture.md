# Request: Tài liệu Kiến trúc Kỹ thuật (Technical Architecture Specification)

## 1. Kiến trúc Tổng thể & Phân tầng (Layered Architecture)
```mermaid
graph TD
    subgraph Frontend["Frontend Layer (Next.js)"]
        UI[Request Views: List, Create Form, Template Selector]
        Store[Zustand Request Store / React Query]
        UI --> Store
    end

    subgraph Backend["Backend Layer (NestJS)"]
        Ctrl[RequestController]
        
        subgraph Services["Core Engine Services"]
            ReqService[RequestService - 22KB Engine]
            TemplateService[RequestTemplateService]
            BudgetBridge[BudgetIntegrationService]
            WorkflowBridge[WorkflowIntegrationService]
        end
        
        Ctrl --> ReqService
        ReqService --> TemplateService & BudgetBridge & WorkflowBridge
        ReqService --> Repo[TypeORM Request Repositories]
    end

    subgraph Database["Database Layer (PostgreSQL)"]
        DB[(Request, RequestDetail, RequestTemplate, RequestTemplateDetail)]
    end

    Store -->|REST API| Ctrl
    Repo --> DB
```

---

## 2. Tương tác Chéo giữa các Module (Cross-Module Integration)

```mermaid
flowchart LR
    Req["Module Request (Đề xuất mua sắm)"] -->|Tạm giữ quỹ dự kiến| BDG["Module Budget"]
    Req -->|Kích hoạt luồng duyệt chủ trương| WF["Module Workflow"]
    PROD["Module Product (Danh mục mã hàng)"] -->|Cung cấp đơn giá định mức| Req
    Req -->|Kế thừa dữ liệu sang hợp đồng| PAY["Module Payment"]
```

### 2.1 Bảng Hợp đồng Giao tiếp Công khai (Public Service Contracts)
| Module Phụ thuộc | Phương thức gọi | Mục đích Nghiệp vụ |
| :--- | :--- | :--- |
| **`Product`** | `ProductService.findMany(productIds)` | Lấy đơn giá chuẩn và quy cách kỹ thuật hàng hóa |
| **`Budget`** | `BudgetHoldService.reserveForRequest()` | Tạm giữ ngân sách tương lai (`TotalReserved`) |
| **`Payment`** | `RequestService.getApprovedRequest(id)` | Cho phép Payment đọc chi tiết đơn đề xuất để tạo phiếu thanh toán |
| **`Workflow`** | `WorkflowEngine.startProcess(instanceId)` | Khởi tạo State Machine duyệt đề xuất mua sắm |
