# Hướng dẫn Tạm ứng, Hoàn ứng & Hoàn tiền mặt

## 1. Tạo & Chi Tạm ứng (`Advance` — `/advance`)
1. Nhân viên tạo phiếu Tạm ứng (ví dụ 10tr) và bấm **Submit** (`Available → Payable`).
2. Sau khi duyệt xong, Kế toán xác nhận **Đã chi / Giải ngân**: Tiền chuyển `Payable → Advanced` (ghi nhận nhân viên đang cầm 10tr).

## 2. Hoàn ứng (`Payment Type 2` hoặc `Type 3` bật `AllowAdvanceClearing`)
- **Chi đúng 10tr:** Hệ thống tự đảo ứng `Advanced` (10tr → 0) và chốt `Committed = 10tr`.
- **Chi vượt 12tr:** Khi Submit chỉ giữ thêm **2tr** từ `Available → Payable`; khi duyệt xong chốt `Committed = 12tr`.
- **Chi ít hơn (7tr):** Hoàn ứng chốt `Committed = 7tr`, rổ `Advanced` còn dư **3tr**.

## 3. Hoàn tiền mặt thừa (`AdvanceRefund` — `/advance-refund`)
- Nhân viên nộp lại **3tr** tiền mặt thừa → Kế toán duyệt xong, tiền chuyển `Advanced → Available` (trả lại 3tr vào quỹ khả dụng).
