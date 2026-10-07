# Request: Thiết kế Cơ sở Dữ liệu (Database Schema & Entities)

## 1. Sơ đồ Thực thể Quan hệ (ERD - Entity Relationship Diagram)
```mermaid
erDiagram
    EMPLOYEES ||--o{ REQUEST : "tạo (Requester)"
    BUDGET_PERIODS ||--o{ REQUEST : "tạm giữ ngân sách"
    TRANSACTIONS ||--|| REQUEST : "liên kết Node luồng"
    REQUEST_TEMPLATES ||--o{ REQUEST : "nhân bản từ mẫu"
    
    REQUEST ||--|{ REQUEST_DETAILS : "chứa các hạng mục"
    REQUEST_TEMPLATES ||--|{ REQUEST_TEMPLATE_DETAILS : "chứa hạng mục mẫu"
    PRODUCTS ||--o{ REQUEST_DETAILS : "tham chiếu sản phẩm"

    REQUEST {
        uuid id PK
        uuid TransactionNodeID FK "Liên kết State Machine"
        uuid RequesterID FK "Người đề xuất"
        uuid AccountantID FK "Kế toán kiểm soát ngân sách"
        uuid BudgetPeriodID FK "Kỳ ngân sách tạm giữ"
        uuid RequestTemplateID FK "Mẫu định kỳ (nếu có)"
        varchar Title "Tiêu đề đề xuất mua sắm"
        numeric TotalAmount "Tổng giá trị đề xuất"
        numeric AccountantTotalAmount "Số tiền kế toán xác nhận"
        numeric TotalReserved "Số tiền tạm giữ trong quỹ"
        numeric TotalAvailable "Số tiền trích từ phần khả dụng"
        date ExpectedDate "Ngày cần hàng dự kiến"
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }

    REQUEST_DETAILS {
        uuid id PK
        uuid RequestID FK "Thuộc đề xuất nào"
        uuid ProductID FK "Mã sản phẩm / vật tư"
        varchar ProductName "Tên hàng hóa"
        numeric UnitPrice "Đơn giá dự kiến"
        int Quantity "Số lượng"
        numeric Amount "Thành tiền"
        varchar Description "Quy cách kỹ thuật chi tiết"
    }

    REQUEST_TEMPLATES {
        uuid id PK
        varchar Name "Tên mẫu đề xuất định kỳ"
        varchar Description "Mô tả mẫu"
        boolean IsActive "Trạng thái sử dụng"
    }

    REQUEST_TEMPLATE_DETAILS {
        uuid id PK
        uuid TemplateID FK
        uuid ProductID FK
        numeric DefaultUnitPrice "Đơn giá định mức"
        int DefaultQuantity "Số lượng mặc định"
    }
```

---

## 2. Chi tiết 4 Thực thể Database Chính

### 2.1 Bảng `Request`
| Tên Cột | Kiểu Dữ Liệu | Ràng Buộc | Ý Nghĩa / Nghiệp Vụ |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK`, `DEFAULT gen_random_uuid()` | Khóa chính |
| `Title` | `VARCHAR(255)` | `NOT NULL` | Tiêu đề đề xuất |
| `TotalAmount` | `NUMERIC(18,2)`| `NOT NULL`, `DEFAULT 0` | Tổng giá trị dự kiến |
| `AccountantTotalAmount` | `NUMERIC(18,2)`| `NOT NULL`, `DEFAULT 0` | Giá trị sau kế toán rà soát |
| `TotalReserved` | `NUMERIC(18,2)`| `NOT NULL`, `DEFAULT 0` | Số tiền tạm giữ trong ngân sách |
| `BudgetPeriodID`| `UUID` | `FK(BudgetPeriod.id)` | Kỳ ngân sách |
| `TransactionNodeID` | `UUID` | `FK(Transaction.id)` | Khóa ngoại sang State Machine |

---

### 2.2 Bảng `RequestDetail`
| Tên Cột | Kiểu Dữ Liệu | Ràng Buộc | Ý Nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PK` | Khóa chính dòng chi tiết |
| `RequestID` | `UUID` | `NOT NULL`, `FK(Request.id ON DELETE CASCADE)` | Thuộc phiếu đề xuất nào |
| `ProductID` | `UUID` | `FK(Product.id)` | Mã sản phẩm liên kết |
| `ProductName` | `VARCHAR(255)` | `NOT NULL` | Tên mặt hàng / thiết bị |
| `UnitPrice` | `NUMERIC(18,2)`| `NOT NULL` | Đơn giá |
| `Quantity` | `INT` | `NOT NULL`, `> 0` | Số lượng mua |
| `Amount` | `NUMERIC(18,2)`| `NOT NULL` | Thành tiền |

---

## 3. Chỉ mục Tối ưu Hiệu năng (Database Indexes)
- `CREATE INDEX idx_request_requester ON "Request"("RequesterID");`
- `CREATE INDEX idx_request_budget_period ON "Request"("BudgetPeriodID");`
- `CREATE INDEX idx_request_tx_node ON "Request"("TransactionNodeID");`
- `CREATE INDEX idx_request_detail_req ON "RequestDetail"("RequestID");`
