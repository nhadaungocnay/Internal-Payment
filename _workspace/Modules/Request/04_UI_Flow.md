# Request: Thiết kế Giao diện & Trải nghiệm Người dùng (UI/UX Flow & Views)

## 1. Cấu trúc Component Frontend
```
frontend/src/app/[locale]/(modules)/request/
├── page.tsx                        # Danh sách Đề xuất Mua sắm (Bảng, Bộ lọc, Trạng thái)
├── create/page.tsx                 # Form Tạo mới Đề xuất (Hỗ trợ chọn Mẫu hoặc nhập tự do)
├── [id]/page.tsx                   # Màn hình Chi tiết Đề xuất, So sánh Báo giá & Vết duyệt
└── components/
    ├── RequestItemTable.tsx        # Bảng nhập danh sách hàng hóa/thiết bị cần mua
    ├── RequestTemplateModal.tsx    # Modal chọn Mẫu đề xuất định kỳ
    └── PriceComparisonTab.tsx      # Tab so sánh 3 báo giá của Thu mua
```

---

## 2. Bố cục Màn hình Trọng điểm (Key Wireframes)

### 2.1 Màn hình Danh sách Đề xuất (`/request`)
```
+-----------------------------------------------------------------------------------------------+
| Header: Quản lý Đề xuất Mua sắm                 [ + Tạo Mới ]  [ + Áp dụng Mẫu Định Kỳ ]      |
+-----------------------------------------------------------------------------------------------+
| Filter: [ Trạng thái: Chờ duyệt v ] [ Phòng ban: IT v ] [ Tìm kiếm mã/tiêu đề... ]            |
+-----------------------------------------------------------------------------------------------+
| Mã đề xuất   | Tiêu đề          | Tổng tiền    | Người tạo   | Trạng thái      | Thao tác     |
| REQ-2026-001 | Mua 5 máy tính   | 90,000,000 đ | Nguyễn Văn A| [CHỜ DUYỆT TM]  | [Xem] [Sửa]  |
| REQ-2026-002 | Bản quyền phần mềm| 15,000,000 đ| Trần Thị B  | [ĐÃ DUYỆT CHỦ TRƯƠNG] | [Xem]  |
+-----------------------------------------------------------------------------------------------+
```

### 2.2 Form Tạo Đề xuất Mua sắm (`/request/create`)
- **Bước 1:** Nhập Tiêu đề & Chọn Kỳ ngân sách.
- **Bước 2:** Bảng danh mục sản phẩm (Hỗ trợ gõ autocomplete tìm kiếm mã `Product` hoặc gõ tên mới, nhập số lượng, đơn giá tự động tính thành tiền).
- **Bước 3:** Đính kèm tài liệu mô tả yêu cầu kỹ thuật.

---

## 3. Trải nghiệm Tương tác (UX Highlights)
- **Instant Template Loading:** Bấm chọn "Văn phòng phẩm tháng" $\rightarrow$ Bảng danh sách hàng hóa tự động điền sẵn 10 mặt hàng chuẩn chỉ trong 0.5s.
- **Auto Total Calculation:** Tổng tiền tự động cập nhật thời gian thực khi nhân viên thay đổi số lượng hoặc đơn giá của từng dòng.
