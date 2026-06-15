# ĐẶC TẢ YÊU CẦU NGHIỆP VỤ (PRD) - CORE TRANSACTIONS

**Tác giả:** Business Analyst Agent
**Phase:** 4 (Các giao dịch cốt lõi)
**Mục đích:** Xây dựng luồng tạo phiếu (CRUD) và liên kết 3 loại phiếu chính (Request, Advance, Payment) với hệ thống Workflow, Budget, và Approval đã xây dựng ở các Phase trước.

---

## 1. Mô hình Giao dịch (Transaction Types)

Hệ thống xoay quanh 3 loại phiếu (Document) tương ứng với 3 bảng Entity chính:

### 1.1. Request (Phiếu Đề Nghị / Mua Sắm)
- **Mục đích:** Xin cấp một khoản ngân sách cụ thể cho một hạng mục (ví dụ: Mua máy tính, Chi phí Marketing).
- **Dữ liệu chính:** `TotalAmount`, `BudgetPeriodID`, `DepartmentID`, `ApprovalTreeId`.
- **Logic liên kết:**
  - Khi Submit: Gọi `BudgetService.reserveFund()` (Trạng thái HOLD).
  - Khởi tạo Workflow: Bắt đầu ở trạng thái `Draft` -> Nhảy sang `Pending_Approval`.
  - Gọi Approval Engine: `ApprovalService.initApprovalTree()`.
  - Nếu duyệt xong: Nhảy trạng thái `Approved`.
  - Nếu từ chối: Gọi `BudgetService.cancelFund()` (Trạng thái REFUND), nhảy về `Rejected`.

### 1.2. Advance (Phiếu Tạm Ứng)
- **Mục đích:** Xin tạm ứng tiền trước khi có chi phí thực tế.
- **Dữ liệu chính:** `AdvanceAmount`, `ClearingAmount` (Đã hoàn ứng), `RemainingAmount` (Còn lại chưa hoàn).
- **Trạng thái Clearance:** `Uncleared`, `Partially Cleared`, `Cleared`.
- **Logic liên kết:** Tương tự như Request (Cũng giữ chỗ ngân sách).

### 1.3. Payment (Phiếu Thanh Toán / Hoàn Ứng)
- **Mục đích:** Yêu cầu Kế toán chi trả tiền thực tế, hoặc cấn trừ tiền tạm ứng.
- **Dữ liệu chính:** `TotalAmount`, `IsAdvanceClearance` (Boolean - Đánh dấu đây là phiếu hoàn ứng), `TotalAdvanceAmount` (Số tiền đã tạm ứng trước đó).
- **Logic liên kết:**
  - Nếu là thanh toán bình thường: Chỉ cần duyệt và chi.
  - Nếu là Hoàn ứng (`IsAdvanceClearance = true`): 
    - Khi Payment được `Approved` & Kế toán xác nhận đã chi tiền -> Hệ thống gọi `BudgetService.commitFund()` để trừ thực tế ngân sách (SPENT).
    - Đồng thời cập nhật lại bảng `Advance` gốc (Cộng dồn vào `ClearingAmount`, trừ `RemainingAmount`). Khi nào `RemainingAmount == 0` thì set `ClearanceStatus = 'Cleared'`.

---

## 2. API Endpoints Yêu cầu

### Module: `portal` (hoặc `transaction`)
Cần cung cấp bộ API RESTful cho Frontend (Màn hình của User / Nhân viên lập phiếu).

**Quản lý Request:**
- `POST /portal/request` - Tạo mới phiếu Draft.
- `GET /portal/request/:id` - Lấy chi tiết phiếu.
- `POST /portal/request/:id/submit` - Trình phiếu (Kích hoạt Budget Reserve & Approval Loop).

**Quản lý Advance:**
- `POST /portal/advance`
- `POST /portal/advance/:id/submit`

**Quản lý Payment:**
- `POST /portal/payment`
- `POST /portal/payment/:id/submit`

---

## 3. Kiến Trúc Gọi Chéo (Cross-Module Communication)
- Module Core Transactions sẽ đóng vai trò **Nhạc trưởng (Orchestrator)**.
- Khi một phiếu được tạo và Submit, nó sẽ Inject (Tiêm) các Service từ các module trước đó vào:
  - Bơm dữ liệu vào `WorkflowService`.
  - Bơm dữ liệu vào `BudgetService`.
  - Kích hoạt `ApprovalService`.
