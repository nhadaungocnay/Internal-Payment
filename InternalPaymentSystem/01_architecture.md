# System Architecture

## Architecture Overview

Hệ thống Workflow Engine hiện tại đang chứa nhiều lệnh `if/else` để xử lý các PostFunction đặc thù (`ASSIGN_TO_FIELD`, `APPROVAL_TRANSITION`). Để hướng tới kiến trúc Plug & Play, chúng ta sẽ áp dụng **Factory / Strategy Pattern**.

```mermaid
flowchart TD
    WE[Workflow Engine]
    WEFactory[Workflow Executor Factory]
    
    AssignEx[Assign To Field Executor]
    ApproveEx[Approval Transition Executor]
    BudgetEx[Budget Executors...]
    
    WE -->|getExecutor(pfType)| WEFactory
    WEFactory -->|returns| AssignEx
    WEFactory -->|returns| ApproveEx
    WEFactory -->|returns| BudgetEx
    
    AssignEx -.->|implements| IWorkflowElementExecutor
    ApproveEx -.->|implements| IWorkflowElementExecutor
    BudgetEx -.->|implements| IWorkflowElementExecutor
```

## Security Architecture (New)

Hệ thống áp dụng các lớp bảo vệ bảo mật theo tiêu chuẩn OWASP Top 10:

```mermaid
sequenceDiagram
    actor Client
    participant API_Gateway as NestJS API (Helmet, CORS, Throttler)
    participant AuthGuard as JwtAuthGuard
    participant Controller as Application Controllers
    
    Client->>API_Gateway: HTTP Request
    API_Gateway-->>API_Gateway: Áp dụng Rate Limit (Throttler: 100 req/60s)
    API_Gateway-->>API_Gateway: Gắn Security Headers (Helmet) & check CORS
    API_Gateway->>AuthGuard: Kiểm tra xác thực
    alt Invalid/No Token
        AuthGuard-->>Client: 401 Unauthorized
    else Valid Token
        AuthGuard->>Controller: Cho phép truy cập
        Controller-->>Client: Response an toàn (Không lộ Password/SQL error)
    end
```

## Technical Decisions
- **Backend**: 
  - Tách hàm `executeAssignToField` thành class `AssignToFieldExecutor`.
  - Tách logic `APPROVAL_TRANSITION` thành class `ApprovalTransitionExecutor`.
  - Đăng ký 2 class này vào `WorkflowExecutorFactory`.
  - `workflow-engine.service.ts` sẽ xóa các khối `if/else` và chỉ gọi thông qua Factory chung.
  - **Security**: Áp dụng Global Guard cho JWT, Throttler, Helmet và giới hạn CORS chặt chẽ. Hàm `findAll` của User bị lọc bỏ thông tin `PasswordHash` để đảm bảo an toàn. 
- **Frontend**: 
  - Tạm thời giữ nguyên UI cứng (Hardcode form cho `ASSIGN_TO_FIELD`, `APPROVAL_TRANSITION`). 
  - Nếu muốn UI động, sẽ cần một đợt Refactor riêng cho Frontend sử dụng JSON Schema Rendering. Hiện tại chúng ta tập trung chuẩn hóa Backend để đạt chuẩn Plug & Play.
