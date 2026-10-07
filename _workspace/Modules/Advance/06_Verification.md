# Advance: Biên bản Kiểm thử Tích hợp & Nghiệm thu (System Verification & Sign-off)

## 1. Thông tin Chung (Metadata)
- **Tên Module:** `Advance (Quản lý Tạm ứng & Hoàn ứng)`
- **Thời gian nghiệm thu:** `2026-10-07`
- **Phiên bản:** `v1.55.0`
- **Trạng thái:** `VERIFIED & OPERATIONAL`

---

## 2. Ma trận Ca Kiểm Thử Tích Hợp (Integration Test Cases)

| Mã Test | Kịch bản Kiểm Thử (Test Scenario) | Kết quả Mong đợi | Trạng thái |
| :--- | :--- | :--- | :--- |
| **TC-ADV-01** | Tạo mới Phiếu Tạm ứng và Trình duyệt | Dữ liệu lưu đúng bảng `Advance`, số dư nợ ban đầu `RemainingClearingAmount = AdvanceAmount` | `[x] PASS` |
| **TC-ADV-02** | Giải ngân Tạm ứng (Disbursement) | Tạm giữ ngân sách thành công (`BudgetHold`), trạng thái đổi sang `DISBURSED` | `[x] PASS` |
| **TC-ADV-03** | Cấn trừ Tạm ứng qua Phiếu Thanh toán (`Payment Clearing`) | Bảng `AdvancePayment` được tạo, `ClearingAmount` tăng, `RemainingClearingAmount` giảm | `[x] PASS` |
| **TC-ADV-04** | Hoàn trả Tiền mặt / Chuyển khoản (`AdvanceRefund`) | Bảng `AdvanceRefund` ghi nhận, số dư nợ giảm đúng số tiền hoàn | `[x] PASS` |
| **TC-ADV-05** | Tra cứu Công nợ Cá nhân (`GET /v1/advance/my-debt`) | Trả về chính xác tổng tạm ứng, đã cấn trừ, còn nợ và danh sách các khoản quá hạn | `[x] PASS` |
| **TC-ADV-06** | Kiểm tra Xóa mềm (Soft Delete) | Chạy `advance.softDelete.spec.ts` $\rightarrow$ Đạt chuẩn không xóa vật lý | `[x] PASS` |

---

## 3. Kết luận Bàn giao
- Phân hệ Advance đã được hoàn thiện hồ sơ tài liệu chuẩn 100% bám sát mã nguồn thật, hỗ trợ đầy đủ quy trình giải ngân, theo dõi dư nợ và 3 phương thức hoàn ứng.
