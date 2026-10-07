# Expense: Đặc tả Yêu cầu Nghiệp vụ (BRD - Business Requirements Document)

## 1. Tổng quan Nghiệp vụ (Business Overview)
- **Mục tiêu module:** Quản lý toàn bộ danh mục tài khoản chi phí (Chart of Accounts / Expense Codes), trung tâm chi phí (Cost Centers), hạn mức định mức chi tiêu theo chức danh/phòng ban, và phân bổ chi phí phục vụ hạch toán kế toán quản trị.
- **Phạm vi áp dụng:** Dùng làm danh mục chuẩn (Master Data) bắt buộc cho tất cả các giao dịch phát sinh chi tiêu tại `Payment`, `Advance`, `Request`, `Budget`.
- **Chủ sở hữu nghiệp vụ:** Kế toán trưởng, Kế toán tổng hợp.

---

## 2. Các Tác nhân & Quyền hạn (Actors & Permissions)
| Tác nhân | Vai trò trong hệ thống | Quyền hạn chính |
| :--- | :--- | :--- |
| **Kế toán trưởng / Admin** | Quản trị danh mục | Tạo mới, kích hoạt, khóa mã chi phí, thiết lập hạn mức định mức |
| **Nhân viên / Requester** | Người sử dụng | Tra cứu và chọn đúng mã chi phí khi lập đề nghị thanh toán/tạm ứng |
| **Kiểm toán nội bộ** | Giám sát & Báo cáo | Xem báo cáo phân tích chi phí theo từng khoản mục và phòng ban |

---

## 3. Quy tắc Nghiệp vụ Cốt lõi (Business Rules)
1. **BR-EXP-01 (Mã Tài khoản Kế toán Chuẩn):** Mỗi mã chi phí (`ExpenseCode`) phải ánh xạ tương ứng với một tài khoản kế toán hợp lệ (Ví dụ: `6421` - Chi phí bán hàng, `6422` - Chi phí quản lý doanh nghiệp, `6427` - Chi phí dịch vụ mua ngoài).
2. **BR-EXP-02 (Không xóa vật lý khi đã phát sinh giao dịch):** Mã chi phí đã được sử dụng trong các phiếu Payment hoặc Budget chỉ được phép chuyển trạng thái `INACTIVE`, tuyệt đối không được xóa vật lý để bảo toàn dữ liệu báo cáo tài chính.
