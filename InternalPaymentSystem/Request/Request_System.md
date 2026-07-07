# MODULE REQUEST - THIẾT KẾ HỆ THỐNG CHI TIẾT
*Tác giả: BA & Systems Architect*
*Nguồn: Phase4_Request.md + databaseschema.md (Schema: Request)*

---

## 1. TỔNG QUAN & VAI TRÒ

Module Request là **điểm khởi nguồn** của chuỗi giao dịch dòng tiền (Cash Outflow). Đây là nơi nhân viên đề xuất xin cấp trên một khoản chi tiêu. Việc Submit thành công sẽ kích hoạt đồng thời:
- **Budget Hold** (Giữ chỗ ngân sách)
- **Approval Routing** (Tìm người duyệt)
- **Transaction Node Creation** (Tạo Node trong đồ thị dòng tiền)

**Quan hệ Cross-Module:**
- Request → Budget (Hold/Release)
- Request → Transaction (Tạo Node + Link)
- Request → Workflow (Chuyển trạng thái)
- Request → Payment (Link N:N qua TransactionLink)

---

## 2. THIẾT KẾ DATABASE

### 2.1. Bảng cốt lõi
| Bảng | Vai trò | Trường quan trọng |
|---|---|---|
| `Request` | Header tờ trình | `Title`, `TotalAmount`, `TotalAmountPaid`, `TotalAmountRemaining`, `TransactionID` |
| `RequestDetail` | Chi tiết mặt hàng | `ProductID`, `ExpenseID`, `Price`, `Quantity`, `Amount`, `QuantityRemaining` |
| `RequestTemplate` | Mẫu tờ trình | Dữ liệu Header cho các khoản chi cố định |
| `RequestTemplateDetail` | Chi tiết mẫu | Copy sang RequestDetail khi tạo từ mẫu |

### 2.2. Cấu trúc bảng `Request` (Sau nâng cấp - Đã gọt sạch)
Theo quyết định Approved, bảng Request đã bị **CẮT BỎ** các cột sau:
- ~~StatusID, StatusCode, StatusName~~ → Đã chuyển về bảng `Transaction`
- ~~WorkflowID, WorkflowCode, WorkflowName~~ → Đã chuyển về bảng `Transaction`
- ~~TransactionTypeID, TransactionTypeCode, TransactionTypeName~~ → Đã chuyển về bảng `Transaction`

**Còn lại (Thuần túy Data):**
- `TransactionID` (FK → Transaction Node - Điểm nối DUY NHẤT)
- `Title`, `RequesterID`, `DepartmentID`, `BudgetPeriodID`
- `TotalAmount`, `TotalAmountPaid`, `TotalAmountRemaining`
- `BuyerID`, `TemplateID`, `ApprovalTreeID`

---

## 3. THIẾT KẾ BACKEND (NestJS)

### 3.1. Cấu trúc Module
```
src/modules/request/
  ├── request.module.ts
  ├── controllers/
  │   ├── request.controller.ts
  │   └── request-template.controller.ts
  ├── services/
  │   ├── request.service.ts           ← Core CRUD + Submit logic
  │   ├── request-detail.service.ts    ← Quản lý chi tiết mặt hàng
  │   └── request-template.service.ts  ← Tạo từ mẫu
  └── entities/
```

### 3.2. Luồng Submit (Cross-Module Orchestration)
```typescript
async submitRequest(requestId, currentUser) {
  return await dataSource.transaction(async (manager) => {
    // 1. Lấy Request + Lock
    const request = await manager.findOne(Request, { id: requestId });
    
    // 2. Validate TransactionType thuộc nhóm REQUEST
    const txn = await manager.findOne(Transaction, { id: request.TransactionID });
    const txType = await manager.findOne(TransactionType, { id: txn.TransactionTypeID });
    const category = await manager.findOne(TransactionTypeCategory, { id: txType.CategoryID });
    if (category.CategoryCode !== 'REQUEST') throw new BadRequestException();
    
    // 3. Hold Budget (Pessimistic Lock)
    await this.budgetService.holdFund(request.BudgetPeriodID, request.TotalAmount, txn.id, manager);
    
    // 4. Chuyển trạng thái (Gọi Workflow Engine)
    const submitTransition = await this.workflowService.findTransition(txn, 'SUBMIT');
    await this.workflowEngine.executeTransition(txn.id, submitTransition.id, {}, currentUser);
    
    // 5. Tìm người duyệt đầu tiên
    await this.approvalRouter.findNextApprover(txn, manager);
  });
}
```

