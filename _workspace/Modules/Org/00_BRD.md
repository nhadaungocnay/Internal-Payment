# 📄 TÀI LIỆU ĐẶC TẢ NGHIỆP VỤ (BRD) - MODULE ORG (CƠ CẤU TỔ CHỨC & QUẢN LÝ NHÂN SỰ)

---

## 1. TỔNG QUAN VÀ MỤC TIÊU NGHIỆP VỤ

Module **Org** (Organization Management) là khung xương sống định danh toàn bộ cấu trúc nhân sự, cây phòng ban đệ quy, chức vụ và tuyến báo cáo quản lý trong doanh nghiệp. Đây là nguồn dữ liệu chuẩn (Single Source of Truth) quyết định:
1. **Ai là người tạo đề xuất** (`Requester`).
2. **Ai là Quản lý trực tiếp** (`Direct Manager`) có thẩm quyền ký duyệt cấp 1.
3. **Phòng ban nào chịu chi phí** (`Cost Center Department`).
4. **Hạn mức phê duyệt theo chức danh** (`Approval Authority Limit`).

### Mục tiêu cốt lõi:
1. **Cơ cấu Phòng ban Đa cấp Đệ quy (Hierarchical Department Tree):** Hỗ trợ mô hình Tổng công ty $\rightarrow$ Khối $\rightarrow$ Phòng $\rightarrow$ Ban $\rightarrow$ Bộ phận $\rightarrow$ Chi nhánh với quan hệ cha-con linh hoạt (`parentId`).
2. **Quản lý Nhân sự Toàn diện (Employee Master Data):** Lưu trữ thông tin định danh nhân viên (`code`, `name`, `email`, `phone`, `bankAccount`), trạng thái làm việc (`ACTIVE`, `PROBATION`, `TERMINATED`), và chức danh (`position`).
3. **Định tuyến Phê duyệt Ma trận Tự động (Dynamic Routing Engine):** Cung cấp API tra cứu cây quản lý trực tiếp theo thời gian thực để Workflow Module tự động sinh danh sách người duyệt mà không cần hardcode ID người dùng.
4. **Hỗ trợ Ủy quyền Phê duyệt Linh hoạt (Delegation Integration):** Liên kết với module Phê duyệt để xác định người thay thế hợp pháp khi cán bộ quản lý vắng mặt hoặc đi công tác.

---

## 2. CÁC TÁC NHÂN HỆ THỐNG (ACTORS & ROLES)

| Tác nhân | Quyền hạn & Trách nhiệm |
| :--- | :--- |
| **Giám đốc Nhân sự (HR Director) / Super Admin** | Thiết lập sơ đồ tổ chức, cơ cấu khối phòng ban, định nghĩa các vị trí chức danh và hạn mức chi tiêu theo cấp bậc. |
| **Chuyên viên Nhân sự (HR Executive)** | Tiếp nhận nhân sự mới, cập nhật thông tin cá nhân/ngân hàng, điều chuyển phòng ban, cập nhật trạng thái nghỉ việc. |
| **Trưởng phòng / Quản lý Bộ phận** | Xem danh sách nhân sự trực thuộc, quản lý tuyến báo cáo cấp dưới, xác nhận phân công nhiệm vụ. |
| **Nhân viên (Employee)** | Cập nhật thông tin tài khoản ngân hàng nhận lương/hoàn ứng, xem thông tin vị trí và người quản lý trực tiếp của mình. |

---

## 3. CƠ CẤU SƠ ĐỒ CÂY TỔ CHỨC & TUYẾN BÁO CÁO (ORG HIERARCHY)

```mermaid
graph TD
    A[Tổng Giám Đốc - CEO] --> B1[Khối Kinh Doanh - Business Division]
    A --> B2[Khối Kỹ Thuật - Tech Division]
    A --> B3[Khối Tài Chính Kế Toán - Finance Division]
    
    B2 --> C1[Phòng Phát Triển Phần Mềm - Software Dev]
    B2 --> C2[Phòng Hạ Tầng & Bảo Mật - Infra & Sec]
    
    C1 --> D1[Trưởng Phòng - Line Manager]
    D1 --> E1[Tech Lead]
    D1 --> E2[Senior Developer]
    D1 --> E3[Junior Developer]
    
    subgraph "Tuyến Báo Cáo Phê Duyệt Tự Động (Approval Chain)"
        E3 -- "1. Quản lý trực tiếp duyệt" --> D1
        D1 -- "2. Giám đốc khối duyệt" --> B2
        B2 -- "3. Tổng Giám đốc duyệt" --> A
    end
```

---

## 4. QUY TẮC NGHIỆP VỤ CỐT LÕI (BUSINESS RULES)

### BR-ORG-01: Định danh Mã Nhân viên Duy Nhất (Unique Employee Code)
- Mỗi nhân viên có một mã `code` duy nhất (VD: `EMP001`, `NV2026-089`), không bao giờ thay đổi ngay cả khi chuyển đổi phòng ban hoặc chức vụ.
- Email công ty (`email`) là duy nhất và được sử dụng làm tài khoản đăng nhập (SSO/OAuth2 hoặc Local Login).

