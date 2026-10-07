# 📄 TÀI LIỆU ĐẶC TẢ NGHIỆP VỤ (BRD) - MODULE WORKSPACE (QUẢN TRỊ ĐA KHÔNG GIAN LÀM VIỆC & MULTI-TENANCY)

---

## 1. TỔNG QUAN VÀ MỤC TIÊU NGHIỆP VỤ

Module **Workspace** cung cấp nền tảng Đa Không gian làm việc (Multi-tenant / Multi-workspace Architecture) cho toàn bộ hệ thống Thanh Toán Nội Bộ (TTNB). Một tập đoàn hoặc tổ chức có thể sở hữu nhiều Công ty thành viên, Chi nhánh độc lập, hoặc Dự án trọng điểm, và mỗi đơn vị này cần một môi trường hạch toán tài chính riêng biệt nhưng vẫn nằm dưới sự giám sát tập trung của Ban Lãnh đạo Tập đoàn.

### Mục tiêu cốt lõi:
1. **Cô lập Dữ liệu Hoàn toàn (Strict Data Isolation):** Mỗi bảng dữ liệu nghiệp vụ (`Budget`, `Request`, `Advance`, `Payment`, `Transaction`) bắt buộc phải có khóa ngoại `workspaceId`. Người dùng thuộc Workspace này không thể xem hoặc sửa dữ liệu của Workspace khác.
2. **Cấu hình Độc lập theo Từng Đơn vị (Workspace-specific Settings):** Mỗi Workspace sở hữu đồng tiền hạch toán cơ sở riêng (`baseCurrency`: VND, USD, JPY, EUR), định dạng số thập phân, múi giờ, quy tắc đánh số chứng từ và hạn mức chi tiêu riêng.
3. **Cơ chế Chuyển đổi Không gian Làm việc Liền mạch (Seamless Workspace Switching):** Người dùng có tài khoản tập đoàn (như Ban Giám Đốc, Kế toán trưởng Tập đoàn) có thể chuyển đổi qua lại giữa các Workspace chỉ với 1 cú nhấp chuột mà không cần đăng xuất/đăng nhập lại.
4. **Phân quyền Theo Phạm vi Workspace (Scoped RBAC):** Một nhân sự có thể là *Trưởng phòng* ở Workspace Công ty Mẹ, nhưng chỉ là *Nhân viên thường* hoặc *Người xem* ở Workspace Công ty Con.

---

## 2. CÁC TÁC NHÂN HỆ THỐNG (ACTORS & ROLES)

| Tác nhân | Quyền hạn & Trách nhiệm |
| :--- | :--- |
| **System Super Admin** | Khởi tạo Workspace mới, phân bổ gói tài nguyên, kích hoạt/tạm dừng Workspace, chỉ định Quản trị viên Workspace (Workspace Admin). |
| **Workspace Admin** | Cấu hình tham số nghiệp vụ nội bộ Workspace (Tiền tệ, Logo, Chữ ký, Quy tắc mã giao dịch), mời thành viên và phân quyền vai trò. |
| **Tập đoàn CFO / Kiểm toán nội bộ** | Truy cập đa Workspace để xem báo cáo tài chính hợp nhất, kiểm tra tuân thủ hạn mức ngân sách toàn hệ thống. |
| **Nhân viên / Thành viên Workspace** | Thao tác tạo và xử lý giao dịch trong phạm vi Workspace được phân quyền truy cập. |

---

## 3. KIẾN TRÚC CÔ LẬP DỮ LIỆU & PHẠM VI (DATA ISOLATION ARCHITECTURE)

```mermaid
graph TD
    A[Hệ thống Thanh Toán Nội Bộ - TTNB] --> W1[Workspace A: Công ty Cổ phần Mẹ]
    A --> W2[Workspace B: Chi nhánh Miền Nam]
    A --> W3[Workspace C: Công ty Thành viên Logistics]
    
    subgraph "Dữ liệu Riêng biệt trong Workspace A"
        W1 --> B1[Ngân sách riêng - Base Currency: VND]
        W1 --> P1[Danh mục Chi phí & Phòng ban riêng]
        W1 --> T1[Giao dịch Mua sắm & Thanh toán riêng]
    end
    
    subgraph "Dữ liệu Riêng biệt trong Workspace B"
        W2 --> B2[Ngân sách riêng - Base Currency: VND]
        W2 --> P2[Danh mục Chi phí & Phòng ban riêng]
        W2 --> T2[Giao dịch Mua sắm & Thanh toán riêng]
    end
    
    subgraph "Người dùng Tập đoàn (Cross-Workspace User)"
        U[CFO / Super Admin] -.->|Switch Token| W1
        U -.->|Switch Token| W2
        U -.->|Switch Token| W3
    end
```

---

## 4. QUY TẮC NGHIỆP VỤ CỐT LÕI (BUSINESS RULES)

