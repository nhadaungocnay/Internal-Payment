# REQUEST - THIẾT KẾ FRONTEND CHI TIẾT (Next.js)

---

## 1. CẤU TRÚC THƯ MỤC
```
src/app/(dashboard)/requests/
  ├── page.tsx                       ← Danh sách (DataGrid + Filter)
  ├── create/page.tsx                ← TypeSelector → Form tạo mới
  ├── [id]/page.tsx                  ← Chi tiết + Timeline + Transition Buttons
  └── templates/page.tsx             ← Quản lý mẫu tờ trình

src/components/request/
  ├── RequestForm.tsx                ← Split View (Header + Detail Grid)
  ├── RequestDetailGrid.tsx          ← AG Grid / Handsontable
  ├── SmartProductSelect.tsx         ← Auto-fill Expense + Unit
  ├── BudgetRealtimeBar.tsx          ← Thanh ngân sách realtime
  └── RequestFromTemplate.tsx        ← Modal chọn mẫu

src/hooks/
  ├── useRequests.ts
  ├── useRequestDetail.ts
  └── useBudgetCheck.ts
```

---

## 2. COMPONENT CHI TIẾT

### 2.1. RequestForm (Split View)
```tsx
export function RequestForm({ requestId, mode }: Props) {
  const { data: request } = useRequest(requestId);
  const { data: transaction } = useTransaction(request?.TransactionID);
  const isEditable = transaction?.StatusProperties?.['ui.editable'] !== false;

  const form = useForm<RequestFormData>({
    resolver: zodResolver(requestSchema),
    defaultValues: request,
  });

  return (
    <div className="request-form">
      {/* Sticky Transition Buttons */}
      <TransitionButtons transactionId={request?.TransactionID} />

      {/* Header Section */}
      <Card>
        <Input label="Tiêu đề" {...form.register('title')} disabled={!isEditable} />
        <AsyncSelect label="Ngân sách" api="/api/v1/budget-periods" disabled={!isEditable} />
        <AsyncSelect label="Cây duyệt" api="/api/v1/approval-trees" disabled={!isEditable} />
        <ReadOnly label="Tổng tiền" value={formatCurrency(request?.TotalAmount)} />
      </Card>

      {/* Detail Grid Section */}
      <RequestDetailGrid requestId={requestId} editable={isEditable} onTotalChange={setTotal} />

      {/* Budget Bar */}
      <BudgetRealtimeBar budgetPeriodId={request?.BudgetPeriodID} currentAmount={total} />

      {/* Approval Timeline */}
      <ApprovalTimeline transactionId={request?.TransactionID} />
    </div>
  );
}
```

### 2.2. SmartProductSelect
```tsx
export function SmartProductSelect({ onChange, disabled }: Props) {
  const handleSelect = async (product: Product) => {
    // Auto-fill: Khi chọn Product → Tự điền Expense + Unit
    onChange({
      ProductID: product.id,
      ProductCode: product.ProductCode,
      ProductName: product.ProductName,
      ExpenseID: product.DefaultExpenseID,
      ExpenseCode: product.DefaultExpenseCode,
      ExpenseName: product.DefaultExpenseName,
      UnitID: product.DefaultUnitID,
      UnitCode: product.DefaultUnitCode,
      UnitName: product.DefaultUnitName,
    });
  };

  return <AsyncSelect api="/api/v1/products" onSelect={handleSelect} disabled={disabled}
    renderOption={p => `${p.ProductCode} - ${p.ProductName}`} />;
}
```

### 2.3. BudgetRealtimeBar
```tsx
export function BudgetRealtimeBar({ budgetPeriodId, currentAmount }: Props) {
  const debouncedAmount = useDebounce(currentAmount, 500);
  const { data: budget } = useBudgetAvailability(budgetPeriodId);

  const afterSubmit = (budget?.available || 0) - debouncedAmount;
  const isOverBudget = afterSubmit < 0;

  return (
    <div className={`budget-bar ${isOverBudget ? 'over-budget' : ''}`}>
      <BudgetProgressBar allocated={budget?.allocated} encumbered={budget?.encumbered} expended={budget?.expended} />
      <div className="projection">
        Tờ trình này: {formatCurrency(currentAmount)} |
        Sau Submit: <span className={isOverBudget ? 'text-red' : 'text-green'}>{formatCurrency(afterSubmit)}</span>
      </div>
      {isOverBudget && <Alert type="warning">⚠️ Vượt ngân sách! Tờ trình có thể bị chặn khi Submit.</Alert>}
    </div>
  );
}
```

---

## 3. RỦI RO FRONTEND
1. ⚠️ **editable flag stale:** User mở form rồi Sếp duyệt → Status đổi nhưng form vẫn editable → Refetch Transaction mỗi 30s.
2. ⚠️ **SmartProductSelect N+1:** Mỗi dòng Detail gọi API Product riêng → Prefetch danh sách Product 1 lần rồi filter local.
3. ⚠️ **Auto-save conflict:** 2 tab cùng mở 1 Request → Optimistic Locking (Check `ModificationTimestamp` trước khi save).
