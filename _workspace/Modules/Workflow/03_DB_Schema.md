# Workflow: Thiết kế Cơ sở Dữ liệu (Database Schema & Entities)

## 1. Sơ đồ Thực thể Quan hệ (ERD - Entity Relationship Diagram)
```mermaid
erDiagram
    WORKFLOWS ||--o{ WORKFLOW_STATUSES : "chứa các bước"
    STATUS_CATEGORIES ||--o{ STATUSES : "phân loại"
    STATUSES ||--o{ WORKFLOW_STATUSES : "gán vào bước luồng"
    WORKFLOW_STATUSES ||--o{ WORKFLOW_STATUS_TRANSITIONS : "nguồn (fromStatus)"
    WORKFLOW_STATUSES ||--o{ WORKFLOW_STATUS_TRANSITIONS : "đích (toStatus)"
    
    TRANSACTIONS ||--o{ WORKFLOW_HISTORIES : "ghi vết lịch sử"
    WORKFLOW_STATUS_TRANSITIONS ||--o{ WORKFLOW_HISTORIES : "thực thi transition"
    
    WORKFLOW_SCRIPT_REGISTRIES ||--o{ WORKFLOW_STATUS_TRANSITIONS : "đánh giá điều kiện rẽ nhánh"

    WORKFLOWS {
        uuid id PK
        varchar code UK "Mã luồng quy trình"
        varchar name "Tên quy trình duyệt"
        boolean is_active "Trạng thái kích hoạt"
    }

    WORKFLOW_STATUSES {
        uuid id PK
        uuid workflow_id FK
        uuid status_id FK
        int step_order "Thứ tự bước"
        boolean is_start_node "Node bắt đầu"
        boolean is_end_node "Node kết thúc"
    }

    WORKFLOW_STATUS_TRANSITIONS {
        uuid id PK
        uuid workflow_id FK
        uuid from_status_id FK "Bước nguồn"
        uuid to_status_id FK "Bước đích"
        varchar action_code "Mã hành động: APPROVE, REJECT, FORWARD"
        varchar required_permission "Quyền hạn yêu cầu"
        jsonb condition_rules "Quy tắc rẽ nhánh (VD: amount > 10M)"
        jsonb executors "Danh sách Action Executors kích hoạt kèm"
    }

    WORKFLOW_HISTORIES {
        uuid id PK
        uuid transaction_id FK "Mã giao dịch đơn"
        uuid from_status_id FK
        uuid to_status_id FK
        uuid actor_id FK "Người thực hiện"
        varchar action "Hành động thực hiện"
        varchar comment "Ý kiến phê duyệt"
        jsonb snapshot_data "Ảnh chụp dữ liệu tại thời điểm duyệt"
        timestamp created_at
    }

    WORKFLOW_SCRIPT_REGISTRIES {
        uuid id PK
        varchar script_code UK "Mã script"
        text script_content "Đoạn mã JS thực thi trong node:vm sandbox"
        varchar description "Mô tả mục đích script"
    }
```

---

## 2. Chi tiết 8 Thực thể Database Cốt lõi

| Tên Thực thể / Bảng | Ý Nghĩa Chức Năng | Khóa Chính & Khóa Ngoại |
| :--- | :--- | :--- |
| **`Workflow`** | Bảng định nghĩa quy trình duyệt tổng quát | `id (PK)`, `code (UK)` |
| **`Status`** | Danh mục trạng thái nghiệp vụ chuẩn | `id (PK)`, `category_id (FK)`, `code (UK)` |
| **`StatusCategory`** | Nhóm trạng thái (DRAFT, IN_PROGRESS, COMPLETED, REJECTED) | `id (PK)`, `code (UK)` |
| **`WorkflowStatus`** | Các Node trạng thái cụ thể gắn vào một Workflow | `id (PK)`, `workflow_id (FK)`, `status_id (FK)` |
| **`WorkflowStatusTransition`** | Các Edge chuyển trạng thái, phân quyền và điều kiện rẽ nhánh | `id (PK)`, `from_status_id (FK)`, `to_status_id (FK)` |
| **`WorkflowHistory`** | Sổ cái bất biến ghi nhận 100% lịch sử các bước duyệt của mọi đơn | `id (PK)`, `transaction_id (FK)`, `actor_id (FK)` |
| **`WorkflowScriptRegistry`** | Đăng ký các đoạn mã điều kiện phức tạp chạy trong sandbox | `id (PK)`, `script_code (UK)` |
| **`WorkflowPropertyDictionary`** | Từ điển các thuộc tính động dùng để cấu hình rule | `id (PK)`, `property_name (UK)` |

---

## 3. Chỉ mục Tối ưu Hiệu năng (Database Indexes)
- `CREATE INDEX idx_wf_trans_lookup ON "WorkflowStatusTransition"("workflow_id", "from_status_id");`
- `CREATE INDEX idx_wf_history_tx ON "WorkflowHistory"("transaction_id", "created_at DESC");`
- `CREATE INDEX idx_wf_status_wf ON "WorkflowStatus"("workflow_id");`
