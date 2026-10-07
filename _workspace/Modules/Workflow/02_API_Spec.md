# Workflow: Đặc tả Hợp đồng API (API Specification & Endpoints)

## 1. Quy chuẩn Chung
- **Base URL:** `/api/v1/workflow`
- **Header:** `Authorization: Bearer <jwt_token>`, `Content-Type: application/json`

---

## 2. Danh mục API Endpoints Chi tiết

### 2.1 Thiết kế & Quản trị Luồng (`WorkflowDesignerController`, `WorkflowCrudController`)

#### 2.1.1 Lấy Cấu hình Sơ đồ Luồng Duyệt (`GET /api/v1/workflow/designer/:id`)
- **Chức năng:** Trả về toàn bộ danh sách Node (Trạng thái) và Edge (Bước chuyển trạng thái) để render sơ đồ trực quan trên UI Designer.
- **Response Shape (200 OK):**
```json
{
  "statusCode": 200,
  "data": {
    "workflowId": "uuid-wf-payment",
    "name": "Luồng Duyệt Thanh Toán Hợp Đồng",
    "nodes": [
      { "id": "status-draft", "name": "Bản nháp", "category": "DRAFT" },
      { "id": "status-pending-acc", "name": "Kế toán kiểm tra", "category": "IN_PROGRESS" },
      { "id": "status-pending-cfo", "name": "CFO Duyệt", "category": "IN_PROGRESS" },
      { "id": "status-approved", "name": "Đã phê duyệt", "category": "COMPLETED" }
    ],
    "transitions": [
      {
        "id": "trans-1",
        "fromStatusId": "status-draft",
        "toStatusId": "status-pending-acc",
        "actionName": "Gửi duyệt",
        "requiredPermission": "ROLE_REQUESTER"
      },
      {
        "id": "trans-2",
        "fromStatusId": "status-pending-acc",
        "toStatusId": "status-pending-cfo",
        "actionName": "Kế toán xác nhận",
        "executors": ["budget-hold"]
      }
    ]
  }
}
```

#### 2.1.2 Cập nhật / Lưu Sơ đồ Luồng Duyệt (`POST /api/v1/workflow/designer/:id/save`)
- **Chức năng:** Lưu lại toàn bộ cấu hình Node, Transition, Điều kiện rẽ nhánh và Action Executors.

---

### 2.2 Thực thi Hành động Duyệt (`ApprovalController`)

#### 2.2.1 Lấy Danh sách Hành động Khả dụng (`GET /api/v1/workflow/transactions/:id/actions`)
- **Chức năng:** Dựa vào quyền hạn của User đang đăng nhập và trạng thái hiện tại của đơn, trả về các nút bấm hợp lệ (ví dụ: `[Phê duyệt]`, `[Từ chối]`, `[Yêu cầu bổ sung]`).

#### 2.2.2 Thực thi Chuyển Trạng thái (`POST /api/v1/workflow/transactions/:id/transition`)
- **Request Body:**
```json
{
  "transitionId": "uuid-trans-approve",
  "comment": "Đồng ý phê duyệt thanh toán",
  "payload": {
    "allocatedBudgetId": "uuid-budget",
    "accountantAmount": 50000000
  }
}
```

#### 2.2.3 Lấy Lịch sử Luồng Duyệt (`GET /api/v1/workflow/transactions/:id/history`)
- **Chức năng:** Trả về toàn bộ dòng thời gian (Timeline) các bước duyệt, người duyệt, thời gian và ghi chú.

---

### 2.3 Quản lý Danh mục Trạng thái (`StatusCategoryController`)
- **`GET /api/v1/workflow/status-categories`**: Lấy danh sách các nhóm trạng thái chuẩn (`DRAFT`, `IN_PROGRESS`, `COMPLETED`, `REJECTED`, `CANCELLED`).
