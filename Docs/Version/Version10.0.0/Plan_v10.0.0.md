# KẾ HOẠCH TÁI CẤU TRÚC MENU THEO MODULE CHỨC NĂNG (VERSION 10.0.0)

**Author:** Business Analyst (BA)
**Status:** DRAFT (Chờ Sếp duyệt)

---

## 1. MỤC TIÊU NGHIỆP VỤ
Sếp yêu cầu đập bỏ cấu trúc Menu cũ (Master Data, Approval Engine, Budget...) và cấu trúc lại toàn bộ thanh Sidebar Menu dựa trên chuẩn phân rã Module của hệ thống cơ sở dữ liệu (từ file thiết kế `ndm2`).

Cấu trúc mới bao gồm 10 nhóm chức năng (Tab/Module):
1. **Org** (Tổ chức)
2. **Budget** (Ngân sách)
3. **Product** (Hàng hóa/Sản phẩm)
4. **Expense** (Chi phí)
5. **Workflow** (Quy trình)
6. **Transaction** (Giao dịch)
7. **Request** (Đề nghị)
8. **Approval** (Phê duyệt)
9. **Advance** (Tạm ứng)
10. **Payment** (Thanh toán)

## 2. BẢNG PHÂN TÍCH VÀ ÁNH XẠ (MAPPING) TỪ BA

Dưới góc nhìn nghiệp vụ, tôi đề xuất gom nhóm các màn hình hiện có vào 10 Module này như sau:

### 1. Org (Tổ chức - Quản lý nhân sự)
- Phòng ban (Department) -> `/admin/master-data/department`
- Chức danh (Position) -> `/admin/master-data/position`
- Nhân viên (Employee) -> `/admin/master-data/employee`

### 2. Budget (Ngân sách)
- Kỳ ngân sách (Budget Period) -> `/finance/budgets/period`
- Hạn mức ngân sách (Budget) -> `/finance/budgets/budget`
- Điều chuyển (Transfer) -> `/finance/budgets/budget-transfer`
- Cấp bổ sung/Cắt giảm (Change) -> `/finance/budgets/budget-change`
- Cây duyệt ngân sách (Budget Approval Tree) -> `/finance/budgets/budget-approval-tree`

### 3. Product (Hàng hóa)
- Danh mục Hàng hóa (Product) -> `/admin/master-data/product`
- (Sắp tới có thể thêm Product Category, Unit...)

### 4. Expense (Chi phí)
- Khoản mục chi phí (Expense Category) -> `/admin/master-data/expense-category`

### 5. Workflow (Quy trình)
- Sơ đồ quy trình (Workflows) -> `/admin/workflows`
- Trạng thái (Statuses) -> `/admin/workflows/status`
- Thư viện Kịch bản (Script Registry) -> `/admin/registry`

### 6. Transaction (Giao dịch lõi / Audit)
- *Hiện tại hệ thống đang ẩn phần này ở dưới backend (bảng Transaction). BA đề xuất module này sẽ là trang "Lịch sử giao dịch tổng hợp" dành cho Admin/Kế toán.*

### 7. Request (Đề nghị thanh toán/mua sắm)
- Khởi tạo phiếu Đề nghị -> `/portal/create/request`
- Quản lý danh sách Đề nghị của tôi

### 8. Approval (Phê duyệt)
- Nhóm phê duyệt (Approval Group) -> `/admin/approvals/approval-group`
- Cấu hình Cây phê duyệt (Approval Tree) -> `/admin/approvals/approval-tree`
- Hòm thư chờ duyệt (Approval Inbox) -> `/portal/approvals`

### 9. Advance (Tạm ứng)
- Khởi tạo phiếu Tạm ứng -> `/portal/create/advance`
- Quản lý danh sách Tạm ứng của tôi

### 10. Payment (Thanh toán / Quyết toán)
- Khởi tạo phiếu Thanh toán -> `/portal/create/payment`
- Quản lý danh sách phiếu Thanh toán của tôi

---

## 3. CHIẾN LƯỢC CỦA FRONTEND ENGINEER
- Gom **toàn bộ** 10 nhóm chức năng này vào một thanh **Sidebar duy nhất** (Global Sidebar). 
- Xóa bỏ việc tách bạch môi trường `/admin`, `/finance`, `/portal` về mặt Menu. Thay vào đó, dùng hệ thống **Phân quyền (RBAC)**: User đăng nhập có quyền gì thì Menu đó mới hiện ra. (Ví dụ: Nhân viên thường đăng nhập chỉ thấy nhóm Request, Advance, Payment, Approval Inbox. Còn Admin đăng nhập thì thấy Org, Budget, Workflow...).

---

## 4. OPEN QUESTIONS (SẾP CẦN DUYỆT)
> [!IMPORTANT]
> Sếp vui lòng review bảng Mapping bên trên và phản hồi:
> 1. Sếp có đồng ý gom chung lại thành một **Menu hợp nhất** (như ERP thật) thay vì chia lẻ từng trang Admin/Kế toán riêng như trước đây không?
> 2. Các màn hình tôi nhét vào nhóm **Approval** (vừa có cấu hình Cây duyệt, vừa có Hòm thư duyệt) sếp thấy có hợp lý không?
> 3. Menu **Transaction** hiện tại chưa có UI, sếp muốn để trống chờ phát triển sau, hay ẩn nó đi trước?

## 3. CORE SYSTEM (HỆ THỐNG LÕI) - PHASE 1 & 2
Sau khi refactor UI xong, hệ thống tiến hành xây dựng 7 module lõi.
1. **Auth:** Local JWT Auth.
2. **Storage:** Configurable via `SystemConfig` (Local Disk hoặc Cloud S3), mặc định là Local Disk.
3. **Dynamic Views:** Xây dựng `OdooViewEngine` trên nền Tailwind/Next.js.

### Execution Plan:
- **Phase 1:** Khởi tạo toàn bộ 12 Entities TypeORM cho 7 module.
- **Phase 2:** Cài đặt AuthModule (JWT), tạo guard bảo vệ API.
