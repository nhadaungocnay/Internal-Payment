# YÊU CẦU CHI TIẾT PHASE 2: MODULE BUDGET (NGÂN SÁCH)
*Author: Business Analyst Persona*
*Dự án: Internal Payment System (New Version)*

## 1. TỔNG QUAN MODULE
Quản trị ngân sách là "trái tim" kiểm soát tài chính của dự án. Module này không chỉ quản lý việc thiết lập hạn mức tiền cho từng phòng ban theo kỳ, mà cốt lõi là kiểm soát luồng giao dịch (Encumbrance Accounting) ở trạng thái thời gian thực.
Mục tiêu là tự động hóa quá trình giữ chỗ (Reserve) khi tạo tờ trình và trừ quỹ (Commit) khi thanh toán, đảm bảo không một khoản chi nào có thể vượt quỹ mà không được kiểm soát.

---

## 2. PHÂN TÍCH YÊU CẦU CHỨC NĂNG (FUNCTIONAL REQUIREMENTS)

### 2.1. Quản lý Khung thời gian và Quỹ (Period & Budget)
**1. Mô tả:**
- `Period`: Định nghĩa khoảng thời gian cấp ngân sách. Quý, Tháng, Năm (VD: "Quý 1/2026", `startDate` = 01/01/2026, `endDate` = 31/03/2026).

- `Budget`: Định nghĩa danh mục túi tiền, được gán cứng cho một phòng ban cụ thể (`DepartmentId`). Ví dụ: Quỹ Marketing của phòng Marketing, Quỹ Mua sắm của phòng IT.

**2. Ma trận phân bổ ngân sách (Budget Allocation Matrix):**
Sự giao thoa giữa 1 `Period` và 1 `Budget` tạo ra bản ghi `BudgetPeriod` (Ngân sách theo kỳ).
- **Trường dữ liệu:** `allocatedAmount` (Số tiền ban đầu), `usedAmount` (Số tiền đã tiêu hoặc đang bị giữ chỗ). Khả dụng thực tế = `allocatedAmount - usedAmount`.
- **Nghiệp vụ Import (Nhập từ Excel):** CFO nhập ngân sách đầu kỳ bằng file Excel. Hệ thống quét qua:
  - Nếu `BudgetPeriod` chưa phát sinh tờ trình nào: Cho phép GHI ĐÈ `allocatedAmount`.
  - Nếu `BudgetPeriod` đã phát sinh tờ trình (tức là đã chạy thực tế): NGHIÊM CẤM GHI ĐÈ. Backend tự động sinh ra một bản ghi trong bảng `BudgetChange` (Điều chỉnh) để cộng/trừ phần chênh lệch. Đây là tính năng Audit siêu quan trọng.

### 2.2. Xử lý Vượt Ngân Sách & Đóng băng kỳ (Over-budget & Freezing)
**1. Khóa sổ cuối kỳ (Period Freezing):**
- Khi `endDate` của một `Period` trôi qua, kỳ ngân sách đó bị "Khóa" (Frozen).
- Các Tờ trình mới không được phép chọn `BudgetPeriod` đã bị khóa. Số dư khả dụng không tự động cộng dồn sang quý sau mà phải do sự can thiệp của Quản lý Tài chính (qua `BudgetTransfer`).

**2. Chính sách Vượt Ngân sách (Soft & Hard Limits):**
Việc kiểm soát được giao cho Workflow Engine thông qua Validators:
- **Ngăn chặn (Hard Limit):** Tờ trình vượt ngân sách khả dụng sẽ bị API báo lỗi HTTP 422 Unprocessable Entity khi nhấn nút "Trình duyệt".( Tự Transition Cancel và hiển thị popup thông báo Vượt Ngân Sách )
- **Chuyển tuyến (Workflow Route):** Cho phép vượt ngân sách, nhưng API của Backend sẽ check: `if (totalAmount > availableBudget)` -> Tự động đổi cờ `RequireCfoApproval = true` để đá Tờ trình sang luồng duyệt đặc biệt (Cần Giám đốc Tài chính ký thay vì chỉ Trưởng phòng).

