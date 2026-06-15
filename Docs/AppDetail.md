# Thiết kế Chi tiết Hệ thống Quản lý Ngân sách & Thanh toán (AppDetail)

Tài liệu này mô tả chi tiết cách thức hoạt động của các module cốt lõi trong hệ thống Web Application Quản lý Ngân sách, Mua sắm và Thanh toán nội bộ, dựa trên thiết kế cơ sở dữ liệu `Budget_V3.ndm2`.

---

## 1. Tổng quan Kiến trúc Module

Hệ thống được thiết kế theo hướng **Data-Driven Workflow** (Quy trình dẫn dắt bởi dữ liệu), đảm bảo tính linh hoạt và ít phụ thuộc vào hardcode. Hệ thống phục vụ 3 nhóm người dùng chính:
- **Nhân viên (User):** Tạo yêu cầu mua sắm, đề nghị tạm ứng, thanh toán.
- **Quản lý (Manager/Director):** Phê duyệt theo hạn mức.
- **Kế toán (Finance/Accountant):** Kiểm soát ngân sách, duyệt chứng từ hợp lệ, chi tiền.

---

## 2. Chi tiết Hoạt động của Từng Module

### 2.1. Module Quản lý Ngân sách (Budget Management)
**Mục tiêu:** Kiểm soát định mức chi tiêu của từng phòng ban, đảm bảo không vượt trần (Zero Over-budgeting).
**Cách hoạt động:**
- **Khởi tạo ngân sách:** Kế toán tạo các `Period` (Kỳ - ví dụ: Quý 1/2026), cấu hình `BudgetPeriod` và cấp một số tiền `BudgetAmount` cho từng phòng ban hoặc hạng mục chi phí.
- **Cơ chế Giữ chỗ (Fund Reservation):**
  - Khi một luồng chi (Mua sắm, Tạm ứng, Thanh toán) được khởi tạo, hệ thống ngay lập tức tạo một `BudgetTransaction` với `Status = 'Pending'`, `Calculation = '-'`.
  - Khoản tiền này bị "giữ chỗ" (Lock), khiến số dư ngân sách khả dụng giảm xuống. Các phiếu tạo sau nếu làm ngân sách âm sẽ bị hệ thống chặn lại ngay lập tức.
- **Cơ chế Thực trừ / Hoàn trả:**
  - Nếu phiếu được duyệt và kế toán chi tiền: `BudgetTransaction` chuyển thành `'Committed'`. Ngân sách chính thức bị trừ.
  - Nếu phiếu bị từ chối/hủy: `BudgetTransaction` chuyển thành `'Cancelled'`, trả lại khoảng ngân sách khả dụng.
- **Điều chỉnh:** Hỗ trợ lệnh luân chuyển (`BudgetTransfer`) hoặc thay đổi ngân sách (`BudgetChange`) nếu có sự phê duyệt đặc biệt từ Giám đốc.

### 2.2. Module Yêu cầu Mua sắm (Procurement Request)
**Mục tiêu:** Quản lý nhu cầu vật tư, trang thiết bị của các bộ phận.
**Cách hoạt động:**
- Nhân viên tạo `Request` dựa trên các mẫu có sẵn (`RequestTemplate`).
- Nhập chi tiết hàng hóa (`RequestDetail`, `Product`).
- Phiếu mua sắm sẽ link với Module Ngân sách để "giữ chỗ".
- Phiếu chạy qua Module Phê duyệt.
- Khi được duyệt, nó sẽ trở thành cơ sở để phòng Mua hàng tạo Đơn hàng (`Purchase`) và sau đó làm Đề nghị thanh toán.

### 2.3. Module Thanh toán & Tạm ứng (Payment & Advance) - *Core*
**Mục tiêu:** Quản lý dòng tiền mặt nội bộ, phi giấy tờ (Paperless).
**Cách hoạt động:**
- **Tạm ứng (`Advance`):** Nhân viên làm phiếu xin ứng tiền. Đính kèm Kế hoạch/Báo giá (`AttachmentUrls`). Phiếu giữ chỗ ngân sách, đi qua luồng duyệt. Khi kế toán chi, nhân viên nhận tiền.
- **Thanh toán trực tiếp (`Payment`):** Chi trả ngay cho nhà cung cấp khi có hóa đơn.
- **Thanh toán Đối trừ hoàn ứng (Advance Clearance):** 
  - Sau sự kiện, nhân viên tạo `Payment`, tick vào `IsAdvanceClearance = 1` và chọn Phiếu Tạm ứng trước đó.
  - Hệ thống so sánh:
    - Nếu *Thực chi > Tạm ứng:* Sinh thêm 1 dòng `BudgetTransaction` trừ ngân sách phần chênh. Kế toán chi trả thêm tiền cho nhân viên.
    - Nếu *Thực chi < Tạm ứng:* Nhân viên chuyển khoản trả lại công ty. Sinh 1 dòng `BudgetTransaction` (`Calculation = '+'`) hoàn lại phần tiền thừa vào ngân sách. Cập nhật `ClearanceStatus = 'Cleared'`.

