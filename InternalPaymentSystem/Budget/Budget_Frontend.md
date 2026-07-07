# BUDGET - THIẾT KẾ FRONTEND CHI TIẾT (Next.js)

---

## 1. CẤU TRÚC THƯ MỤC
```
src/app/(dashboard)/budget/
  ├── page.tsx                      ← Danh sách quỹ
  ├── periods/page.tsx              ← Ma trận phân bổ (Excel-like)
  ├── periods/[id]/page.tsx         ← Chi tiết kỳ + Sổ phụ
  ├── transfers/page.tsx            ← Danh sách điều chuyển (DataGrid)
  ├── transfers/create/page.tsx     ← Form điều chuyển (DataGrid Detail)
  ├── changes/page.tsx              ← Danh sách điều chỉnh (DataGrid)
  ├── changes/create/page.tsx       ← Form điều chỉnh (DataGrid Detail)
  └── reports/page.tsx              ← Dashboard báo cáo

src/components/budget/
  ├── BudgetProgressBar.tsx         ← Thanh 3 rổ tiền
  ├── BudgetTransferForm.tsx        ← Form + DataGrid Detail
  ├── BudgetChangeForm.tsx          ← Form + DataGrid Detail
  ├── BudgetSummaryCards.tsx        ← 4 cards tổng quan
  └── BudgetCharts.tsx              ← Biểu đồ (Recharts/Chart.js)

src/hooks/
  ├── useBudgetPeriods.ts
  ├── useBudgetAvailability.ts
  └── useBudgetReports.ts
```

---

## 2. COMPONENT CHI TIẾT

### 2.1. BudgetProgressBar (Thanh 3 rổ tiền)
```tsx
interface BudgetProgressBarProps {
  allocated: number;
  encumbered: number;
  expended: number;
}

export function BudgetProgressBar({ allocated, encumbered, expended }: BudgetProgressBarProps) {
  const available = allocated - encumbered - expended;
  const expendedPct = (expended / allocated) * 100;
  const encumberedPct = (encumbered / allocated) * 100;

  return (
    <div className="budget-bar">
      <div className="bar-segment expended" style={{ width: `${expendedPct}%` }} title={`Đã chi: ${formatCurrency(expended)}`} />
      <div className="bar-segment encumbered" style={{ width: `${encumberedPct}%` }} title={`Đang giữ: ${formatCurrency(encumbered)}`} />
      <div className="labels">
        <span className="available" style={{ color: available < 0 ? 'red' : 'green' }}>
          Còn lại: {formatCurrency(available)}
        </span>
      </div>
    </div>
  );
}
```



### 2.3. Custom Hooks
```tsx
// useBudgetAvailability.ts
export function useBudgetAvailability(budgetPeriodId: string) {
  return useQuery(
    ['budget-availability', budgetPeriodId],
    () => budgetApi.getAvailability(budgetPeriodId),
    {
      refetchInterval: 30_000, // Refresh mỗi 30 giây (Số dư thay đổi liên tục)
      enabled: !!budgetPeriodId,
    }
  );
}
```

---

## 3. RỦI RO FRONTEND
1. 🔴 **Stale Budget Data:** User A hold ngân sách, User B không thấy số dư giảm → `refetchInterval: 30s` + Invalidate cache sau mỗi Submit.
2. ⚠️ **Floating Point Display:** 1.000.000,001 hiển thị xấu → `formatCurrency()` round 0 decimal cho VND.
