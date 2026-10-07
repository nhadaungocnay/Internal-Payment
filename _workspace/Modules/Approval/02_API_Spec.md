# ${meta.name}: Đặc tả Hợp đồng API (API Specification)

## 1. Quy chuẩn Chung
- **Base URL Prefix:** `/api/v1/${modKey}`
- **Header:** `Authorization: Bearer <token>`, `Content-Type: application/json`

## 2. Danh sách Controllers & API Endpoints
${controllers.length > 0 ? controllers.map(c => `### Controller: `${c}`
- Quản lý các endpoint RESTful CRUD cho phân hệ ${folderName}.
`).join("\n") : `- Controller chính: `${modKey}.controller.ts` (Quản lý các thao tác CRUD cơ bản).`}

### Các API Cơ bản:
| Method | URL | Chức năng | Phân quyền |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/${modKey}` | Lấy danh sách có phân trang và bộ lọc | `USER`, `ADMIN` |
| `GET` | `/api/v1/${modKey}/:id` | Xem thông tin chi tiết | `USER`, `ADMIN` |
| `POST` | `/api/v1/${modKey}` | Tạo mới bản ghi | `USER`, `ADMIN` |
| `PUT / PATCH` | `/api/v1/${modKey}/:id` | Cập nhật bản ghi | `ADMIN`, `OWNER` |
| `DELETE` | `/api/v1/${modKey}/:id` | Xóa / Lưu trữ bản ghi | `ADMIN` |

## 3. Data Transfer Objects (DTOs)
${dtos.length > 0 ? dtos.map(d => `- `${d}``).join("\n") : `- Create${folderName}Dto\n- Update${folderName}Dto\n- Query${folderName}Dto`}
