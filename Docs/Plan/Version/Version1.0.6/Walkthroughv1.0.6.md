# Walkthrough Module 4: Self-Service Portal

Tuyệt vời! Chặng thứ 4 (Version 1.0.6) của chúng ta đã được hoàn tất thành công.

Dưới đây là tổng kết những chức năng đã được hiện thực hóa cho **Self-Service Portal** dành cho nhân viên:

## Tính năng đã hoàn thành

### 1. Backend (`PortalModule`)
- **API `GET /portal/my-documents`**: Trả về danh sách gộp của tất cả Phiếu Đề nghị (Request), Tạm ứng (Advance) và Thanh toán (Payment) thuộc về nhân viên.
- **API `POST /portal/request`**: Khởi tạo Phiếu Đề nghị mua sắm.
- **API `POST /portal/advance`**: Khởi tạo Phiếu Tạm ứng công tác/mua sắm.
- **API `POST /portal/payment`**: Khởi tạo Phiếu Thanh toán. *(Đặc biệt hỗ trợ flag `isAdvanceClearance` để ghi nhận nghiệp vụ Đối trừ Tạm ứng).*

> [!NOTE]
> Mọi API hiện đang sử dụng `MOCK_USER_ID` giả lập từ Frontend để bypass Authentication, nhằm giúp việc kiểm thử luồng UI diễn ra suôn sẻ nhất.

### 2. Frontend (`/portal`)
- Giao diện **Self-Service Portal** thiết kế đậm chất Premium Dark Mode với hiệu ứng Glassmorphism.
- Bảng "Danh sách Phiếu của tôi" phân loại màu sắc rất rõ ràng cho từng Loại phiếu (Badge) và Trạng thái (DRAFT, PENDING, APPROVED, REJECTED).
- Form Pop-up thân thiện cho phép nhập Số tiền và Lý do khi bấm tạo phiếu mới. Dữ liệu ngay lập tức được gửi xuống Backend, lưu vào SQLite và load lại bảng danh sách tự động.

## Kiểm tra kết quả

> [!TIP]
> Bạn hãy tự mình đóng vai một Nhân viên và trải nghiệm Cổng thông tin tại đây: 
> **[http://localhost:3001/portal](http://localhost:3001/portal)**

Hãy thử tạo một Phiếu Tạm ứng 5.000.000 VNĐ và xem nó xuất hiện trên bảng như thế nào nhé!
