# BUSINESS REQUIREMENTS DOCUMENT (BRD)
## PHASE 7: Admin Panel - Visual Workflow Builder & Budget Configuration

**Version:** 7.1.0 (Harness Pipeline Updated)
**Author:** BA Agent & Harness System
**Status:** DRAFT

---

## 1. MỤC TIÊU NGHIỆP VỤ (BUSINESS OBJECTIVES)
Phase 7 tập trung vào việc trao quyền cấu hình tự động hóa cho hai nhóm đối tượng quản trị khác nhau: **System Admin (IT)** và **Budget Admin (Phòng Tài chính)**. Chức năng của hai nhóm này được tách biệt hoàn toàn thành 2 phân hệ độc lập.

### 1.1 Phân hệ System Admin (Workflow Builder)
- Trực quan hóa quy trình dưới dạng Sơ đồ Node & Edge (Jira-style).
- Cho phép Admin kéo thả các Trạng thái (Status Nodes) và nối các đường Chuyển trạng thái (Transitions).
- Click vào mỗi Transition có thể gắn thêm các **Conditions**, **Validators**, và **Post-Functions**.

### 1.2 Phân hệ Finance / Budget Admin (Cấu hình Ngân sách)
- Quản lý độc lập bởi phòng Tài chính / Kế toán.
- Khởi tạo Kỳ ngân sách (`Period`).
- Phân bổ ngân sách (`Budget`) cấp hạn mức tiền cho từng Phòng ban (`Department`).

---

## 2. YÊU CẦU GIAO DIỆN & TÍNH NĂNG (UI/UX REQUIREMENTS)

### 2.1 System Admin Dashboard (`/admin/dashboard`)
- Giao diện dành riêng cho IT Admin.
- Thanh Sidebar bên trái chứa các menu:
  - 📊 **System Overview:** Số lượng Workflow, System Health.
  - 🔄 **Workflow Builder:** Quản lý quy trình kéo thả.
  - ⚙️ **Script Registry:** Quản lý thư viện Script Sandbox.

### 2.2 Visual Workflow Builder (`/admin/workflow-builder`)
- **Khung Canvas:** Chiếm 70% màn hình, cho phép kéo thả các thẻ Status.
- **Thanh Công cụ:** Danh sách các Node và Tool nối dây.
- **Properties Panel (Sidebar phải):** Cấu hình Rules (Condition/Validator/Post-function) cho Transition.

### 2.3 Finance Dashboard & Budget Management (`/finance/budgets`)
- Giao diện dành riêng cho Bộ phận Tài chính.
- Bảng lưới danh sách dạng Excel (Data Grid) để xem và quản lý ngân sách.
- Phân bổ ngân sách vào các Kỳ (Budget Period) theo phòng ban, không cần quản lý thời gian start/end date phức tạp, chỉ cần thiết lập hạn mức cho các Budget Period (vd: Năm 2026, Quý 1). Cung cấp tính năng gõ trực tiếp (Inline-editing) tiện lợi.

---

## 3. THIẾT KẾ DATA MAPPING (DATABASE ARCHITECTURE)
Để đáp ứng UI trên, dữ liệu sẽ được map với Database Schema (Draft) như sau:
- Màn hình Canvas: Lưu vị trí vào bảng `WorkflowNode` (X, Y coordinates).
- Đường nối: Lưu vào bảng `Transition` (fromNodeId, toNodeId).
- Gắn Rule: Lưu vào `TransitionFunction` tham chiếu tới `SysConditionDictionary`.
- Phân bổ ngân sách: Lưu vào bảng `Budget` kết nối giữa `DepartmentId` và `PeriodId`.

---

## 4. QUYẾT ĐỊNH KIẾN TRÚC TỪ USER (APPROVED)
1. **Thư viện Kéo thả:** Chốt sử dụng `React Flow` để làm khung vẽ sơ đồ (kéo thả Node/Mũi tên). Đảm bảo giao diện chuyên nghiệp như Jira.
2. **Quyền truy cập:** Chốt làm Màn hình Đăng nhập (`/admin/login` và `/finance/login`) chặn bên ngoài, có phân quyền rõ ràng trước khi cho phép vào sử dụng hệ thống.

---

## 5. PHÁT HIỆN LỖI THIẾT KẾ DATABASE CỦA TEAM DEV (CRITICAL BUG)
Trong quá trình rà soát lại Database Schema để chuẩn bị cho Phase 7, BA đã phát hiện **lỗi thiết kế cực kỳ nghiêm trọng** từ phía Database Architect / Backend Developer:
- **Lỗi:** Thực thể `Budget` (`backend/src/entities/Budget.entity.ts`) và `BudgetPeriod` hoàn toàn **KHÔNG có bất kỳ liên kết (relation) nào tới `Department` (Phòng ban)**.
- **Hậu quả:** Nếu không có `DepartmentID`, hệ thống không thể biết Ngân sách này đang được cấp phát cho Phòng ban nào. Giao diện lưới phân bổ ngân sách (theo Cột: Kỳ, Dòng: Phòng ban) sẽ không thể map data để lưu xuống DB.
- **Yêu cầu sửa đổi:** Dev phải lập tức sửa lại DB Model, bổ sung `@ManyToOne(() => Department)` và cột `DepartmentID` vào đúng thực thể quản lý phân bổ ngân sách (có thể là `BudgetPeriod` hoặc `Budget`).

---

