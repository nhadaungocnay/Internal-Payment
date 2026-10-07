# Payment: Thiết kế Giao diện & Trải nghiệm Người dùng (UI/UX Flow & Components)

## 1. Cấu trúc Component Frontend
```
frontend/src/features/payment/
├── PaymentDashboard.tsx            # Dashboard tổng hợp quản lý thanh toán
├── PaymentCreateForm.tsx           # Form tạo mới / chỉnh sửa phiếu thanh toán
├── components/
│   ├── PaymentListTab.tsx          # Danh sách phiếu thanh toán, bộ lọc đa chiều
│   ├── PaymentProfileTab.tsx       # Quản lý hồ sơ hợp đồng & tiến độ thanh toán
│   ├── PaymentDetailDrawer.tsx     # Drawer xem chi tiết chứng từ & luồng duyệt
│   └── AdvanceClearingSection.tsx  # Cụm UI chọn phiếu tạm ứng cần cấn trừ
└── hooks/
    ├── usePaymentList.ts           # Hook fetch danh sách và phân trang
    └── usePaymentActions.ts        # Hook thực thi Create, Update, Submit
```

---

## 2. Bố cục Giao diện Trọng điểm (Key Wireframes)

### 2.1 Màn hình Danh sách Thanh toán (`PaymentListTab`)
```
+-----------------------------------------------------------------------------------------------+
| Header: Quản lý Thanh toán                      [ + Tạo Đề Nghị ]  [ Xuất Excel ]             |
+-----------------------------------------------------------------------------------------------+
| Filter: [ Loại: CONTRACT_FROM_REQUEST v ] [ Trạng thái: Tất cả v ] [ Ngày: Tháng này v ]     |
+-----------------------------------------------------------------------------------------------+
| Mã đơn       | Tiêu đề          | Loại hình  | Đề nghị (NV)  | Duyệt (KT)    | Trạng thái     |
| PAY-2026-001 | Tiền thuê VP Q4  | Hợp đồng   | 50,000,000 đ  | 50,000,000 đ  | [CHỜ DUYỆT KT] |
| PAY-2026-002 | Mua màn hình Dev | Đơn lẻ     | 12,000,000 đ  | 11,500,000 đ  | [ĐÃ CHI TIỀN]  |
+-----------------------------------------------------------------------------------------------+
```

### 2.2 Form Tạo Đề nghị Thanh toán (`PaymentCreateForm`)
- **Bước 1 (Thông tin chung):** Nhập Tiêu đề, Chọn `PaymentType`, Chọn Kỳ ngân sách (`BudgetPeriod`), Chọn ngày chi dự kiến.
- **Bước 2 (Chi tiết chi phí):** Bảng động thêm nhiều dòng chi phí (chọn mã `Expense`, nhập mô tả, số tiền `EmployeeAmount`).
- **Bước 3 (Cấn trừ tạm ứng):** Tích chọn "Cấn trừ tạm ứng" $\rightarrow$ Chọn phiếu tạm ứng còn dư nợ $\rightarrow$ Hệ thống tự tính số tiền thực nhận/thực nộp.
- **Bước 4 (Upload chứng từ):** Kéo thả hóa đơn VAT / Hợp đồng đính kèm.

---

## 3. Trải nghiệm Tương tác (UX Highlights)
- **Tự động Cân bằng Nguồn vốn:** Hiển thị thời gian thực số tiền lấy từ phần giữ trước (`AmountFromReserved`) và phần khả dụng (`AmountFromAvailable`).
- **Validation Client-side:** Ngăn chặn nhập số tiền âm, tự động cảnh báo nếu tổng tiền chi tiết không khớp với tổng tiền phiếu.
