# MODULE ADVANCE & PAYMENT - THIẾT KẾ HỆ THỐNG CHI TIẾT
*Tác giả: BA & Systems Architect*
*Nguồn: Phase5_Advance_Payment.md + databaseschema.md (Schema: Advance, Payment, PaymentConfig)*

---

## 1. TỔNG QUAN & VAI TRÒ

Đây là **khâu cuối cùng** trong chuỗi giao dịch dòng tiền (Cash Outflow). Module này quyết định:
- Khi nào tiền thực sự rời khỏi công ty (**COMMITTED**)
- Cơ chế Cấn trừ công nợ (**Advance Clearance**)
- Quyền lực tối cao của Kế toán (**Accountant Audit**)

**Hai phân hệ:**
- **Advance (Tạm ứng):** Xin ứng trước 1 khoản tiền. Bản chất là Công nợ, CHƯA phát sinh chi phí.
- **Payment (Thanh toán):** Trả tiền thực tế. Chia 2 loại: Direct Payment (Thẳng) và Advance Clearance (Hoàn ứng).

---

## 2. THIẾT KẾ DATABASE

### 2.1. Schema: Advance
| Bảng | Vai trò | Trường quan trọng |
|---|---|---|
| `Advance` | Header phiếu tạm ứng | `AdvanceAmount`, `ClearingAmount`, `RemainingAmount`, `TransactionID` |
| `AdvancePayment` | Bảng đối trừ từng phần | `CurrentRemainingAmount`, `NewRemainingAmount`, `ClearingAmount` |

### 2.2. Schema: Payment
| Bảng | Vai trò | Trường quan trọng |
|---|---|---|
| `Payment` | Header phiếu thanh toán | `TotalAmount`, `AdvanceClearingTransaction` (bit), `TransactionID` |
| `PaymentDetail` | Chi tiết từng dòng hóa đơn | `EmployeeAmount` (NV đề nghị) vs `AccountantAmount` (KT chốt) |

### 2.3. Schema: PaymentConfig
| Bảng | Vai trò |
|---|---|
| `AccountingApprovalCategory` | Danh mục Mục phê duyệt chi phí (Dispatcher) |
| `AccountingCategoryApprover` | Danh sách người duyệt theo từng Mục chi phí |

### 2.4. Cấu trúc bảng sau nâng cấp (Đã gọt sạch)
Tương tự Request, cả `Advance` và `Payment` đều đã bị cắt bỏ:
- ~~StatusID/Code/Name~~, ~~WorkflowID/Code/Name~~, ~~TransactionTypeID/Code/Name~~
- Chỉ còn `TransactionID` làm điểm nối duy nhất về bảng `Transaction`.

---

## 3. THIẾT KẾ BACKEND (NestJS)

### 3.1. Cấu trúc Module
```
src/modules/
  ├── advance/
  │   ├── advance.module.ts
  │   ├── controllers/advance.controller.ts
  │   ├── services/
  │   │   ├── advance.service.ts            ← CRUD + Submit
  │   │   └── advance-clearance.service.ts  ← Thuật toán cấn trừ
  │   └── entities/
  └── payment/
      ├── payment.module.ts
      ├── controllers/payment.controller.ts
      ├── services/
      │   ├── payment.service.ts            ← Direct Payment
      │   ├── payment-clearance.service.ts  ← Hoàn ứng
      │   ├── payment-audit.service.ts      ← Kế toán chốt số
      │   └── dispatcher.service.ts         ← Chia bài Kế toán
      └── entities/
```

### 3.2. Thuật toán Cấn trừ (Advance Clearance Algorithm)
```typescript
// Kịch bản: Ứng 10 triệu, Hóa đơn 12 triệu, KT duyệt 11 triệu

async processClearance(paymentId, advanceId, manager) {
  const payment = await manager.findOne(Payment, { id: paymentId });
  const advance = await manager.findOne(Advance, { id: advanceId });
  
  // 1. Lấy số tiền KT đã chốt
  const accountantTotal = await this.sumAccountantAmount(paymentId, manager); // = 11M
  
  // 2. Tính chênh lệch
  const advanceAmount = advance.AdvanceAmount;      // = 10M
  const clearingAmount = accountantTotal;             // = 11M
  const difference = clearingAmount - advanceAmount;  // = +1M (Công ty phải chi thêm)
  
  // 3. Xử lý ngân sách
  if (difference > 0) {
    // Công ty chi thêm → Hold thêm 1M từ Budget
    await this.budgetService.holdFund(advance.BudgetPeriodID, difference, manager);
  } else if (difference < 0) {
    // NV nộp lại tiền thừa → Refund |difference| về Budget
    await this.budgetService.cancelFund(advance.BudgetPeriodID, Math.abs(difference), manager);
  }
  
  // 4. Commit toàn bộ từ HOLD → COMMITTED
  await this.budgetService.commitFund(advance.BudgetPeriodID, clearingAmount, manager);
  
  // 5. Cập nhật Advance
  advance.ClearingAmount = clearingAmount;
  advance.RemainingAmount = 0;
  await manager.save(advance);
  
  // 6. Ghi sổ cái chi phí (ExpenseTransaction - OLAP)
  await this.expenseTransactionService.writeEntry(payment, manager);
  
  // 7. Tạo TransactionLink (Advance → Payment)
  await this.transactionLinkService.createLink(advance.TransactionID, payment.TransactionID, manager);
}
```

