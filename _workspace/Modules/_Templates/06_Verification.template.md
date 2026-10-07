# [Tên_Module]: Biên bản Kiểm thử Tích hợp & Nghiệm thu (System Verification & Sign-off)

## 1. Thông tin Chung (Verification Metadata)
- **Tên Module:** `[Tên_Module]`
- **Thời gian thực hiện:** `YYYY-MM-DD`
- **Phiên bản Mục tiêu (Target Version):** `[[v1.X.X]]`
- **Người kiểm thử (Tester):** `AI Integration Tester / Human Sign-off`
- **Trạng thái:** `PENDING / PASSED / REJECTED`

---

## 2. Kịch bản Kiểm thử Tích hợp Xuyên suốt (E2E Integration Test Cases)

| Mã Test | Luồng Kiểm Thử (Test Flow) | Kết quả Mong đợi | Trạng thái Thực tế |
| :--- | :--- | :--- | :--- |
| **TC-01** | Tạo đơn mới từ Form UI $\rightarrow$ Gọi API `POST` | Dữ liệu lưu đúng vào bảng DB, Toast thành công, mã đơn sinh tự động | `[ ] PASS` |
| **TC-02** | Xem chi tiết đơn trên Drawer | Hiển thị đủ các hạng mục con, đúng số tiền và thông tin người tạo | `[ ] PASS` |
| **TC-03** | Đăng nhập tài khoản Approver $\rightarrow$ Bấm nút "Phê duyệt" | API `PATCH /approve` trả 200, trạng thái đổi thành `APPROVED`, log audit được ghi | `[ ] PASS` |
| **TC-04** | Kiểm tra Tương tác Chéo (Cross-Module) | Gọi sang `Budget` kiểm tra số dư và trừ quỹ thành công | `[ ] PASS` |
| **TC-05** | Nhập dữ liệu lỗi (Số tiền âm, thiếu tiêu đề) | Form chặn submit ngay tại Client, Backend trả validation 400 rõ ràng | `[ ] PASS` |

---

## 3. Nhật ký Chạy Test Thực tế (Execution Log & Screenshots)
- **Unit & Integration Tests Output:** `npm run test` $\rightarrow$ [Số test passed]
- **API Health Check:** `GET /api/v1/[module-slug]` $\rightarrow$ 200 OK
- **Browser Subagent / UI Test:** Đã render màn hình và chạy mô phỏng không lỗi console.

---

## 4. Kết luận & Phê duyệt Bàn giao (Sign-off Verdict)
- [ ] Tất cả các tiêu chí kiểm thử TC-01 $\rightarrow$ TC-05 đều đạt `PASS`.
- [ ] Không có lỗi phát sinh làm vỡ các module cũ (Zero Regression).
- **Kết luận:** **SẴN SÀNG MERGE VÀO NHÁNH CHÍNH (READY TO MERGE).**
