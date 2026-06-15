# Budget Module - Requirements Specification

**Version:** 1.0 (Draft)
**Author:** BA Agent

## 1. Phân tích Cấu trúc Database (V3 & V4)

Hệ thống quản lý Budget hiện tại được thiết kế theo hướng module hóa cao, tách biệt dữ liệu Ngân sách, Kỳ, và Cây phê duyệt.

- **`Period`**: Định nghĩa khung thời gian (Quý 1, Năm 2024).
- **`Budget`**: Danh mục quỹ (ví dụ: Quỹ Marketing, Quỹ Mua sắm Thiết bị).
- **`BudgetPeriod`**: Sự kết hợp giữa `Budget` và `Period`. Đây là nơi giữ thông tin `BudgetAmount` (Được cấp ban đầu) và `BudgetAmountRemaining` (Còn lại).
- **`BudgetApprovalTree`**: Mapping giữa `Budget` và `ApprovalTreeID`. Cực kỳ quan trọng vì nó quyết định loại tờ trình nào (qua Workflow nào) thì được dùng tiền từ quỹ nào.
- **`BudgetTransaction`**: Lưu vết Audit cho từng biến động (+/-) vào ngân sách. Được tham chiếu trực tiếp đến Mã Tờ trình (`ReferenceID`).
- **`BudgetTransfer` / `BudgetChange`**: Hỗ trợ chuyển tiền liên kỳ, liên quỹ và điều chỉnh khẩn cấp.

## 2. Business Rules (Đã chốt)

### 2.1. Logic Giữ chỗ & Trừ tiền (Encumbrance bằng Post-Functions)
Sử dụng mô hình 3 trạng thái cho `BudgetTransaction` nhưng không hardcode, mà tích hợp vào hệ thống Workflow qua các **Post-Functions**:
- **`HOLD` (Giữ chỗ):** Khi Tờ trình chuyển từ Draft sang Pending, kích hoạt Post-Function `Hold_Budget`. V8 Engine sẽ chạy script gọi API làm giảm `BudgetAmountRemaining`.
- **`SPENT` (Đã chi):** Khi Tờ trình chuyển trạng thái sang Done, kích hoạt Post-Function `Spend_Budget`. Hệ thống cập nhật TransactionStatus thành SPENT.
- **`REFUND` (Hoàn tiền):** Khi Tờ trình chuyển sang Cancelled/Rejected, kích hoạt Post-Function `Refund_Budget`. Hệ thống cộng trả lại tiền vào quỹ.

### 2.2. Chính sách Vượt Ngân Sách (Over-budget Policy bằng Rules)
Hành vi vượt ngân sách được định nghĩa linh hoạt ngay trên lưới sơ đồ kéo thả (Workflow Builder) bằng các **Rules (Condition/Validator)**:
- **Chặn cứng (Hard Limit):** Gắn một `Validator` (`Check_Sufficient_Budget`) vào dây nối (Transition). V8 Engine kiểm tra nếu số tiền vượt quỹ sẽ throw Error làm fail tiến trình, chặn Submit.
- **Đổi luồng duyệt (Workflow Route):** Tạo 2 dây nối song song từ trạng thái Draft. Gắn `Condition` (`Is_Budget_Sufficient` hoặc `Is_Budget_Over`). Tùy điều kiện đủ tiền hay không, UI sẽ hiển thị nút Submit tương ứng để đẩy phiếu vào luồng thông thường hoặc luồng đặc biệt (Trình giám đốc).
- **Cảnh báo (Soft Warn):** Tương tự đổi luồng, nhưng gắn thêm `Post-Function` gửi Email thông báo.

### 2.3. Khóa sổ cuối kỳ (Period Freezing)
- Các `BudgetPeriod` có `EndDate` nhỏ hơn ngày hiện tại sẽ bị **khóa tạm thời (Đóng băng)**, không hiển thị trên giao diện tạo Giao dịch mới.
- Số dư (`BudgetAmountRemaining`) được giữ nguyên, không tự động cộng dồn (Rollover).
- Quản lý ngân sách có quyền "mở khóa" bằng cách cập nhật lại `EndDate` lớn hơn hoặc bằng ngày hiện tại.

## 3. Thiết kế Giao diện (UI/UX)

### 3.1. CFO Budget Dashboard
Đây là màn hình tổng quan dành cho Ban Giám đốc và Quản lý Tài chính, tập trung vào khả năng cảnh báo và độ thanh khoản. Giao diện ưu tiên dạng Dark Mode Premium, sử dụng Biểu đồ trực quan.

