# ${meta.name}: Tài liệu Kiến trúc Kỹ thuật (Technical Architecture)

## 1. Kiến trúc Tổng thể & Phân tầng
```mermaid
graph TD
    subgraph Frontend["Frontend Layer (Next.js)"]
        UI[UI Components & Views] --> Store[Zustand Store / React Query]
    end
    subgraph Backend["Backend Layer (NestJS)"]
        Ctrl["Controllers: ${controllers.slice(0, 3).join(", ") || modKey + ".controller"}"]
        Svc["Services: ${services.slice(0, 3).join(", ") || modKey + ".service"}"]
        Ctrl --> Svc
        Svc --> Repo[TypeORM Repositories]
    end
    subgraph Database["Database Layer (PostgreSQL)"]
        DB[(Entities: ${entities.slice(0, 4).join(", ") || modKey + " tables"})]
    end
    Store -->|REST API| Ctrl
    Repo --> DB
```

## 2. Tương tác Chéo giữa các Module (Cross-Module Integration)
| Module Phụ thuộc | Phương thức gọi | Mục đích tương tác |
| :--- | :--- | :--- |
${meta.cross.map(c => `| **${c.target}** | `${c.method}` | ${c.reason} |`).join("\n")}
| **`_Core_MasterData`** | Auth & RBAC Middleware | Xác thực người dùng và phân quyền |

## 3. Tính Toàn vẹn & Xử lý Giao dịch
- Áp dụng Database Transaction đối với các thao tác cập nhật nhiều bảng đồng thời.
- Chuẩn hóa mã phản hồi theo `ApiResponse<T>`.
