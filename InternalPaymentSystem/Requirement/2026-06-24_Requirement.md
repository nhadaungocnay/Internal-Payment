# Nhật ký trao đổi (Requirement) - 2026-06-24

## 1. Màn hình Review Import Excel
**Yêu cầu từ người dùng:**
Với chỗ import có thể thêm 1 màn hình review trong đó thể hiện row nào màu đỏ là không import được không và hiển thị thông báo khi import có nhiêu dòng import được nhiêu dòng không?

**Mô tả:**
- Thay vì import trực tiếp và báo lỗi chung chung, hệ thống cần có bước Review trước khi thực sự lưu vào Database.
- Màn hình Review hiển thị danh sách các dòng đọc được từ file Excel.
- Các dòng bị lỗi dữ liệu (ví dụ: thiếu trường bắt buộc, sai định dạng, mã ngoại lệ) sẽ được highlight màu đỏ kèm theo nguyên nhân lỗi.
- Hiển thị tóm tắt: Tổng số dòng, số dòng hợp lệ có thể import, số dòng bị lỗi.
- Có nút xác nhận "Import X dòng hợp lệ" (bỏ qua các dòng lỗi) hoặc yêu cầu người dùng sửa file và upload lại.

## 2. Thảo luận Phase kế tiếp
**Yêu cầu từ người dùng:**
Tạm thời chưa có gì điều chỉnh nữa chúng ta bàn về phase kế tiếp.

**Phân tích từ BA & Architect:**
Dựa trên tiến độ hiện tại trong `task.md`, chúng ta đã hoàn thành Phase 1 (Master Data) cùng các chức năng Import/Export, và đã đi được một chặng đường dài trong Phase 2 (Budget - Quản lý Ngân sách bao gồm Danh sách quỹ, Điều chuyển, Điều chỉnh). 

Các Phase tiếp theo trong lộ trình bao gồm:
1. **Hoàn thiện Phase 2 (Budget):** Xây dựng Core Service khóa bi quan (holdFund, commitFund, adjustFund), API ghi sổ cái (BudgetTransaction) và UI Budget Matrix (Bảng tính ngân sách tổng hợp).
2. **Phase 3 (Transaction):** Xây dựng Core kiến trúc lưu trữ giao dịch (Transaction Abstract Node), Trình tạo mã tự động an toàn (SEQ Generator), và TransactionLink DAG (Sơ đồ liên kết chứng từ dòng tiền).
3. **Phase 4 (Workflow Engine):** Xây dựng động cơ duyệt luồng (kéo thả ReactFlow), máy phát biểu thức điều kiện (Condition Parser), và tích hợp chạy Script hậu kiểm (Post-Functions).
4. **Phase 5 & 6:** Nghiệp vụ Tờ trình (Request) và Tạm ứng/Thanh toán (Advance & Payment).

Xin ý kiến User: Chúng ta sẽ đi sâu vào thiết kế kiến trúc và chốt Requirement cho **Hoàn thiện Phase 2** hay bắt đầu thiết kế **Phase 3 / Phase 4**?

## 3. Hiển thị dữ liệu Sổ cái Ngân sách (BudgetTransaction)
**Yêu cầu từ người dùng:**
- Đưa BudgetTransaction lên menu chính và có bộ lọc (Filter).
- Trong phần phân bổ ngân sách theo kỳ, khi click "Xem" -> Mở ra 1 giao diện chi tiết ghi thông tin của ngân sách đó và kèm theo 1 bảng datagrid chứa các dòng budgettransaction liên quan.

**Giải pháp thiết kế từ BA & Architect:**
Đồng ý hoàn toàn. Dữ liệu BudgetTransaction sẽ được cung cấp dưới 2 góc nhìn:
1. **Sổ cái tổng hợp (Global Ledger):** Nằm độc lập trên Menu chính. Hiển thị toàn bộ giao dịch của tất cả các Quỹ, các Kỳ. Có bộ lọc đa chiều (Lọc theo Quỹ, Kỳ, Ngày, Trạng thái, Phòng ban thực hiện). Phục vụ cho Kế toán tổng hợp kiểm tra dòng tiền chéo.
2. **Sổ phụ chi tiết (Period Ledger):** Nằm bên trong tính năng Phân bổ. Khi xem chi tiết 1 bản ghi Phân bổ (Kỳ + Quỹ), sẽ hiển thị form thông tin tóm tắt (Số tiền cấp, Giữ chỗ, Thực chi, Khả dụng) kèm theo 1 DataGrid chỉ list các giao dịch liên quan đến chính bản ghi phân bổ đó. Phục vụ cho Quản lý quỹ xem nhanh sức khỏe của quỹ.