### 2.4. Module Phê duyệt Động (Dynamic Approval Engine)
**Mục tiêu:** Loại bỏ việc code cứng luồng duyệt. Luồng duyệt tự động uốn nắn theo số tiền.
**Cách hoạt động:**
- **Thiết lập:** Tạo các cây phê duyệt (`ApprovalTree`) cho từng loại giao dịch. Định nghĩa `ApprovalDetail` với các cột mốc `Limit` (Hạn mức) và `Priority` (Thứ tự duyệt).
- **Thực thi (Smart Routing):**
  - Khi một phiếu (vd 15 triệu) trình duyệt, hệ thống scan `ApprovalDetail`.
  - Ai có `Priority` nhỏ nhất duyệt trước (Vd: Trưởng phòng).
  - Sau khi Trưởng phòng duyệt, hệ thống check xem hạn mức của Trưởng phòng có lớn hơn 15tr không? Nếu nhỏ hơn, phiếu tự động đẩy tiếp lên người có `Priority` tiếp theo (Kế toán trưởng/Giám đốc). Nếu lớn hơn hoặc bằng, phiếu kết thúc luồng duyệt.
- **Lưu vết:** Mọi thao tác (Approve/Reject) kèm Ghi chú đều lưu tại `ApprovalTransactionHistory` phục vụ Audit.

### 2.5. Module Trạng thái Quy trình (Workflow Engine)
**Mục tiêu:** Quản lý vòng đời (Lifecycle) của mọi object trong hệ thống.
**Cách hoạt động:**
- Dùng `Workflow` và `WorkflowStatus` để tạo các bước (Ví dụ: Nháp -> Chờ Duyệt -> Đã Duyệt -> Đã Chi Tiền).
- Dùng `Transition` để kết nối các Status.
- Tích hợp chéo: Khi Approval Engine hoàn thành bước duyệt cuối, nó sẽ trigger Transition để chuyển Status của phiếu từ "Chờ Duyệt" sang "Đã Duyệt". 

### 2.6. Module Quản lý Danh mục (Master Data)
**Mục tiêu:** Nền tảng dữ liệu gốc.
**Cách hoạt động:**
- **Tổ chức nhân sự:** `Department` (Phòng ban), `Employee` (Nhân viên), `ApprovalPosition` (Chức vụ duyệt).
- **Phân loại chi phí:** `ExpenseCategory` -> `ExpenseSubCategory` -> `Expense` (Định nghĩa các loại chi phí để gán vào ngân sách).
- **Hàng hóa:** `ProductCategory` -> `Product`.

---

## 3. Tóm tắt Vòng đời Giao dịch Điển hình (Transaction Lifecycle)

````mermaid
graph TD
    A[Khởi tạo Phiếu trên Web App] --> B{Kiểm tra Ngân sách}
    B -- Hết Ngân sách --> C[Báo lỗi / Chặn tạo phiếu]
    B -- Còn Ngân sách --> D[Tạo BudgetTransaction 'Pending']
    D --> E[Tìm kiếm Luồng duyệt trong ApprovalTree]
    E --> F[Chuyển Status = 'Chờ Duyệt']
    F --> G{Quản lý Phê duyệt}
    G -- Từ chối --> H[Status = 'Đã Hủy']
    H --> I[Chuyển BudgetTransaction thành 'Cancelled' - Trả ngân sách]
    G -- Chấp nhận --> J{Vượt Hạn mức của người duyệt?}
    J -- Có --> F
    J -- Không --> K[Status = 'Đã Duyệt']
    K --> L[Kế toán kiểm tra chứng từ số]
    L --> M[Thủ quỹ Chi Tiền]
    M --> N[Status = 'Đã Hoàn Tất']
    N --> O[Chuyển BudgetTransaction thành 'Committed' - Thực trừ]
````

Thiết kế kiến trúc module này đảm bảo tính chặt chẽ về mặt tài chính (dòng tiền không bị lọt), nhưng vẫn giữ được sự linh hoạt về mặt quản trị (workflow và approval có thể thay đổi trên UI mà không cần sửa code).