### BR-ORG-02: Cây Phòng ban Không Vòng Lặp (Acyclic Tree Constraint)
- Cây phòng ban lưu trữ theo mô hình Adjacency List với cột `parentId`.
- Hệ thống áp dụng thuật toán kiểm tra chu trình (Cycle Detection) khi cập nhật phòng ban cha: Không một phòng ban nào có thể chọn chính nó hoặc các phòng ban con cháu của nó làm `parentId`.

### BR-ORG-03: Tuyến Báo Cáo Quản lý Trực tiếp (Direct Manager Lookup)
- Mỗi nhân viên được gắn với một `directManagerId` (là một `Employee` khác).
- Khi nhân viên tạo một giao dịch (`Request`, `Advance`, `Payment`), hệ thống tự động xác định người duyệt bước 1 chính là `directManagerId`.
- Nếu vị trí Quản lý trực tiếp đang trống (`null`), hệ thống tự động đôn lên Trưởng phòng của phòng ban cha (`parentDepartment.managerId`).

### BR-ORG-04: Xử lý Nhân sự Nghỉ việc (Terminated Employee Rule)
- Khi nhân viên chuyển trạng thái `status = TERMINATED`:
  1. Tài khoản bị vô hiệu hóa đăng nhập ngay lập tức.
  2. Không thể chọn nhân viên này làm Người tạo đề xuất, Người thụ hưởng mới, hoặc Người phê duyệt.
  3. Hệ thống cảnh báo tự động nếu nhân viên này vẫn còn đứng tên phê duyệt trên các giao dịch đang dở dang (`PENDING_APPROVAL`) và yêu cầu chuyển giao quyền duyệt cho người thay thế.

---

## 5. QUY TRÌNH TRA CỨU TUYẾN DUYỆT TỰ ĐỘNG (DYNAMIC ROUTING FLOW)

```mermaid
sequenceDiagram
    autonumber
    actor NV as Nhân viên tạo Đề xuất
    participant APP as Workflow Module
    participant ORG as Org Module Service
    participant DB as Org Database
    actor MGR as Quản lý Trực tiếp

    NV->>APP: Gửi Đề xuất Mua sắm / Thanh toán
    APP->>ORG: Yêu cầu lấy Tuyến phê duyệt cho EmployeeId
    ORG->>DB: Truy vấn Employee -> Lấy DirectManagerId & DepartmentId
    
    alt Có Quản lý trực tiếp và đang Active
        ORG-->>APP: Trả về DirectManagerId
    else DirectManagerId trống hoặc Inactive
        ORG->>DB: Truy vấn Trưởng bộ phận cấp trên (Parent Department Head)
        ORG-->>APP: Trả về HeadOfDepartmentId
    end
    
    APP->>MGR: Gửi thông báo & Đẩy phiếu vào Inbox phê duyệt của Quản lý
```

---

## 6. MA TRẬN PHÂN QUYỀN (RBAC MATRIX)

| Chức năng | Super Admin | HR Manager | HR Staff | Quản lý bộ phận | Nhân viên thường |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Quản lý Cây Phòng ban (Tạo/Sửa/Xóa) | ✅ | ✅ | ❌ | ❌ | ❌ |
| Thêm mới / Cập nhật Hồ sơ Nhân viên | ✅ | ✅ | ✅ | ❌ | ❌ |
| Phân quyền / Đổi Chức vụ Nhân sự | ✅ | ✅ | ❌ | ❌ | ❌ |
| Xem sơ đồ tổ chức công ty | ✅ | ✅ | ✅ | ✅ | ✅ |
| Cập nhật Thông tin Ngân hàng cá nhân | ✅ | ✅ | ✅ | ❌ | ✅ (Chính mình) |

---

## 7. CÁC TÌNH HUỐNG NGOẠI LỆ & XỬ LÝ LỖI (EDGE CASES)

1. **Nhân viên kiêm nhiệm nhiều vị trí (Dual Roles):**
   - Hỗ trợ phòng ban chính (`primaryDepartmentId`) và danh sách phòng ban kiêm nhiệm.
   - Khi tạo giao dịch, người dùng được phép chọn giao dịch này phát sinh cho phòng ban chính hay phòng ban kiêm nhiệm để tính ngân sách chính xác.
2. **Thay đổi Quản lý trực tiếp khi đang có phiếu chờ duyệt:**
   - Phiếu đang chờ duyệt ở bước của Quản lý cũ sẽ tự động được chuyển tiếp (`Re-routed`) sang cho Quản lý mới, đồng thời ghi log kiểm toán (`AuditLog`).
3. **Phòng ban bị giải thể hoặc sáp nhập:**
   - Hệ thống yêu cầu chuyển toàn bộ nhân viên và ngân sách còn lại sang phòng ban đích trước khi cho phép đóng phòng ban cũ.
