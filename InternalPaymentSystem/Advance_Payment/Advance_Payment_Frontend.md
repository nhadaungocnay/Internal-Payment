# ADVANCE & PAYMENT - THIẾT KẾ FRONTEND CHI TIẾT (Next.js)

---

## 1. CẤU TRÚC THƯ MỤC
```
src/app/(dashboard)/
  ├── advances/
  │   ├── page.tsx                      ← Danh sách tạm ứng
  │   ├── create/page.tsx               ← Form tạo (TransactionTypeSelector)
  │   └── [id]/page.tsx                 ← Chi tiết + Timeline
  └── payments/
      ├── page.tsx                      ← Danh sách thanh toán
      ├── direct/create/page.tsx        ← Form thanh toán thẳng
      ├── clearance/create/page.tsx     ← Form hoàn ứng (Split View)
      ├── [id]/page.tsx                 ← Chi tiết + KT Audit Panel
      └── accountant/page.tsx           ← Kanban Board cho KT

src/components/payment/
  ├── ClearanceForm.tsx                 ← Split View hoàn ứng
  ├── ClearanceSummaryWidget.tsx        ← Widget tóm tắt cấn trừ
  ├── DebtWarningBanner.tsx             ← Cảnh báo công nợ
  ├── AccountantAuditPanel.tsx          ← Panel KT chốt số
  ├── AccountantKanban.tsx              ← Kanban Board
  ├── PaymentDetailGrid.tsx             ← DataGrid EmployeeAmount vs AccountantAmount
  └── RequestSelector.tsx               ← AsyncSelect chọn Request gốc

src/hooks/
  ├── useAdvances.ts
  ├── useAdvanceDebtCheck.ts
  ├── usePayments.ts
  └── useClearanceCalculation.ts
```

---

## 2. COMPONENT CHI TIẾT

### 2.1. DebtWarningBanner
```tsx
export function DebtWarningBanner({ employeeId }: Props) {
  const { data: debt } = useAdvanceDebtCheck(employeeId);

  if (!debt?.hasDebt) return null;

  return (
    <Alert type={debt.blocked ? 'error' : 'warning'}>
      {debt.blocked ? (
        <p>🚫 Bạn bị chặn tạo phiếu mới. Còn {debt.unclearedCount} phiếu chưa hoàn ({debt.daysOverdue} ngày).
        Tổng nợ: {formatCurrency(debt.totalDebt)}</p>
      ) : (
        <p>⚠️ Bạn còn {debt.unclearedCount} phiếu tạm ứng chưa hoàn.
        Tổng nợ: {formatCurrency(debt.totalDebt)}</p>
      )}
    </Alert>
  );
}
```

### 2.2. ClearanceForm (Split View)
```tsx
export function ClearanceForm() {
  const [selectedAdvance, setSelectedAdvance] = useState<Advance | null>(null);
  const [details, setDetails] = useState<ClearanceDetail[]>([]);

  // Tính toán realtime
  const advanceAmount = selectedAdvance?.AdvanceAmount || 0;
  const accountantTotal = details.reduce((sum, d) => sum + (d.accountantAmount || d.employeeAmount), 0);
  const difference = accountantTotal - advanceAmount;

  return (
    <div className="clearance-layout">
      {/* Left: Advance Info */}
      <div className="advance-panel">
        <AsyncSelect label="Chọn phiếu tạm ứng" api="/api/v1/advances/uncleared"
          onChange={setSelectedAdvance} />
        {selectedAdvance && <AdvanceDetailCard advance={selectedAdvance} />}
      </div>

      {/* Right: Invoice Detail Grid */}
      <div className="invoice-panel">
        <PaymentDetailGrid details={details} onChange={setDetails}
          showAccountantColumn={true} />
      </div>

      {/* Bottom: Summary Widget */}
      <ClearanceSummaryWidget
        advanceAmount={advanceAmount}
        accountantTotal={accountantTotal}
        difference={difference}
      />
    </div>
  );
}
```

### 2.3. ClearanceSummaryWidget
```tsx
export function ClearanceSummaryWidget({ advanceAmount, accountantTotal, difference }: Props) {
  const type = difference > 0 ? 'company-pays' : difference < 0 ? 'employee-returns' : 'balanced';

  return (
    <div className={`clearance-summary ${type}`}>
      <div className="row"><span>Đã ứng:</span> <span>{formatCurrency(advanceAmount)}</span></div>
      <div className="row"><span>KT chốt:</span> <span>{formatCurrency(accountantTotal)}</span></div>
      <div className="divider" />
      <div className="row result">
        {type === 'company-pays' && (
          <><span>🔴 Công ty phải chi thêm:</span> <span className="red">{formatCurrency(difference)}</span></>
        )}
        {type === 'employee-returns' && (
          <><span>🟢 NV phải nộp lại:</span> <span className="green">{formatCurrency(Math.abs(difference))}</span></>
        )}
        {type === 'balanced' && (
          <><span>⚪ Khớp hoàn toàn</span></>
        )}
      </div>
    </div>
  );
}
```

### 2.4. AccountantKanban
```tsx
export function AccountantKanban() {
  const { data: payments } = usePayments({ status: ['AWAITING_DISPATCH', 'PENDING_AUDIT', 'COMPLETED'] });

  const columns = [
    { id: 'AWAITING_DISPATCH', title: 'Chờ chia bài', items: payments?.filter(p => p.status === 'AWAITING_DISPATCH') },
    { id: 'PENDING_AUDIT', title: 'Đang xử lý', items: payments?.filter(p => p.status === 'PENDING_AUDIT') },
    { id: 'COMPLETED', title: 'Đã hoàn tất', items: payments?.filter(p => p.status === 'COMPLETED') },
  ];

  const onDragEnd = async (result) => {
    if (result.destination.droppableId === 'PENDING_AUDIT') {
      // KT nhận việc → Gọi API dispatch
      await paymentApi.dispatch(result.draggableId, currentUser.id);
    }
  };

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="kanban-board">
        {columns.map(col => (
          <Droppable key={col.id} droppableId={col.id}>
            {(provided) => (
              <div ref={provided.innerRef} className="kanban-column">
                <h3>{col.title} ({col.items?.length})</h3>
                {col.items?.map((item, index) => (
                  <Draggable key={item.id} draggableId={item.id} index={index}>
                    {(provided) => (
                      <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps}>
                        <PaymentCard payment={item} />
                      </div>
                    )}
                  </Draggable>
                ))}
              </div>
            )}
          </Droppable>
        ))}
      </div>
    </DragDropContext>
  );
}
```

---

## 3. RỦI RO FRONTEND
1. 🔴 **ClearanceSummary tính sai:** Widget PHẢI sync với Backend. Khi bấm Submit → Backend tính lại và trả kết quả chính xác. Frontend chỉ preview.
2. ⚠️ **Kanban drag race condition:** 2 KT cùng kéo 1 phiếu → Backend phải check ownership. Frontend rollback nếu API lỗi.
3. ⚠️ **PaymentDetailGrid too many columns:** EmployeeAmount + AccountantAmount + Reason → Responsive: Thu gọn cột trên Tablet.
4. ⚠️ **DebtCheck stale:** NV hoàn ứng xong nhưng banner vẫn hiện → Invalidate cache sau mutation.