### 3.3. API Endpoints
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/api/v1/requests` | Danh sách tờ trình (Filter theo Status qua JOIN Transaction) |
| POST | `/api/v1/requests` | Tạo Draft (Chọn TransactionTypeID → Tạo Node → Tạo Request) |
| PUT | `/api/v1/requests/:id` | Cập nhật + Sync `Transaction.Title` |
| POST | `/api/v1/requests/:id/submit` | Kích hoạt Submit flow |
| POST | `/api/v1/requests/:id/close` | Force Close + Refund Budget dư |
| POST | `/api/v1/requests/from-template/:templateId` | Tạo từ mẫu |

---

## 4. THIẾT KẾ FRONTEND (Next.js)

### 4.1. Cấu trúc Routing
```
/requests                → DataGrid (Danh sách) + Filter theo Status
/requests/create         → TransactionTypeSelector → Form tạo mới
/requests/:id            → Chi tiết + Timeline phê duyệt
/requests/templates      → Quản lý mẫu tờ trình
```

### 4.2. Component đặc biệt
- **RequestForm (Split View):** Phần trên: Thông tin chung. Phần dưới: DataGrid chi tiết mặt hàng (nhập trực tiếp giống Excel).
- **BudgetProgressBar:** Thanh tiến trình realtime (Xanh/Vàng/Đỏ) giúp user biết trước có bị chặn Submit không.
- **ApprovalTimeline:** Thanh tracking dọc (giống Shopee) hiển thị trạng thái phê duyệt.
- **SmartProductSelect:** Khi chọn Product → Tự fill ExpenseID từ `Product.DefaultExpenseID`. Tự fill UnitID từ `Product.DefaultUnitID`.

---

## 5. ƯU ĐIỂM
1. **Request Template:** Tạo nhanh tờ trình cho khoản chi cố định (Tiền điện, Internet) chỉ trong 2 click.
2. **Partial Payment Tracking:** 3 cột `TotalAmount/Paid/Remaining` cho phép theo dõi thanh toán theo tiến độ.
3. **SmartProductSelect:** Tự map Product → Expense → Unit, giảm 80% lỗi nhập liệu.
4. **Budget Realtime Bar:** User biết trước ngân sách còn bao nhiêu trước khi Submit.

## 6. KHUYẾT ĐIỂM & RỦI RO

### Rủi ro 1: TotalAmount bị out-of-sync với RequestDetail
- **Mô tả:** User sửa chi tiết mặt hàng nhưng TotalAmount không được tính lại → Số tiền Hold Budget sai.
- **Mức độ:** 🔴 NGUY HIỂM
- **Khắc phục:** TotalAmount PHẢI được Backend tính toán (SUM từ RequestDetail). KHÔNG cho Frontend gửi lên giá trị TotalAmount. Backend tự tính và ghi đè.

### Rủi ro 2: Force Close không hoàn trả đúng
- **Mô tả:** Sếp bấm Force Close khi đã thanh toán 1 phần. Nếu Backend không tính đúng `TotalAmount - TotalAmountPaid` → Hoàn trả sai.
- **Mức độ:** 🔴 NGUY HIỂM
- **Khắc phục:** Công thức Refund: `RefundAmount = TotalAmount - TotalAmountPaid`. Backend phải gọi `BudgetService.cancelFund(RefundAmount)` và ghi bút toán CANCELLED vào sổ cái.

### Rủi ro 3: Template bị lạc hậu
- **Mô tả:** Product hoặc Expense trong Template bị xóa/inactive → Tạo từ mẫu bị lỗi.
- **Mức độ:** ⚠️ TRUNG BÌNH
- **Khắc phục:** Khi tạo từ Template, Backend phải validate từng dòng TemplateDetail. Nếu ProductID hoặc ExpenseID không còn Active → Skip dòng đó và cảnh báo user.
