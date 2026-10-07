# Request: Biên bản Kiểm thử Tích hợp & Nghiệm thu (System Verification & Sign-off)

## 1. Thông tin Chung (Metadata)
- **Tên Module:** `Request (Quản lý Đề xuất & Yêu cầu Mua sắm)`
- **Thời gian nghiệm thu:** `2026-10-07`
- **Phiên bản:** `v1.55.0`
- **Trạng thái:** `VERIFIED & OPERATIONAL`

---

## 2. Ma trận Ca Kiểm Thử Tích Hợp (Integration Test Cases)

| Mã Test | Kịch bản Kiểm Thử (Test Scenario) | Kết quả Mong đợi | Trạng thái |
| :--- | :--- | :--- | :--- |
| **TC-REQ-01** | Tạo đề xuất mua sắm mới có danh sách `Details` | Lưu đúng bảng `Request` và `RequestDetail`, tính đúng `TotalAmount` | `[x] PASS` |
| **TC-REQ-02** | Trình duyệt đề xuất (`POST /v1/requests/:id/submit`) | Khởi tạo State Machine thành công, chuyển sang `PENDING_APPROVAL` | `[x] PASS` |
| **TC-REQ-03** | Tạm giữ Ngân sách khi Duyệt (`Budget Reservation`) | Ngân sách phòng ban tăng `TotalReserved`, không bị chi đè | `[x] PASS` |
| **TC-REQ-04** | Kế thừa dữ liệu sang phiếu thanh toán (`Payment`) | Module Payment đọc được `RequestID` và nạp tự động số tiền đã duyệt | `[x] PASS` |
| **TC-REQ-05** | Tạo đề xuất từ Mẫu định kỳ (`RequestTemplate`) | Danh mục hàng hóa và đơn giá định mức được điền chính xác | `[x] PASS` |
| **TC-REQ-06** | Kiểm tra Xóa mềm (Soft Delete) | Chạy `request.softDelete.spec.ts` $\rightarrow$ Đạt chuẩn không xóa vật lý | `[x] PASS` |

---

## 3. Kết luận Bàn giao
- Phân hệ Request đã được chuẩn hóa hồ sơ tài liệu 100% bám sát mã nguồn thật, tích hợp mượt mà với Product, Budget, Workflow và Payment.