### BR-WS-01: Định danh và Tên miền Workspace (Slug & ID)
- Mỗi Workspace có một UUID duy nhất và một chuỗi định danh viết liền không dấu (`slug`), ví dụ: `cty-me-hanoi`, `cn-ho-chi-minh`.
- `slug` có thể được sử dụng trong URL định tuyến hoặc tiêu đề nhận diện.

### BR-WS-02: Ràng buộc Tenant Interceptor & Filter Bắt buộc
- Mọi câu lệnh truy vấn cơ sở dữ liệu (ORM Query) từ tầng Backend bắt buộc phải đi qua Middleware/Interceptor tự động tiêm điều kiện `WHERE workspaceId = :currentWorkspaceId`.
- Cấm tuyệt đối các câu lệnh truy vấn thô (Raw Query) không chứa mệnh đề lọc theo `workspaceId`, nhằm triệt tiêu nguy cơ rò rỉ dữ liệu giữa các công ty con (Data Leakage).

### BR-WS-03: Cấu hình Tiền tệ Cơ sở (Base Currency Constraint)
- Khi Workspace đã phát sinh giao dịch đầu tiên (`Transaction`), không được phép thay đổi đồng tiền hạch toán cơ sở (`baseCurrency`) để tránh gây sai lệch tỷ giá và báo cáo tài chính lũy kế.
- Mọi giao dịch phát sinh bằng ngoại tệ (Foreign Currency) bắt buộc phải nhập kèm tỷ giá quy đổi sang `baseCurrency` tại thời điểm giao dịch.

### BR-WS-04: Xử lý Vô hiệu hóa Workspace (Deactivation Rule)
- Khi một Workspace bị Super Admin tạm dừng hoạt động (`status = SUSPENDED`):
  1. Toàn bộ người dùng thuộc Workspace đó bị chặn tạo mới hoặc phê duyệt giao dịch.
  2. Mọi Cron job đối soát ngân sách hoặc thanh toán tự động của Workspace đó tạm dừng thực thi.
  3. Dữ liệu lịch sử vẫn được lưu trữ an toàn phục vụ tra cứu kiểm toán.

---

## 5. QUY TRÌNH XÁC THỰC VÀ CHUYỂN ĐỔI WORKSPACE (SWITCHING FLOW)

```mermaid
sequenceDiagram
    autonumber
    actor User as Người dùng Tập đoàn (CFO)
    participant FE as Frontend Next.js Client
    participant Auth as Auth & Workspace Service
    participant DB as System Database

    User->>FE: Chọn đổi sang "Workspace B: Chi nhánh Miền Nam"
    FE->>Auth: POST /api/v1/workspaces/switch (workspaceId: 'ws-b-uuid')
    Auth->>DB: Kiểm tra quyền truy cập của User trên Workspace B
    
    alt Có quyền truy cập hợp lệ
        Auth->>DB: Lấy Vai trò (Role) và Quyền (Permissions) tại Workspace B
        Auth-->>FE: Cấp JWT Token mới (chứa claim: workspaceId, role, scope)
        FE->>FE: Reset State dữ liệu cũ & Refresh Dashboard theo Workspace B
    else Không có quyền truy cập
        Auth-->>FE: Báo lỗi 403 Forbidden: Không có quyền trên Workspace này
    end
```

---

## 6. MA TRẬN PHÂN QUYỀN (RBAC MATRIX)

| Chức năng | Super Admin | Workspace Admin | Financial Manager | Member |
| :--- | :---: | :---: | :---: | :---: |
| Tạo mới / Xóa Workspace | ✅ | ❌ | ❌ | ❌ |
| Cấu hình Logo, Tên, Cài đặt chung | ✅ | ✅ | ❌ | ❌ |
| Mời thành viên & Gán vai trò | ✅ | ✅ | ❌ | ❌ |
| Thiết lập Tiền tệ cơ sở & Tỷ giá | ✅ | ✅ | ✅ | ❌ |
| Xem dữ liệu & Báo cáo nội bộ | ✅ | ✅ | ✅ | ✅ |

---

## 7. CÁC TÌNH HUỐNG NGOẠI LỆ & XỬ LÝ LỖI (EDGE CASES)

1. **Giao dịch điều chuyển vốn giữa 2 Workspace (Inter-workspace Transfer):**
   - Được xử lý bằng cơ chế Cặp giao dịch đối ứng: Một lệnh Xuất chi tại Workspace A và một lệnh Ghi nhận Thu tại Workspace B kèm mã tham chiếu chéo (`TransactionLink`).
2. **Người dùng bị xóa khỏi một Workspace cụ thể:**
   - Ngay khi bị thu hồi quyền tại Workspace A, Token phiên làm việc cũ trên Workspace A sẽ bị Blacklist và người dùng bị đẩy về Workspace mặc định của họ.
3. **Sao chép Cấu hình Mẫu khi tạo Workspace mới:**
   - Hỗ trợ tính năng "Template Clone": Tự động nhân bản Cây danh mục chi phí chuẩn, Khung workflow phê duyệt chuẩn từ Workspace Mẹ sang Workspace mới tạo.
