# Approval: Đặc tả Yêu cầu Nghiệp vụ (BRD)

## 1. Tổng quan Nghiệp vụ
Cổng Phê duyệt Tập trung (Approval Central Inbox) cung cấp không gian làm việc đồng nhất cho các cấp quản lý (Trưởng phòng, Kế toán trưởng, CFO, Giám đốc) để quản lý tất cả các đơn cần duyệt từ mọi phân hệ.

## 2. Các Tính năng Trọng tâm
- **Hộp thư Duyệt tập trung (Inbox):** Gom toàn bộ đề xuất cần duyệt của User từ Payment, Advance, Request, Payroll về 1 màn hình duy nhất.
- **Ủy quyền Phê duyệt (Approval Delegation):** Cho phép người quản lý ủy quyền cho cấp phó duyệt thay khi đi công tác/nghỉ phép trong một khoảng thời gian (`FromDate` -> `ToDate`).
- **Cây Thẩm quyền Duyệt (Approval Tree):** Phân cấp hạn mức duyệt theo chức vụ và phòng ban (`ApprovalTree`, `ApprovalDetail`, `ApprovalPosition`).