## 6. HARNESS DIARY (VERSION 7.1.0 & 7.2.0 HOTFIXES)
- **Business Analyst (v7.1.0):** Đã rà soát lại thiết kế `Budget` không liên quan đến Phòng ban (Department) mà là "Danh mục Quỹ". Đã đính chính lại yêu cầu UI. Rollback quyết định sửa Database.
- **Frontend Engineer (v7.1.0):** Đã thực hiện tách màn hình `Budget Management` dùng Tab thành 6 màn hình vật lý theo Submenu (Route riêng biệt): `period.tsx`, `budget.tsx`, `budget-period.tsx`, `budget-transfer.tsx`, `budget-change.tsx`, `budget-approval-tree.tsx`.
- **Frontend Engineer (v7.2.0 - UI/UX Refinement):**
  - Chuyển đổi giao diện `BudgetPeriod` từ dạng Ma trận (Grid) sang dạng Danh sách (List) + Form Thêm mới. Bổ sung logic tự động điền (Auto-fill) Ngày bắt đầu và Ngày kết thúc dựa vào Kỳ được chọn.
  - Chuyển đổi giao diện `BudgetTransfer`, `BudgetChange`, `BudgetApprovalTree` từ Form toàn màn hình sang chuẩn giao diện Toggle (List + Form) để dễ dàng theo dõi lịch sử.
  - Bổ sung các nút thao tác `Export Template` và `Import Data` (Excel) vào đồng loạt 6 trang quản lý ngân sách.
- **Frontend Engineer (v7.2.0 - Architecture Hotfixes):**
  - Fix lỗi chớp trắng (flicker) UI khi truy cập `/finance/budgets` bằng cách chuyển từ Client-Side Redirect sang Server-Side Redirect (`getServerSideProps` mã 307) nhảy thẳng vào `/finance/budgets/budget-period`.
  - Gỡ bỏ hoàn toàn menu `Admin Workspace` (Workflow Builder, Budget Config) khỏi thanh Sidebar của End-User Portal (`Sidebar.tsx`) nhằm đảm bảo tính bảo mật và tách bạch kiến trúc tuyệt đối giữa Portal người dùng và Admin/Finance Panel. Cán bộ quản lý phải đi vào qua cổng `/admin/login` hoặc `/finance/login`.

## 7. HARNESS DIARY (VERSION 8.0.0 - MISSING UIs)
- **Business Analyst (v8.0.0):** Rà soát toàn bộ tài liệu từ Module 1 và phát hiện hệ thống còn thiếu các giao diện Admin cốt lõi. Đã lập kế hoạch và chuyển giao cho Frontend Engineer.
- **Frontend Engineer (v8.0.0):** Triển khai đồng loạt 7 màn hình UI mới tuân thủ nghiêm ngặt Design Pattern của Phase 7 (List Data + Form Toggle + Export/Import).
  - Phân hệ **Master Data**: `department.tsx`, `position.tsx`, `employee.tsx`, `expense-category.tsx`, `product.tsx`.
  - Phân hệ **Approval Engine**: `approval-group.tsx`, `approval-tree.tsx` (sử dụng Dynamic Row thay vì Drag & Drop để tối ưu cấu hình cây phê duyệt dạng tuyến tính).
  - Update `AdminLayout.tsx` để nhúng 2 cụm Menu mới này vào Sidebar của môi trường System Admin.

## 8. HARNESS DIARY (VERSION 8.1.0 - HOTFIXES & SCRIPT REGISTRY UPGRADE)
- **QA Tester (v8.1.0):** Phát hiện lỗi nghiêm trọng khi Click vào Menu cha (Master Data, Approval Engine) gây lỗi 404 và vỡ Layout (Nested Layout Bug do rớt xuống PortalLayout mặc định). Báo cáo bổ sung thiếu giao diện Quản lý Trạng thái (Workflow Status).
- **Frontend Engineer (v8.1.0):**
  - **Sửa lỗi Nested Layout:** Bổ sung hàm chặn `Component.getLayout = (page) => page;` cho toàn bộ 8 màn hình Admin mới để giao diện không bị chui vào trong Portal.
  - **Sửa lỗi Flicker/404 Menu Cha:** Bổ sung file `index.tsx` cho các Route cha, sử dụng **Server-Side Redirect (Mã 307)** để trượt mượt mà vào các màn hình con đầu tiên (Department / Approval-group).
  - Bổ sung UI **Quản lý Trạng thái Workflow (`status.tsx`)** vào menu `Workflow Engine`.
- **System Architect / Technical Writer (v8.1.0):**
  - Cải tiến tính năng **Script Registry**, bổ sung trường **Phân loại (Category)** để admin gán nhãn kịch bản rõ ràng: `Condition`, `Validator`, `Post-Function`.
  - Tích hợp **IntelliSense (Autocomplete)** vào trình duyệt Monaco Editor. Cung cấp bộ thư viện **`SystemAPI`** giả lập giúp người dùng gõ code có gợi ý y như VSCode thật.
  - Viết tài liệu hướng dẫn cực kỳ chi tiết tại `Docs/Manual/Script_Registry_Guide.md`. Bao gồm các kỹ thuật đỉnh cao: **Dependency Injection** (Gọi API Kế toán/Email), **Tái sử dụng code** qua `SystemAPI.callRule()`, và cơ chế **Đọc file cấu hình từ Server** y hệt kiến trúc `SIL` của Jira ScriptRunner.
