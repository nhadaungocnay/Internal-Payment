# MASTER DATA - THIẾT KẾ FRONTEND CHI TIẾT (Next.js)
*Nguồn: Phase1_MasterData.md + MasterData_System.md*

---

## 1. CÔNG NGHỆ LÕI

| Thư viện | Vai trò |
|---|---|
| **Next.js (App Router)** | Framework React |
| **TypeScript** | Type safety |
| **TanStack Query (React Query)** | Data fetching + Caching |
| **React Hook Form + Zod** | Form management + Validation |
| **AG Grid / TanStack Table** | DataGrid (Server-side Pagination) |
| **React DnD** | Drag & Drop cho Approval Tree Builder |
| **Zustand** | Global State (Nhỏ gọn hơn Redux) |

---

## 2. CẤU TRÚC THƯ MỤC

```
src/
  ├── app/(dashboard)/
  │   ├── org/
  │   │   ├── departments/page.tsx       ← Tree View phòng ban
  │   │   ├── employees/page.tsx         ← DataGrid nhân viên
  │   │   ├── approval-trees/page.tsx    ← Builder cây phê duyệt
  │   │   └── delegations/page.tsx       ← Calendar ủy quyền
  │   ├── expense/
  │   │   └── page.tsx                   ← Tree View chi phí 3 cấp
  │   └── product/
  │       └── page.tsx                   ← Tree View sản phẩm 3 cấp
  ├── components/
  │   ├── master-data/
  │   │   ├── CascadeSelect.tsx          ← Component chọn 3 cấp
  │   │   ├── TreeView.tsx               ← Tree mở rộng/thu gọn
  │   │   ├── ApprovalTreeBuilder.tsx     ← Drag & Drop Builder
  │   │   ├── DelegationCalendar.tsx     ← Gantt Chart ủy quyền
  │   │   └── EmployeeModal.tsx          ← Form tạo/sửa NV
  │   └── ui/
  │       ├── DataGrid.tsx
  │       ├── AsyncSelect.tsx
  │       ├── ConfirmDialog.tsx
  │       └── InlineEdit.tsx
  ├── hooks/
  │   ├── useDepartments.ts
  │   ├── useEmployees.ts
  │   ├── useExpenses.ts
  │   └── useProducts.ts
  └── api/
      ├── org.api.ts                     ← API calls cho Org module
      ├── expense.api.ts
      └── product.api.ts
```

---

## 3. COMPONENT CHI TIẾT

### 3.1. CascadeSelect (Chọn 3 cấp)
```tsx
// CascadeSelect.tsx - Dùng cho Expense và Product
interface CascadeSelectProps {
  type: 'expense' | 'product';
  onChange: (selectedId: string) => void;
  value?: string;
}

// Luồng hoạt động:
// 1. Load Cấp 1 (Categories) từ API
// 2. User chọn Cấp 1 → Trigger API load Cấp 2 (SubCategories)
// 3. User chọn Cấp 2 → Trigger API load Cấp 3 (Items)
// 4. User chọn Cấp 3 → onChange(selectedId)

export function CascadeSelect({ type, onChange, value }: CascadeSelectProps) {
  const [categoryId, setCategoryId] = useState<string>();
  const [subCategoryId, setSubCategoryId] = useState<string>();

  const { data: categories } = useQuery(['categories', type], () => fetchCategories(type));
  const { data: subCategories } = useQuery(
    ['subCategories', categoryId],
    () => fetchSubCategories(type, categoryId!),
    { enabled: !!categoryId }
  );
  const { data: items } = useQuery(
    ['items', subCategoryId],
    () => fetchItems(type, subCategoryId!),
    { enabled: !!subCategoryId }
  );

  return (
    <div className="cascade-select">
      <Select label="Nhóm cha" options={categories} onChange={setCategoryId} />
      <Select label="Nhóm con" options={subCategories} onChange={setSubCategoryId} disabled={!categoryId} />
      <Select label="Chi tiết" options={items} onChange={onChange} disabled={!subCategoryId} />
    </div>
  );
}
```

### 3.2. ApprovalTreeBuilder (Drag & Drop)
```tsx
// ApprovalTreeBuilder.tsx
// Dùng React DnD để kéo thả bậc duyệt
// Mỗi bậc = 1 Card chứa: Position, Approver, Limit, ApprovalType, Priority

interface ApprovalStep {
  id: string;
  positionId?: string;
  approverId?: string;
  priority: number;
  limit: number;
  approvalType: 'ANY' | 'ALL';
  beginDate?: string;
  endDate?: string;
}

export function ApprovalTreeBuilder({ approvalTreeId }: Props) {
  const [steps, setSteps] = useState<ApprovalStep[]>([]);
  
  const moveStep = (dragIndex: number, hoverIndex: number) => {
    // Swap priority khi kéo thả
    const updated = [...steps];
    [updated[dragIndex], updated[hoverIndex]] = [updated[hoverIndex], updated[dragIndex]];
    // Recalculate priority
    updated.forEach((step, i) => step.priority = (i + 1) * 100);
    setSteps(updated);
  };

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="tree-builder">
        {steps.map((step, index) => (
          <DraggableCard key={step.id} index={index} step={step} moveStep={moveStep} />
        ))}
        <button onClick={addNewStep}>+ Thêm bậc duyệt</button>
      </div>
    </DndProvider>
  );
}
```

### 3.3. Custom Hooks
```tsx
// useEmployees.ts
export function useEmployees(filters?: { departmentId?: string; active?: boolean }) {
  return useQuery(
    ['employees', filters],
    () => orgApi.getEmployees(filters),
    {
      keepPreviousData: true,     // Giữ data cũ khi chuyển trang
      staleTime: 5 * 60 * 1000,  // Cache 5 phút
    }
  );
}

// useExpenses.ts
export function useExpenseTree() {
  return useQuery(
    ['expense-tree'],
    () => expenseApi.getFullTree(),
    { staleTime: 10 * 60 * 1000 }  // Cache 10 phút (Master Data ít thay đổi)
  );
}
```

---

## 4. FORM VALIDATION (Zod Schema)

```typescript
// schemas/employee.schema.ts
import { z } from 'zod';

export const createEmployeeSchema = z.object({
  employeeCode: z.string().min(1, 'Mã NV bắt buộc').max(255),
  employeeName: z.string().min(1, 'Tên NV bắt buộc').max(500),
  departmentId: z.string().uuid('Chọn phòng ban'),
  email: z.string().email('Email không hợp lệ').optional().or(z.literal('')),
  phoneNumber: z.string().regex(/^[0-9]{10,11}$/, 'SĐT phải 10-11 số').optional().or(z.literal('')),
});
```

---

## 5. RỦI RO FRONTEND
1. ⚠️ **Tree View chậm:** Expense/Product có hàng trăm node → Lazy loading: Chỉ fetch con khi mở rộng node.
2. ⚠️ **Form bị mất dữ liệu:** User đang nhập giữa chừng thì tắt tab → Dùng `localStorage` lưu draft tạm.
3. ⚠️ **Stale Cache:** User A tạo Employee mới, User B không thấy → TanStack Query `refetchOnWindowFocus: true`.
4. 🔴 **XSS Attack:** Input `EmployeeName` chứa script độc → Zod sanitize + React tự escape HTML.
