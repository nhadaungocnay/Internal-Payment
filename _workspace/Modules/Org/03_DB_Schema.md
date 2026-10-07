# ${meta.name}: Thiết kế Cơ sở Dữ liệu (Database Schema)

## 1. Danh sách Thực thể & Bảng Dữ liệu (TypeORM Entities)
${entities.length > 0 ? entities.map(e => `### Entity: `${e}`
- Quản lý cấu trúc dữ liệu và quan hệ khóa ngoại cho ${e.replace(".entity.ts", "")}.
`).join("\n") : `- Bảng chính: `${modKey}s` (Lưu trữ các trường id, status, createdAt, updatedAt).`}

## 2. Sơ đồ Quan hệ Thực thể Tổng quan (ERD)
```mermaid
erDiagram
    USERS ||--o{ ${folderName.toUpperCase()}_MAIN : "tạo"
    ${folderName.toUpperCase()}_MAIN {
        uuid id PK
        varchar code UK "Mã định danh"
        varchar status "Trạng thái"
        uuid created_by FK
        timestamp created_at
        timestamp updated_at
    }
```

## 3. Chỉ mục Tối ưu Hiệu năng (Indexes)
- `CREATE INDEX idx_${modKey.replace("-","_")}_status ON ${modKey.replace("-","_")}s(status);`
- `CREATE INDEX idx_${modKey.replace("-","_")}_created_at ON ${modKey.replace("-","_")}s(created_at DESC);`