### 3.3. Cơ chế Dispatcher (Chia bài Kế toán)
```typescript
// Khi phiếu Payment đến trạng thái "Awaiting Dispatch"
// WorkflowStatus có PropertiesJSON: {"routing.mode": "ACCOUNTING_DISPATCH"}

async dispatch(transactionId, categoryId, manager) {
  // 1. Tìm danh sách Kế toán được quyền duyệt cho Category này
  const approvers = await manager.find(AccountingCategoryApprover, {
    where: { CategoryID: categoryId }
  });
  
  // 2. Gán Kế toán cho phiếu (Round-robin hoặc Least-loaded)
  const assignedAccountant = this.pickAccountant(approvers);
  
  // 3. Gửi notification cho Kế toán được giao
  await this.notificationService.send(assignedAccountant, transactionId);
}
```

### 3.4. API Endpoints
| Method | Endpoint | Mô tả |
|---|---|---|
| POST | `/api/v1/advances` | Tạo phiếu tạm ứng |
| GET | `/api/v1/advances/uncleared?employeeId=X` | Danh sách phiếu còn nợ |
| POST | `/api/v1/payments/direct` | Thanh toán thẳng |
| POST | `/api/v1/payments/clearance` | Hoàn ứng (Cần `advanceId`) |
| PUT | `/api/v1/payments/:id/accountant-audit` | KT chốt số tiền hợp lệ |

---

## 4. THIẾT KẾ FRONTEND (Next.js)

### 4.1. Cấu trúc Routing
```
/advances                  → DataGrid danh sách tạm ứng
/advances/create           → Form tạo (TransactionTypeSelector trước)
/advances/:id              → Chi tiết + Timeline

/payments                  → DataGrid danh sách thanh toán
/payments/direct/create    → Form thanh toán thẳng (Chọn Request gốc)
/payments/clearance/create → Form hoàn ứng (Split View đặc biệt)
/payments/:id              → Chi tiết + KT Audit Panel
```

### 4.2. Component đặc biệt
- **ClearanceForm (Split View):**
  - Nửa trái: Thông tin Tạm Ứng gốc (Đã ứng bao nhiêu, Lý do).
  - Nửa phải: DataGrid liệt kê Hóa đơn mang về. Cột `EmployeeAmount` (NV nhập) + Cột `AccountantAmount` (KT sửa).
  - Góc dưới phải: Widget Tóm tắt Cấn trừ: "Công ty phải chi thêm X triệu" hoặc "NV phải nộp lại Y triệu" (Màu đỏ/xanh).
- **AccountantWorkspace:** Kanban Board chuyên biệt cho Kế toán. Chỉ hiện phiếu đã qua ải Sếp, đang chờ Kế toán xử lý.
- **DebtWarningBanner:** Cảnh báo khi NV tạo phiếu mới mà còn nợ tạm ứng quá hạn.

---

## 5. ƯU ĐIỂM
1. **Partial Clearing:** Hỗ trợ đối trừ từng phần (AdvancePayment lưu `CurrentRemaining` → `NewRemaining`).
2. **EmployeeAmount vs AccountantAmount:** Kế toán có quyền điều chỉnh số tiền thực chi mà không xóa bỏ số liệu gốc của NV.
3. **Dispatcher (Chia bài):** Kế toán trưởng giao việc cho từng KT viên theo danh mục chi phí.
4. **Super Approvers Bypass:** PM/KT trưởng duyệt vượt cấp ngay lập tức.

## 6. KHUYẾT ĐIỂM & RỦI RO

### Rủi ro 1: Clearance Amount tính sai → Sổ Budget lệch
- **Mô tả:** Thuật toán cấn trừ tính sai chênh lệch → Hold thêm hoặc Refund sai số → `EncumberedAmount` / `ExpendedAmount` lệch vĩnh viễn.
- **Mức độ:** 🔴 CỰC KỲ NGUY HIỂM
- **Khắc phục:** 
  - Unit Test 100% cho Clearance Algorithm (Test cả 3 kịch bản: Ứng = Chi, Ứng < Chi, Ứng > Chi).
  - Thêm cơ chế Reconciliation (Đối soát): Chạy Background Job hàng đêm so khớp `SUM(BudgetTransaction)` với `BudgetPeriod.EncumberedAmount + ExpendedAmount`.

### Rủi ro 2: NV "quên" hoàn ứng → Nợ xấu
- **Mô tả:** NV ứng tiền rồi không mang hóa đơn về. Tiền bị HOLD vô thời hạn trong ngân sách.
- **Mức độ:** ⚠️ TRUNG BÌNH
- **Khắc phục:** 
  - Validator Script kiểm tra: Nếu NV còn phiếu Advance quá N ngày chưa Clear → CHẶN tạo phiếu mới.
  - Background Job gửi Email nhắc nhở tự động sau 30/60/90 ngày.

### Rủi ro 3: KT sửa số quá nhiều → NV khiếu nại
- **Mô tả:** Kế toán gạt bỏ quá nhiều khoản chi so với NV đề nghị → Tranh cãi.
- **Mức độ:** ⚠️ TRUNG BÌNH
- **Khắc phục:** Lưu vết Audit: `EmployeeAmount` (NV gửi) và `AccountantAmount` (KT chốt) song song trên cùng 1 dòng PaymentDetail. Hệ thống KHÔNG XÓA số liệu gốc của NV. Nếu cần, NV có thể kiến nghị lên Kế toán trưởng kèm bằng chứng.

### Rủi ro 4: Double Payment (Thanh toán trùng)
- **Mô tả:** User vô tình tạo 2 phiếu Payment cho cùng 1 Request → Trả tiền 2 lần.
- **Mức độ:** 🔴 NGUY HIỂM
- **Khắc phục:** Validator Backend: Khi tạo Payment, kiểm tra `Request.TotalAmountRemaining`. Nếu `PaymentAmount > TotalAmountRemaining` → Chặn ngay. Cập nhật `TotalAmountPaid` ngay khi Payment được COMMITTED.
