# TRANSACTION - THIẾT KẾ FRONTEND CHI TIẾT (Next.js)

---

## 1. CẤU TRÚC THƯ MỤC
```
src/components/transaction/
  ├── GlobalSearchBar.tsx              ← Thanh search trên Header
  ├── TransactionTypeSelector.tsx      ← Modal chọn loại khi Create
  ├── TransactionGraph.tsx             ← Đồ thị dòng tiền (ReactFlow)
  └── TransactionEventLog.tsx          ← DataGrid Global Event Log

src/hooks/
  ├── useGlobalSearch.ts               ← Debounced search hook
  ├── useTransactionTypes.ts           ← Lấy danh sách loại theo Category
  └── useRelatedTransactions.ts        ← Lấy đồ thị liên kết
```

---

## 2. COMPONENT CHI TIẾT

### 2.1. GlobalSearchBar
```tsx
export function GlobalSearchBar() {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 300);
  const { data, isLoading } = useGlobalSearch(debouncedQuery);
  const router = useRouter();

  return (
    <div className="global-search">
      <input placeholder="Tìm kiếm giao dịch..." value={query}
        onChange={e => setQuery(e.target.value)} />
      {debouncedQuery && (
        <div className="dropdown">
          {isLoading && <Spinner />}
          {data?.map(item => (
            <div key={item.id} className="result-item"
              onClick={() => router.push(`/${item.typeRoute}/${item.ReferenceID}`)}>
              <span className="seq">{item.TransactionSEQ}</span>
              <span className="title">{item.Title}</span>
              <span className="type">{item.TransactionTypeName}</span>
              <StatusBadge status={item.StatusCode} label={item.StatusName} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

### 2.2. TransactionTypeSelector
```tsx
export function TransactionTypeSelector({ categoryCode, onSelect }: Props) {
  const { data: types } = useTransactionTypes(categoryCode);

  return (
    <Modal title="Chọn loại giao dịch">
      <div className="type-grid">
        {types?.map(type => (
          <Card key={type.id} onClick={() => onSelect(type)} className="type-card">
            <Icon name={type.icon || 'document'} />
            <h3>{type.TransactionTypeName}</h3>
          </Card>
        ))}
        {types?.length === 0 && <EmptyState message="Chưa có loại giao dịch nào" />}
      </div>
    </Modal>
  );
}
```

### 2.3. Custom Hooks
```tsx
// useGlobalSearch.ts
export function useGlobalSearch(query: string) {
  return useQuery(
    ['global-search', query],
    () => searchApi.search(query, 10),
    {
      enabled: query.length >= 2,  // Tối thiểu 2 ký tự mới search
      staleTime: 0,                // Luôn fetch mới
      keepPreviousData: true,
    }
  );
}

// useTransactionTypes.ts
export function useTransactionTypes(categoryCode: string) {
  return useQuery(
    ['transaction-types', categoryCode],
    () => transactionApi.getTypes(categoryCode),
    { staleTime: 5 * 60 * 1000 }  // Cache 5 phút
  );
}
```

---

## 3. RỦI RO FRONTEND
1. ⚠️ **Search API quá tải:** Mỗi user gõ → 1 API call. 100 user gõ cùng lúc → 100 calls/giây. Khắc phục: Rate limiting + Caching tầng API Gateway.
2. ⚠️ **TypeSelector render 0 items:** Admin chưa cấu hình → EmptyState component thay vì lỗi trắng.
3. ⚠️ **Graph rendering chậm:** >50 nodes → Dùng ReactFlow với `fitView` + Dagre auto-layout.