**A. Bộ lọc Nâng cao (Advanced Filters):**
Cho phép CFO cắt/thái (slice & dice) dữ liệu ngân sách theo nhiều chiều:
- **Kỳ (Period):** Lọc theo các kỳ ngân sách (Q1, Năm 2024...).
- **Bộ phận / Phòng ban (Department):** Lọc ngân sách theo cơ cấu tổ chức.
- **Cây phê duyệt (Approval Tree):** Lọc theo các luồng quy trình (ví dụ: Quy trình Marketing, Quy trình Mua sắm TSCD).
- **Trạng thái Quỹ:** [Đang hoạt động] / [Đã khóa sổ].

**B. Chỉ số Sinh tử (Top-level Metrics):**
Hiển thị bằng các thẻ (Card) lớn:
1. **Tổng Ngân sách (Total Budget):** Tổng tiền được cấp.
2. **Thực chi (Actual Spent):** Tiền của các tờ trình đã Done.
3. **Đang cam kết (Hold / Pending):** RẤT QUAN TRỌNG. Tiền đang nằm chờ duyệt trong các tờ trình.
4. **Khả dụng thực tế (Real Remaining):** = Tổng - (Thực chi + Đang cam kết).

**C. Cảnh báo & Trực quan hóa (Alerts & Charts):**
- **Báo động đỏ (Critical Budgets):** Danh sách các quỹ có Burn Rate (tốc độ tiêu) > 85%, hoặc cạn quỹ.
- **Biểu đồ Phân bổ (Donut Chart):** Tỉ trọng ngân sách đổ vào các Cây phê duyệt/Phòng ban.
- **Biểu đồ Tốc độ tiêu hao (Burn-down Chart):** Line chart dự báo ngày cạn quỹ.
- **Khu vực Duyệt nhanh:** Danh sách các Tờ trình xin Tăng/Chuyển quỹ đang chờ chữ ký của CFO.

### 3.2. Màn hình Thiết lập & Phân bổ (Master Data & Allocation)
Khối chức năng dành cho Admin/Kế toán trưởng để setup đầu kỳ, được chia thành các Tab:
- **Tab 1: Quản lý Kỳ (Periods) & Danh mục Quỹ (Budgets):** Giao diện Data Table tiêu chuẩn (thêm/sửa/xóa).
- **Tab 2: Bảng phân bổ Ngân sách (Budget Allocation Matrix):** Sử dụng giao diện dạng **Spreadsheet (Lưới nhập liệu Excel)** với các tính năng:
  - **Cấu trúc:** Hàng dọc (Rows) là Danh sách Ngân sách (từ bảng `Budget`), hàng ngang (Columns) là Các Kỳ (từ bảng `Period`). Ô giao cắt là Số tiền cấp phát lưu vào `BudgetPeriod`.
  - **Export Template:** Admin chọn các Kỳ muốn cấp tiền, hệ thống xuất file Excel mẫu với các dòng Ngân sách và các cột Kỳ tương ứng, điền sẵn số tiền hiện có. Kế toán tải về và nhập liệu offline.
  - **Import Data (Quy tắc cập nhật):**
    - Nếu `BudgetPeriod` chưa phát sinh giao dịch nào (chưa có dữ liệu trong `BudgetTransaction`): **Cập nhật đè (Overwrite)** trực tiếp số tiền.
    - Nếu `BudgetPeriod` đã phát sinh giao dịch (ngân sách đang hoạt động): **KHÔNG ĐƯỢC GHI ĐÈ**. Hệ thống tự động tạo 1 giao dịch vào bảng `BudgetChange` với `TransactionTypeName` là *"Điều chỉnh kế hoạch"* để ghi nhận khoản chênh lệch.
- **Tab 3: Gắn Cây phê duyệt (Approval Binding):** Giao diện Dual Listbox hoặc Drag & Drop để map một Quỹ với một Cây phê duyệt cụ thể.

### 3.3. Màn hình Vận hành & Truy vết (Operations & Audit)
- **Sổ cái Giao dịch (Transaction Log / Audit):** Bảng dữ liệu siêu chi tiết ghi nhận mọi dòng chảy tiền tệ (+/-), hiển thị Trạng thái (HOLD / SPENT / REFUND) và Mã Tờ trình tham chiếu (`ReferenceID`).
- **Màn hình Tăng/Giảm (Change) & Điều chuyển (Transfer):** Form nhập liệu nhanh dạng thẻ (Drawer) trượt ra từ bên phải màn hình. Cho phép chọn Quỹ nguồn, Quỹ đích, số tiền và lý do. *(Lưu ý: Tùy thuộc vào quyết định của doanh nghiệp, thao tác này có thể lưu trực tiếp hoặc sinh ra một Workflow phê duyệt riêng).*
