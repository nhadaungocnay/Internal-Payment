# Advance: Thiết kế Giao diện & Trải nghiệm Người dùng (UI/UX Flow & Views)

## 1. Cấu trúc Component Frontend
```
frontend/src/
├── app/[locale]/(modules)/advance/         # Màn hình Danh sách & Quản lý Tạm ứng
├── app/[locale]/(modules)/advance-refund/  # Màn hình Quản lý Phiếu Hoàn ứng
└── features/
    ├── advance-refund/
    │   └── AdvanceRefundCreateForm.tsx     # Form tạo phiếu hoàn trả tiền mặt/bank
    └── payment/components/fields/
        └── AdvanceClearingFields.tsx       # Component cấn trừ tạm ứng nhúng trong Payment
```

---

## 2. Bố cục Màn hình Trọng điểm (Key Wireframes)

### 2.1 Dashboard Quản lý Tạm ứng (`/advance`)
```
+-----------------------------------------------------------------------------------------------+
| Header: Quản lý Tạm ứng                         [ + Xin Tạm Ứng ]  [ + Hoàn Ứng Tiền Thừa ]  |
+-----------------------------------------------------------------------------------------------+
| Thẻ Tóm tắt Dư nợ Cá nhân:                                                                    |
| [ Tổng Tạm ứng: 30,000,000 đ ]  [ Đã Hoàn ứng: 10,000,000 đ ]  [ Dư Nợ Còn Lại: 20,000,000 đ] |
| Cảnh báo: [ 1 Khoản tạm ứng ĐÃ QUÁ HẠN HOÀN ỨNG! Vui lòng nộp chứng từ trước 15/10 ]        |
+-----------------------------------------------------------------------------------------------+
| Filter: [ Trạng thái: Đang nợ v ] [ Quá hạn: Tất cả v ] [ Tìm kiếm mã/tiêu đề... ]           |
+-----------------------------------------------------------------------------------------------+
| Mã đơn       | Tiêu đề          | Tạm ứng ban đầu| Đã cấn trừ    | Còn nợ        | Hạn hoàn   |
| ADV-2026-001 | Công tác Hà Nội  | 15,000,000 đ   |  5,000,000 đ  | 10,000,000 đ  | 30/10/2026 |
| ADV-2026-002 | Mua linh kiện    | 10,000,000 đ   | 10,000,000 đ  |          0 đ  | [ĐÃ XONG]  |
+-----------------------------------------------------------------------------------------------+
```

### 2.2 Form Tạo Phiếu Tạm Ứng (`AdvanceCreateModal`)
- Nhập Tiêu đề & Diễn giải mục đích công tác.
- Nhập Số tiền tạm ứng (`AdvanceAmount`).
- Chọn Kỳ ngân sách (`BudgetPeriod`) & Hạn hoàn ứng dự kiến (`ExpectedClearingDate`).
- Hệ thống tự động kiểm tra cảnh báo nếu nhân viên đang có nợ tạm ứng cũ.

---

## 3. Trải nghiệm Tương tác (UX Highlights)
- **Debt Health Indicator:** Huy hiệu cảnh báo màu đỏ chớp nháy khi nhân viên có khoản tạm ứng quá hạn.
- **Auto Debt Clearing in Payment:** Khi tạo phiếu thanh toán, hệ thống tự động gợi ý các phiếu tạm ứng chưa hoàn để nhân viên chọn cấn trừ chỉ bằng 1 cú click chuột.
