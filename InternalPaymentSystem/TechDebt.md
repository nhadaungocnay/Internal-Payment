# Sổ Ghi Nhận Nợ Kỹ Thuật (Technical Debt & Backlog)

Đây là nơi lưu trữ các vấn đề được phát hiện trong quá trình kiểm tra và phát triển nhưng **tạm thời bị bỏ qua** do thiếu yêu cầu nghiệp vụ rõ ràng, hoặc cần thiết kế hệ thống lớn hơn. Các vấn đề này cần được ưu tiên xem xét trong các bản cập nhật sắp tới.

## Danh sách Nợ Kỹ Thuật (Security)

### M-03: Thiếu hệ thống phân quyền Role-Based Access Control (RBAC) cho Controller
- **Phát hiện:** Ngày 16/07/2026 (OWASP Top 10 Audit)
- **Mô tả:** Mọi tài khoản sau khi đăng nhập (có Token JWT hợp lệ) đều có thể truy cập vào hầu hết các Controller nhạy cảm (như phê duyệt ngân sách, chỉnh sửa workflow, tìm kiếm tập trung, v.v.) mà không bị kiểm tra quyền hạn (Role).
- **Trạng thái hiện tại:** Đã triển khai tính năng xác thực (Authentication - JWT Guard) nhưng chưa triển khai cấp phép truy cập chi tiết (Authorization - Roles Guard).
- **Nguyên nhân hoãn:** Chưa có tài liệu thiết kế (Role Matrix) quy định cụ thể Role nào (Admin, User, Approver, Manager...) được quyền thực thi hành động nào trên từng endpoint.
- **Hành động đề xuất (Next steps):** 
  1. Yêu cầu BA (Business Analyst) cung cấp ma trận phân quyền.
  2. Bổ sung `@UseGuards(RolesGuard)` và `@Roles(...)` cho tất cả các Controller quản trị và nghiệp vụ.
  3. Bổ sung logic lấy Role từ User và kiểm tra Role trong `RolesGuard`.
