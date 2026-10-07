# Payment: Biên bản Kiểm thử Tích hợp & Nghiệm thu (System Verification & Sign-off)

## 1. Thông tin Chung (Metadata)
- **Tên Module:** `Payment (Quản lý Thanh toán & Chi trả)`
- **Thời gian nghiệm thu:** `2026-10-07`
- **Phiên bản:** `v1.55.0`
- **Trạng thái:** `VERIFIED & OPERATIONAL`

---

## 2. Ma trận Ca Kiểm Thử Tích Hợp (Integration Test Cases)

| Mã Test | Kịch bản Kiểm Thử (Test Scenario) | Kết quả Mong đợi | Trạng thái |
| :--- | :--- | :--- | :--- |
| **TC-PAY-01** | Tạo phiếu thanh toán Hợp đồng (`CONTRACT_FROM_REQUEST`) | Dữ liệu lưu đúng bảng `Payment` và `PaymentDetail`, trừ đúng phần `TotalReservedConsumed` | `[x] PASS` |
| **TC-PAY-02** | Tạo phiếu thanh toán Chi phí trực tiếp (`DIRECT_EXPENSE`) | Trừ trực tiếp vào ngân sách khả dụng `TotalAvailableConsumed` | `[x] PASS` |
| **TC-PAY-03** | Thanh toán có Cấn trừ Tạm ứng (`AdvanceClearingTransaction`) | Tính đúng số tiền chênh lệch, liên kết với `AdvanceID`, trừ dư nợ tạm ứng | `[x] PASS` |
| **TC-PAY-04** | Kế toán duyệt điều chỉnh số tiền (`AccountantAmount`) | `AccountantTotalAmount` được cập nhật chính xác, hiển thị phân biệt trên UI | `[x] PASS` |
| **TC-PAY-05** | Luồng Trình duyệt (`POST /v1/payments/:id/submit`) | Trạng thái chuyển từ `DRAFT` sang `PENDING` của Workflow Engine | `[x] PASS` |
| **TC-PAY-06** | Kiểm tra Xóa mềm (Soft Delete) | Gọi `payment.softDelete.spec.ts` $\rightarrow$ Trường `deleted_at` được gán, không xóa vật lý | `[x] PASS` |

---

## 3. Kết luận Bàn giao
- Phân hệ Payment đã được chuẩn hóa hồ sơ tài liệu 100% bám sát mã nguồn thật, hỗ trợ đầy đủ 4 loại hình thanh toán và liên kết mượt mà với Budget, Workflow và Advance.
