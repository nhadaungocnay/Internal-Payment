# TRANSACTION - THIẾT KẾ UX/UI CHI TIẾT

---

## 1. GLOBAL SEARCH BAR (Thanh tìm kiếm toàn cục)
### Layout
- Nằm trên Header, luôn hiển thị trên mọi trang.
- Gõ keyword → Dropdown gợi ý xuất hiện sau 300ms (Debounce).

### Dropdown kết quả
```
┌──────────────────────────────────────────┐
│ 🔍 "laptop"                              │
├──────────────────────────────────────────┤
│ 📋 REQ-00123  Mua laptop cho NV mới      │
│    Tờ trình CAPEX  │  🟢 Approved        │
├──────────────────────────────────────────┤
│ 💳 PAY-00045  Thanh toán laptop Dell      │
│    Thanh toán       │  🟡 Pending         │
├──────────────────────────────────────────┤
│ 📋 REQ-00089  Sửa chữa laptop văn phòng  │
│    Tờ trình OPEX   │  🔴 Rejected        │
├──────────────────────────────────────────┤
│           [Xem tất cả kết quả →]         │
└──────────────────────────────────────────┘
```
- Click vào kết quả → Navigate đến trang chi tiết chứng từ tương ứng.

---

## 2. TRANSACTION TYPE SELECTOR (Modal chọn loại khi Create)
### Layout
```
┌──────────────────────────────────────────┐
│     CHỌN LOẠI TỜ TRÌNH MỚI              │
├──────────────────────────────────────────┤
│                                          │
│  ┌──────────────┐  ┌──────────────┐     │
│  │ 🏢           │  │ 📦           │     │
│  │ Mua sắm      │  │ Mua sắm      │     │
│  │ Tài sản      │  │ Văn phòng    │     │
│  │ (CAPEX)      │  │ phẩm (OPEX)  │     │
│  └──────────────┘  └──────────────┘     │
│                                          │
│  ┌──────────────┐                        │
│  │ ✈️           │                        │
│  │ Yêu cầu      │                        │
│  │ đi công tác  │                        │
│  │ (Travel)     │                        │
│  └──────────────┘                        │
│                                          │
│              [Hủy]                        │
└──────────────────────────────────────────┘
```
- Hiển thị dạng Card Grid. Click Card → Mở form tạo mới với TransactionTypeID đã chọn.

---

## 3. TRANSACTION GRAPH (Đồ thị dòng tiền)
### Layout
- Nằm trên trang chi tiết chứng từ (Tab "Liên kết").
- Visualize đồ thị: Node = Chứng từ, Edge = TransactionLink.
```
[REQ-001: Mua laptop] ──→ [PAY-001: Thanh toán đợt 1]
                       ──→ [PAY-002: Thanh toán đợt 2]
                       ──→ [ADV-001: Tạm ứng mua laptop]
```
- Dùng ReactFlow hoặc D3.js.
- Click Node → Popup chi tiết nhanh.

---

## 4. RỦI RO UX/UI
1. ⚠️ **Dropdown search nhấp nháy:** Mỗi keystroke bắn API → Debounce 300ms + AbortController cancel request cũ.
2. ⚠️ **TransactionType Selector rỗng:** Nếu Admin chưa cấu hình Type cho Category → Hiện thông báo "Chưa có loại giao dịch".
3. ⚠️ **Graph quá phức tạp:** Nếu 1 Request link tới 20 Payment → Tự động layout algorithm (Dagre).