### 2.3. Vòng đời Giao dịch Ngân sách (Encumbrance Lifecycle)
Giao tiếp liên module (Cross-module) là bài toán cốt lõi. Bảng `BudgetTransaction` lưu giữ lịch sử biến động. Nó có 3 trạng thái:
- **HOLD (Giữ chỗ):** Khi Tờ trình Request/Advance/Payment được "Submit" (Trình duyệt). Tiền chưa ra khỏi túi công ty, nhưng nó bị "đóng băng" để người khác không thể xài chung phần ngân sách đó. `usedAmount` tăng lên.
- **COMMITTED (Đã chi):** Khi Tờ trình hoàn thành (Approved + Kế toán đã thanh toán). Trạng thái HOLD chuyển thành COMMITTED. Không làm thay đổi `usedAmount` vì nó đã tính từ lúc HOLD.
- **CANCELLED (Hủy / Hoàn tiền):** Khi Tờ trình bị Rejected (Từ chối). Hệ thống tự động hủy khoản HOLD, trừ `usedAmount` trả lại tiền cho quỹ.

*Lưu ý: Mọi giao dịch này phải sử dụng Database Transaction (ACID) của TypeORM. Nếu việc tạo BudgetTransaction thất bại, Tờ trình cũng không được phép chuyển trạng thái.*

### 2.4. Điều chuyển & Tăng/Giảm khẩn cấp (Transfer & Change)
- Bảng `BudgetTransfer`: Hỗ trợ luân chuyển tiền từ `BudgetPeriod` A (nguồn) sang `BudgetPeriod` B (đích). Quá trình này đòi hỏi 2 transaction sinh ra đồng thời: -1 khoản ở nguồn, +1 khoản ở đích.
- Yêu cầu UI: Có màn hình riêng cho CFO thực hiện thao tác kéo/thả điều chuyển hoặc tạo phiếu xin điều chuyển quỹ.

---

## 3. THIẾT KẾ UX/UI (NON-DYNAMIC VIEWS)

**1. CFO Budget Dashboard (Bảng điều khiển Giám đốc Tài chính):**
- **UI Metrics:** Thẻ (Cards) hiển thị: Tổng ngân sách cấp, Tổng thực chi, Tổng đang giữ chỗ (HOLD - cực quan trọng), Tổng khả dụng.
- **Cảnh báo Đỏ (Alerts):** Bảng danh sách các Quỹ có tốc độ tiêu hao (Burn Rate) > 85%. Giao diện làm nổi bật các dòng này bằng màu Đỏ nhạt.
- **Biểu đồ (Charts):** Sử dụng thư viện Recharts hoặc Chart.js để vẽ biểu đồ Donut (Tỉ trọng quỹ theo phòng ban) và biểu đồ cột (Thực chi so với Kế hoạch).

**2. Form Cấp phát & Điều chuyển:**
- Dạng bảng Spreadsheet Grid (có thể xài component như Handsontable hoặc AG Grid) để User nhập số tiền hàng loạt cho nhiều phòng ban trong 1 quý một cách nhanh chóng, giống như xài Excel.

## 4. API ENDPOINTS CHÍNH

**Period & Budget Base:**
- `GET /api/v1/budgets/periods`
- `GET /api/v1/budgets/allocation-matrix` (Trả về dữ liệu grid cross-tab giữa Budget và Period)
- `POST /api/v1/budgets/allocation` (API nhận mảng JSON lớn để Import/Cấp ngân sách hàng loạt)

**Transaction & Checking:**
- `GET /api/v1/budgets/check-availability?budgetId=123&amount=5000000` (API dùng trên Frontend form để validate realtime ngay khi User gõ số tiền, hiện cảnh báo xanh/đỏ).
- `POST /api/v1/budgets/reserve` (Internal API - Gọi bởi Module Request/Payment)
- `POST /api/v1/budgets/commit` (Internal API)
- `POST /api/v1/budgets/cancel` (Internal API)

**Transfer:**
- `POST /api/v1/budgets/transfer` (Nhận body `{ fromBudgetId, toBudgetId, amount, reason }`).
