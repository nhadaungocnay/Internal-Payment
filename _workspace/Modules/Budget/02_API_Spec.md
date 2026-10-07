# Budget: Đặc tả Hợp đồng API (API Specification & Contracts)

## 1. Quy chuẩn Chung (Global Conventions)
- **Base URL Prefix:** `/api/v1/budget`
- **Header bắt buộc:** `Authorization: Bearer <jwt_token>`, `Content-Type: application/json`

---

## 2. Danh mục API Endpoints

### 2.1 Quản lý Ngân sách Chính (`BudgetController`)
| Method | URL | Chức năng | Phân quyền |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/budget` | Lấy danh sách ngân sách (lọc theo kỳ, phòng ban, status) | `BUDGET_VIEW`, `ADMIN` |
| `GET` | `/api/v1/budget/:id` | Lấy chi tiết số dư, hạn mức và cơ cấu ngân sách | `BUDGET_VIEW`, `OWNER` |
| `POST` | `/api/v1/budget` | Khởi tạo hạng mục ngân sách mới | `BUDGET_CREATE`, `ADMIN` |
| `PUT` | `/api/v1/budget/:id` | Cập nhật thông tin ngân sách | `BUDGET_EDIT`, `ADMIN` |
| `GET` | `/api/v1/budget/:id/summary` | Lấy tóm tắt: Tổng phân bổ, Đã chi, Đang giữ, Còn lại | `BUDGET_VIEW` |

---

### 2.2 Quản lý Điều chuyển Ngân sách (`BudgetTransferController`)
- **`POST /api/v1/budget/transfers`**: Tạo yêu cầu điều chuyển ngân sách giữa 2 hạng mục/phòng ban.
  - **Request Body DTO (`CreateBudgetTransferDto`):**
    ```json
    {
      "sourceBudgetId": "uuid-ngan-sach-nguon",
      "targetBudgetId": "uuid-ngan-sach-dich",
      "amount": 10000000,
      "reason": "Điều chuyển ngân sách cho chiến dịch Q3",
      "details": [
        { "itemCode": "MKT-01", "amount": 10000000 }
      ]
    }
    ```
- **`GET /api/v1/budget/transfers`**: Danh sách lịch sử các đợt điều chuyển.
- **`PATCH /api/v1/budget/transfers/:id/approve`**: Phê duyệt đợt điều chuyển ngân sách.

---

### 2.3 Quản lý Điều chỉnh Ngân sách (`BudgetChangeController`)
- **`POST /api/v1/budget/changes`**: Tạo đề xuất tăng/giảm hạn mức ngân sách (`BudgetChange`).
- **`GET /api/v1/budget/changes/:id`**: Chi tiết phiếu điều chỉnh ngân sách và các dòng `BudgetChangeDetail`.
- **`PATCH /api/v1/budget/changes/:id/approve`**: Duyệt áp dụng tăng/giảm số dư phân bổ.

---

### 2.4 Quản lý Giao dịch & Lịch sử (`BudgetTransactionController`)
- **`GET /api/v1/budget/transactions`**: Lịch sử giao dịch chi tiết (Hold, Commit, Release, Transfer, Adjust).
- **`GET /api/v1/budget/:id/transactions`**: Lịch sử dòng tiền của riêng 1 ngân sách cụ thể.

---

### 2.5 Phân bổ Phòng ban & Cây Phê duyệt (`BudgetDepartmentController`, `BudgetApprovalTreeController`)
- **`GET /api/v1/budget/departments`**: Danh sách phân bổ ngân sách theo phòng ban.
- **`GET /api/v1/budget/approval-tree`**: Lấy ma trận cây thẩm quyền duyệt ngân sách theo cấp bậc và số tiền.
- **`POST /api/v1/budget/approval-tree`**: Cấu hình các nút duyệt trong cây phê duyệt ngân sách.

---

## 3. Public Service Interface (Module Internal Contracts)
```typescript
export interface IBudgetEngine {
  hold(dto: HoldBudgetDto): Promise<BudgetTransactionResult>;
  commit(dto: CommitBudgetDto): Promise<BudgetTransactionResult>;
  release(dto: ReleaseBudgetDto): Promise<BudgetTransactionResult>;
  checkBalance(budgetId: string, amount: number): Promise<BudgetCheckResult>;
  reconcile(budgetId: string): Promise<ReconcileReport>;
}
```
