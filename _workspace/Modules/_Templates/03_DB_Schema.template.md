# [Tên_Module]: Thiết kế Cơ sở Dữ liệu (Database Schema & Migrations)

## 1. Sơ đồ Thực thể Quan hệ (ERD - Entity Relationship Diagram)
```mermaid
erDiagram
    USERS ||--o{ MODULE_MAIN_TABLE : "tạo"
    DEPARTMENTS ||--o{ MODULE_MAIN_TABLE : "thuộc"
    MODULE_MAIN_TABLE ||--|{ MODULE_ITEMS : "chứa"
    MODULE_MAIN_TABLE ||--o{ AUDIT_LOGS : "ghi nhận"

    MODULE_MAIN_TABLE {
        uuid id PK
        varchar code UK "Mã đơn duy nhất"
        varchar title "Tiêu đề"
        decimal total_amount "Tổng số tiền"
        varchar currency "Loại tiền tệ"
        varchar status "Trạng thái đơn (DRAFT, PENDING, APPROVED, REJECTED)"
        uuid requester_id FK "Người tạo đơn"
        uuid department_id FK "Phòng ban"
        jsonb metadata "Dữ liệu mở rộng"
        timestamp created_at
        timestamp updated_at
    }

    MODULE_ITEMS {
        uuid id PK
        uuid main_table_id FK "Liên kết đơn chính"
        varchar item_name "Tên hạng mục"
        decimal unit_price "Đơn giá"
        int quantity "Số lượng"
        decimal amount "Thành tiền"
    }
```

---

## 2. Chi tiết Các Bảng & Ràng buộc (Tables & Constraints)

### 2.1 Bảng Chính: `[module_slug_plural]` (ví dụ: `advance_requests`)
| Tên Cột | Kiểu Dữ Liệu | Ràng Buộc | Ý Nghĩa / Ghi Chú |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK`, `DEFAULT gen_random_uuid()` | Khóa chính |
| `code` | `VARCHAR(50)` | `UNIQUE`, `NOT NULL` | Mã định danh đơn (ví dụ: `ADV-2026-001`) |
| `title` | `VARCHAR(255)` | `NOT NULL` | Tiêu đề đơn |
| `total_amount` | `DECIMAL(15,2)` | `NOT NULL`, `>= 0` | Tổng giá trị tiền |
| `currency` | `VARCHAR(10)` | `NOT NULL`, `DEFAULT 'VND'` | Loại tiền tệ |
| `status` | `VARCHAR(30)` | `NOT NULL`, `DEFAULT 'DRAFT'` | Trạng thái luồng |
| `requester_id` | `UUID` | `NOT NULL`, `FK(users.id)` | Người tạo |
| `department_id`| `UUID` | `NOT NULL`, `FK(departments.id)`| Phòng ban |
| `created_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT NOW()` | Thời gian tạo |
| `updated_at` | `TIMESTAMP` | `NOT NULL`, `DEFAULT NOW()` | Thời gian cập nhật |

### 2.2 Bảng Chi tiết: `[module_slug_singular]_items`
| Tên Cột | Kiểu Dữ Liệu | Ràng Buộc | Ý Nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | Khóa chính |
| `parent_id` | `UUID` | `NOT NULL`, `FK(parent.id ON DELETE CASCADE)` | Khóa ngoại |
| `item_name` | `VARCHAR(255)` | `NOT NULL` | Tên hạng mục |
| `unit_price`| `DECIMAL(15,2)` | `NOT NULL` | Đơn giá |
| `quantity` | `INT` | `NOT NULL`, `> 0` | Số lượng |

---

## 3. Chỉ mục Tối ưu Hiệu năng (Indexes)
- `CREATE INDEX idx_[table]_requester ON [table](requester_id);`
- `CREATE INDEX idx_[table]_status ON [table](status);`
- `CREATE INDEX idx_[table]_created_at ON [table](created_at DESC);`

---

## 4. Kế hoạch Migration (TypeORM Migration Plan)
- **Tên Migration:** `Create[ModuleName]Tables[Timestamp]`
- **Cơ chế:** Viết migration file trong `backend/src/database/migrations/`. Tuyệt đối không dùng `synchronize: true` trên production.
