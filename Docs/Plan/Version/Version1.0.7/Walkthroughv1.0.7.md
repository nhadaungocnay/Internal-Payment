# Walkthrough Version 1.0.7: Portal Data Model Enrichment

Cổng thông tin Tự phục vụ của chúng ta giờ đã thực sự "trưởng thành" và sát với thực tế doanh nghiệp!

## Những điểm nâng cấp đáng giá

### 1. Backend Data Model Đa Tầng (Nested)
- Đã bổ sung thành công các Entity quan trọng: `RequestItem` và `PaymentItem`.
- **Phiếu Đề nghị (Request)** & **Phiếu Thanh toán (Payment)**: Giờ đây đã hỗ trợ cấu trúc quan hệ `OneToMany`, cho phép đính kèm một mảng danh sách hàng hóa/chi phí không giới hạn.
- Đã thêm các trường `title` (Tiêu đề), `departmentId` (Phòng ban), và `expectedDate` (Ngày dự kiến hoàn ứng) cho các thực thể.
- API `POST` tại `portal.service.ts` đã được đập đi xây lại để tự động cộng dồn `estimatedPrice` và `actualAmount` từ các Items, giúp tính ra tổng tiền (`totalAmount`) một cách chính xác.

### 2. UI Form Động (Dynamic Form) Cực xịn
- Màn hình `/portal` đã được cập nhật Modal tạo phiếu to hơn (`max-w-3xl`) để chứa nhiều thông tin.
- **Dynamic Input**: Kèm theo nút "+ Thêm dòng", người dùng có thể linh hoạt bổ sung bao nhiêu mặt hàng tùy thích. Tổng tiền ước tính / thực chi được hệ thống reactivate và cập nhật Real-time ngay bên dưới.
- Hiển thị Cột "Tiêu đề" và "Phòng ban" ngay ngoài Bảng Danh sách Phiếu, giúp người dùng theo dõi trực quan hơn.

## Kiểm tra kết quả

> [!TIP]
> Hệ thống Backend đã tự động Sync Table mới vào SQLite.
> Bạn hãy truy cập lại **[http://localhost:3001/portal](http://localhost:3001/portal)**.
> 
> Lần này, khi bấm "+ Đề nghị", bạn sẽ thấy một Form nhập liệu đầy đủ. Hãy thử nhập Tiêu đề, chọn Phòng IT, sau đó thêm 2-3 Hàng hóa (ví dụ: "Laptop Macbook", "Màn hình Dell") kèm đơn giá và lưu lại nhé!
