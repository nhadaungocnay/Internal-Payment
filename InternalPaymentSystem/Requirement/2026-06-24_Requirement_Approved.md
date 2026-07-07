# Yêu cầu đã duyệt (Approved Requirement) - 2026-06-24

## 1. Màn hình Review Import Excel
**Yêu cầu từ người dùng:**
Với chỗ import có thể thêm 1 màn hình review trong đó thể hiện row nào màu đỏ là không import được không và hiển thị thông báo khi import có nhiêu dòng import được nhiêu dòng không?

**Mô tả:**
- Thay vì import trực tiếp và báo lỗi chung chung, hệ thống cần có bước Review trước khi thực sự lưu vào Database.
- Màn hình Review hiển thị danh sách các dòng đọc được từ file Excel.
- Các dòng bị lỗi dữ liệu (ví dụ: thiếu trường bắt buộc, sai định dạng, mã ngoại lệ) sẽ được highlight màu đỏ kèm theo nguyên nhân lỗi.
- Hiển thị tóm tắt: Tổng số dòng, số dòng hợp lệ có thể import, số dòng bị lỗi.
- Có nút xác nhận "Import X dòng hợp lệ" (bỏ qua các dòng lỗi) hoặc yêu cầu người dùng sửa file và upload lại.
